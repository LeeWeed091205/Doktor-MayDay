import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  loadAnswers,
  resolveConflict as resolveAnswerConflict,
  saveAnswer,
  type AnswerConflict,
  type ConflictChoice,
} from '@/patient/api/record';
import type { IntakeBranch } from '@/patient/logic/branching';
import { doneId } from '@/patient/logic/record/flow';
import type { AnswerValue, Answers } from '@/patient/logic/record/types';
import { useOnline } from '@/patient/logic/use-online';

/** 'queued' is "Lưu trên máy": the phone is offline, so the answer waits to be sent. */
export type SaveStatus = 'queued' | 'saving' | 'saved' | 'failed';

// How long the sync list of BN-72 keeps showing the items after the last one is stored.
const SYNCED_VISIBLE_MS = 2000;

type RecordDraftValue = {
  branch: IntakeBranch;
  answers: Answers;
  /** Save state of the answers changed in this run; an answer loaded from the server has none (it is stored). */
  status: Record<string, SaveStatus>;
  /** The stored answers could not be read: the screens start empty and the patient can still answer. */
  loadFailed: boolean;
  /** False when the device reports no connection: answers are then kept on the phone and queued. */
  online: boolean;
  /** Ids of the answers on the sync list of BN-72: queued offline or failed to save (kept in order, with their `status`). */
  pending: string[];
  /** An answer that changed on another device too (BN-75); null when there is none. Its status stays "Lỗi lưu" until resolved. */
  conflict: AnswerConflict | null;
  /** Shows the answer at once, then stores it (or queues it while offline). A failed save keeps the value. */
  setAnswer: (id: string, value: AnswerValue) => void;
  /** Stores the current value of an answer again after "Lỗi lưu". */
  retry: (id: string) => void;
  /** Keeps the chosen version of the conflict: it becomes the value of the answer and is stored. */
  resolveConflict: (choice: ConflictChoice) => Promise<void>;
  /** Marks a section as done (the tick on the section map). */
  markDone: (sectionId: string) => void;
};

const RecordDraftContext = createContext<RecordDraftValue | null>(null);

/** Keeps the answers of one record (BN-A*, BN-B*) while the patient moves between the screens of the record group. */
export function RecordDraftProvider({ branch, children }: { branch: IntakeBranch; children: ReactNode }) {
  const online = useOnline();
  const [answers, setAnswers] = useState<Answers>({});
  const [status, setStatus] = useState<Record<string, SaveStatus>>({});
  const [pending, setPending] = useState<string[]>([]);
  const [conflict, setConflict] = useState<AnswerConflict | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  // The newest answers for `retry`, which can run before the next render.
  const latest = useRef<Answers>(answers);
  // Per question, the number of the newest save: an older save that ends late must not overwrite its state.
  const sequence = useRef<Record<string, number>>({});
  // The connection as the queue sees it, and the answers waiting for it (BN-72), oldest first.
  const onlineNow = useRef(online);
  const queue = useRef<string[]>([]);

  useEffect(() => {
    onlineNow.current = online;
  }, [online]);

  useEffect(() => {
    let active = true;
    loadAnswers(branch)
      .then((stored) => {
        if (!active) {
          return;
        }
        // What the patient answered while loading wins over what was stored.
        latest.current = { ...stored, ...latest.current };
        setAnswers(latest.current);
      })
      .catch(() => {
        if (active) {
          setLoadFailed(true);
        }
      });
    return () => {
      active = false;
    };
  }, [branch]);

  const addPending = useCallback((id: string) => {
    setPending((current) => (current.includes(id) ? current : [...current, id]));
  }, []);

  const persist = useCallback(
    (id: string, value: AnswerValue): Promise<void> => {
      const number = (sequence.current[id] ?? 0) + 1;
      sequence.current[id] = number;
      setStatus((current) => ({ ...current, [id]: 'saving' }));
      return saveAnswer(branch, id, value).then(
        (result) => {
          if (sequence.current[id] !== number) {
            return;
          }
          if (result.conflict) {
            // Nothing was stored: the question stays "Lỗi lưu" until the patient picks a version (BN-75).
            setStatus((current) => ({ ...current, [id]: 'failed' }));
            addPending(id);
            setConflict(result.conflict);
            return;
          }
          setStatus((current) => ({ ...current, [id]: 'saved' }));
        },
        () => {
          // The value stays on screen; the question shows "Lỗi lưu" with "Thử lại".
          if (sequence.current[id] === number) {
            setStatus((current) => ({ ...current, [id]: 'failed' }));
            addPending(id);
          }
        },
      );
    },
    [branch, addPending],
  );

  /** Stores the answer now, or while offline keeps it on the phone ("Lưu trên máy") until the connection is back. */
  const submit = useCallback(
    (id: string, value: AnswerValue): Promise<void> => {
      if (onlineNow.current) {
        return persist(id, value);
      }
      // A save that ends late must not replace "Lưu trên máy".
      sequence.current[id] = (sequence.current[id] ?? 0) + 1;
      if (!queue.current.includes(id)) {
        queue.current.push(id);
      }
      setStatus((current) => ({ ...current, [id]: 'queued' }));
      addPending(id);
      return Promise.resolve();
    },
    [persist, addPending],
  );

  // Connection back: send the queued answers one after the other, in the order they were given.
  useEffect(() => {
    if (!online || queue.current.length === 0) {
      return;
    }
    const ids = queue.current;
    queue.current = [];
    (async () => {
      for (const id of ids) {
        const value = latest.current[id];
        if (value !== undefined) {
          await submit(id, value);
        }
      }
    })();
  }, [online, submit]);

  // When every item of the sync list is stored, the list goes away after a moment.
  useEffect(() => {
    if (pending.length === 0 || !pending.every((id) => status[id] === 'saved')) {
      return;
    }
    const timer = setTimeout(() => setPending([]), SYNCED_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [pending, status]);

  const setAnswer = useCallback<RecordDraftValue['setAnswer']>(
    (id, value) => {
      latest.current = { ...latest.current, [id]: value };
      setAnswers(latest.current);
      submit(id, value);
    },
    [submit],
  );

  const retry = useCallback<RecordDraftValue['retry']>(
    (id) => {
      const value = latest.current[id];
      if (value !== undefined) {
        submit(id, value);
      }
    },
    [submit],
  );

  const resolveConflict = useCallback<RecordDraftValue['resolveConflict']>(
    async (choice) => {
      if (!conflict) {
        return;
      }
      const { id } = conflict;
      const number = (sequence.current[id] ?? 0) + 1;
      sequence.current[id] = number;
      setStatus((current) => ({ ...current, [id]: 'saving' }));
      try {
        const kept = await resolveAnswerConflict(branch, conflict, choice);
        latest.current = { ...latest.current, [id]: kept };
        setAnswers(latest.current);
        setStatus((current) => ({ ...current, [id]: 'saved' }));
        setConflict(null);
      } catch {
        // The sheet stays open so the patient can choose again.
        setStatus((current) => ({ ...current, [id]: 'failed' }));
      }
    },
    [branch, conflict],
  );

  const markDone = useCallback<RecordDraftValue['markDone']>(
    (sectionId) => setAnswer(doneId(sectionId), 'done'),
    [setAnswer],
  );

  const value = useMemo(
    () => ({ branch, answers, status, loadFailed, online, pending, conflict, setAnswer, retry, resolveConflict, markDone }),
    [branch, answers, status, loadFailed, online, pending, conflict, setAnswer, retry, resolveConflict, markDone],
  );
  return <RecordDraftContext.Provider value={value}>{children}</RecordDraftContext.Provider>;
}

export function useRecordDraft(): RecordDraftValue {
  const value = useContext(RecordDraftContext);
  if (!value) {
    throw new Error('useRecordDraft must be used inside RecordDraftProvider (the record group layout)');
  }
  return value;
}
