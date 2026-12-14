import { useCallback, useEffect, useRef, useState } from 'react';

import { splitFormError } from '@/admin/api/backend/errors';
import type { EntityFormValues } from '@/admin/components/entity-form-sheet';

// The add, edit and delete flow of the admin screens that only exist with the backend: one form sheet, then a reason sheet
// to confirm a delete. The screen draws `EntityFormSheet` and `AdminReasonSheet` from this state.

/** iOS cannot present a modal while another one is closing: the delete sheet opens after the form sheet is gone. */
const SHEET_SWAP_DELAY_MS = 350;

export type EntityEditor = {
  sheet: 'closed' | 'form' | 'delete';
  /** `undefined` while creating. */
  editingId?: string;
  values: EntityFormValues;
  setValues: (next: EntityFormValues) => void;
  errors: Record<string, string>;
  formError?: string;
  busy: boolean;
  openCreate: (values?: EntityFormValues) => void;
  openEdit: (id: string, values: EntityFormValues) => void;
  close: () => void;
  submit: () => void;
  /** From the form sheet: closes it and asks to confirm the delete. */
  askDelete: () => void;
  confirmDelete: () => void;
  /** Back from the delete sheet to the form. */
  cancelDelete: () => void;
};

export function useEntityEditor(options: {
  empty: () => EntityFormValues;
  save: (values: EntityFormValues, id?: string) => Promise<void>;
  remove?: (id: string) => Promise<void>;
  /** After a save or a delete: reload the list (or leave the screen after a delete). */
  onDone: (action: 'saved' | 'deleted') => void;
}): EntityEditor {
  const [sheet, setSheet] = useState<EntityEditor['sheet']>('closed');
  const [editingId, setEditingId] = useState<string>();
  const [values, setValues] = useState<EntityFormValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const optionsRef = useRef(options);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  const swapTo = useCallback((next: EntityEditor['sheet']) => {
    setSheet('closed');
    timer.current = setTimeout(() => setSheet(next), SHEET_SWAP_DELAY_MS);
  }, []);

  const open = useCallback((id: string | undefined, next: EntityFormValues) => {
    setEditingId(id);
    setValues(next);
    setErrors({});
    setFormError(undefined);
    setSheet('form');
  }, []);

  const openCreate = useCallback(
    (next?: EntityFormValues) => open(undefined, next ?? optionsRef.current.empty()),
    [open],
  );
  const openEdit = useCallback((id: string, next: EntityFormValues) => open(id, next), [open]);

  const close = useCallback(() => {
    if (!busy) {
      setSheet('closed');
    }
  }, [busy]);

  const submit = useCallback(() => {
    if (busy) {
      return;
    }
    setBusy(true);
    setErrors({});
    setFormError(undefined);
    optionsRef.current
      .save(values, editingId)
      .then(() => {
        setSheet('closed');
        optionsRef.current.onDone('saved');
      })
      .catch((error: unknown) => {
        const split = splitFormError(error);
        setErrors(split.fields);
        setFormError(split.message);
      })
      .finally(() => setBusy(false));
  }, [busy, values, editingId]);

  const askDelete = useCallback(() => {
    setFormError(undefined);
    swapTo('delete');
  }, [swapTo]);

  const confirmDelete = useCallback(() => {
    const remove = optionsRef.current.remove;
    if (busy || !remove || editingId === undefined) {
      return;
    }
    setBusy(true);
    setFormError(undefined);
    remove(editingId)
      .then(() => {
        setSheet('closed');
        optionsRef.current.onDone('deleted');
      })
      .catch((error: unknown) => setFormError(splitFormError(error).message))
      .finally(() => setBusy(false));
  }, [busy, editingId]);

  const cancelDelete = useCallback(() => {
    if (!busy) {
      swapTo('form');
    }
  }, [busy, swapTo]);

  return {
    sheet,
    editingId,
    values,
    setValues,
    errors,
    formError,
    busy,
    openCreate,
    openEdit,
    close,
    submit,
    askDelete,
    confirmDelete,
    cancelDelete,
  };
}
