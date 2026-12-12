import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { saveDraft, type IntakeDraft } from '@/api/patient-intake';

const INITIAL_DRAFT: IntakeDraft = {
  seenAtHospital: true,
  hisCode: '',
  fromHis: false,
  fullName: '',
  birthYear: '',
  phone: '',
  heightCm: '',
  weightKg: '',
  occupation: '',
  photos: [],
  triggers: {},
  allergyAgent: '',
  conditions: [],
};

type SaveState = 'idle' | 'saving' | 'saved';

type IntakeDraftValue = {
  draft: IntakeDraft;
  /** Merges answers into the draft; a function gets the latest draft (for updates made after an await). */
  update: (patch: Partial<IntakeDraft> | ((current: IntakeDraft) => Partial<IntakeDraft>)) => void;
  saveState: SaveState;
  /** Stores the draft now (the screens also store it by themselves a moment after an answer changes). */
  save: () => Promise<void>;
};

const IntakeDraftContext = createContext<IntakeDraftValue | null>(null);

/** Keeps the answers of the intake (BN-10 onwards) while the patient moves between the screens. */
export function IntakeDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<IntakeDraft>(INITIAL_DRAFT);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  // The newest draft for `save`, which can run after a screen's render (a timer, or the end of an await).
  const latest = useRef(draft);
  useEffect(() => {
    latest.current = draft;
  }, [draft]);

  const update = useCallback<IntakeDraftValue['update']>((patch) => {
    setDraft((current) => ({ ...current, ...(typeof patch === 'function' ? patch(current) : patch) }));
  }, []);

  const save = useCallback(async () => {
    setSaveState('saving');
    try {
      await saveDraft(latest.current);
      setSaveState('saved');
    } catch {
      // The draft stays in memory; the header just does not show "Đã lưu".
      setSaveState('idle');
    }
  }, []);

  const value = useMemo(() => ({ draft, update, saveState, save }), [draft, update, saveState, save]);
  return <IntakeDraftContext.Provider value={value}>{children}</IntakeDraftContext.Provider>;
}

export function useIntakeDraft(): IntakeDraftValue {
  const value = useContext(IntakeDraftContext);
  if (!value) {
    throw new Error('useIntakeDraft must be used inside IntakeDraftProvider (the intake group layout)');
  }
  return value;
}

/** Stores the draft a moment after `dependency` changes, so the header can show "Đã lưu" without a button. */
export function useAutosave(dependency: unknown): void {
  const { save } = useIntakeDraft();
  useEffect(() => {
    const timer = setTimeout(() => void save(), 600);
    return () => clearTimeout(timer);
  }, [dependency, save]);
}
