import { useCallback, useEffect, useRef, useState } from 'react';

import { getRecord, saveRecord, type MedicalRecord, type RecordSections, type SectionKey } from '@/doctor/api/records';
import type { SaveStatus } from '@/doctor/components/records/save-chip';

/** A typing pause this long saves the draft (the chip shows "Đang lưu…" in between). */
const SAVE_DELAY_MS = 600;

type LoadState =
  | { kind: 'loading' }
  | { kind: 'ready'; record: MedicalRecord; now: Date }
  | { kind: 'error'; error: unknown };

export type RecordForm<K extends SectionKey> = {
  status: 'loading' | 'ready' | 'error';
  error?: unknown;
  record?: MedicalRecord;
  now: Date;
  /** What the doctor sees and edits: the saved values of this step plus the edits not saved yet. */
  values: RecordSections[K];
  update: (patch: Partial<RecordSections[K]>) => void;
  saveStatus: SaveStatus;
  /** ISO 8601 date-time of the last successful save. */
  savedAt?: string;
  /** Saves now (the "Lưu nháp" and "Tiếp tục" buttons, the retry of the error chip). Resolves to whether it worked. */
  saveNow: () => Promise<boolean>;
  reload: () => void;
};

/**
 * State of one step of a record: loads the record, keeps the edits of the step, saves them with `saveRecord` after a
 * typing pause and when asked, and tells the screen how the save went. Edits not saved yet are saved when the screen closes.
 */
export function useRecordForm<K extends SectionKey>(recordId: string, section: K): RecordForm<K> {
  const [load, setLoad] = useState<LoadState>({ kind: 'loading' });
  const [values, setValues] = useState<RecordSections[K]>({} as RecordSections[K]);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [savedAt, setSavedAt] = useState<string | undefined>();
  const [attempt, setAttempt] = useState(0);
  const latest = useRef<RecordSections[K]>({} as RecordSections[K]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dirty = useRef(false);

  useEffect(() => {
    let active = true;
    getRecord(recordId)
      .then((record) => {
        if (!active) {
          return;
        }
        const initial = (record[section] ?? {}) as RecordSections[K];
        latest.current = initial;
        setValues(initial);
        setSavedAt(record.savedAt);
        setLoad({ kind: 'ready', record, now: new Date() });
      })
      .catch((error: unknown) => active && setLoad({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [recordId, section, attempt]);

  // Leaving the screen with edits not saved yet: save them (there is no screen left to show an error on).
  useEffect(
    () => () => {
      // These refs are plain boxes, not DOM nodes: the latest value is what is wanted here.
      if (timer.current) {
        clearTimeout(timer.current);
      }
      if (dirty.current) {
        saveRecord(recordId, { [section]: latest.current } as Partial<RecordSections>).catch((error: unknown) =>
          console.warn('Cannot save the record when leaving the screen', error),
        );
      }
    },
    [recordId, section],
  );

  const persist = useCallback(async (): Promise<boolean> => {
    dirty.current = false;
    setSaveStatus('saving');
    try {
      const saved = await saveRecord(recordId, { [section]: latest.current } as Partial<RecordSections>);
      setSavedAt(saved.savedAt);
      setSaveStatus('saved');
      return true;
    } catch (error) {
      dirty.current = true;
      console.warn('Cannot save the record', error);
      setSaveStatus('error');
      return false;
    }
  }, [recordId, section]);

  const update = useCallback(
    (patch: Partial<RecordSections[K]>) => {
      const next = { ...latest.current, ...patch };
      latest.current = next;
      setValues(next);
      dirty.current = true;
      setSaveStatus('saving');
      if (timer.current) {
        clearTimeout(timer.current);
      }
      timer.current = setTimeout(() => {
        void persist();
      }, SAVE_DELAY_MS);
    },
    [persist],
  );

  const saveNow = useCallback(async (): Promise<boolean> => {
    if (timer.current) {
      clearTimeout(timer.current);
    }
    return persist();
  }, [persist]);

  const reload = useCallback(() => {
    setLoad({ kind: 'loading' });
    setAttempt((value) => value + 1);
  }, []);

  return {
    status: load.kind,
    error: load.kind === 'error' ? load.error : undefined,
    record: load.kind === 'ready' ? load.record : undefined,
    now: load.kind === 'ready' ? load.now : new Date(0),
    values,
    update,
    saveStatus,
    savedAt,
    saveNow,
    reload,
  };
}
