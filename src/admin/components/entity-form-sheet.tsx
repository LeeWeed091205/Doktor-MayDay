import { ScrollView, StyleSheet, View, type TextInputProps } from 'react-native';

import type { EntityEditor } from '@/admin/logic/use-entity-editor';
import { AdminReasonSheet, AdminSheetFrame } from '@/admin/components/reason-sheet';
import { AdminSelectField } from '@/admin/components/select-field';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { TextField } from '@/shared/components/ui/text-field';

// The add and edit form of the admin screens that only exist with the backend (catalogs, people, staff, permissions): a
// bottom sheet with a few fields, a red line for the error of the backend, "Lưu", "Huỷ" and, when editing, "Xoá".

export type EntityFormField =
  | {
      key: string;
      label: string;
      kind?: 'text';
      placeholder?: string;
      keyboardType?: TextInputProps['keyboardType'];
      autoCapitalize?: TextInputProps['autoCapitalize'];
      /** Read-only, e.g. the code of a medicine once it exists. */
      readOnly?: boolean;
      multiline?: boolean;
    }
  | { key: string; label: string; kind: 'select'; options: readonly string[] };

export type EntityFormValues = Record<string, string>;

type EntityFormSheetProps = {
  visible: boolean;
  title: string;
  fields: EntityFormField[];
  values: EntityFormValues;
  onChange: (next: EntityFormValues) => void;
  /** Field errors, by `key`, shown under the field. */
  errors?: Record<string, string | undefined>;
  /** The error of the last save that belongs to no field. */
  formError?: string;
  busy: boolean;
  /** Default "Lưu". */
  submitLabel?: string;
  onSubmit: () => void;
  /** Shows a red "Xoá" button (edit mode). */
  onDelete?: () => void;
  onCancel: () => void;
};

function noop() {}

export function EntityFormSheet({
  visible,
  title,
  fields,
  values,
  onChange,
  errors = {},
  formError,
  busy,
  submitLabel = 'Lưu',
  onSubmit,
  onDelete,
  onCancel,
}: EntityFormSheetProps) {
  return (
    <AdminSheetFrame visible={visible} onRequestClose={busy ? noop : onCancel}>
      <ThemedText accessibilityRole="header" style={styles.title}>
        {title}
      </ThemedText>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.fields} keyboardShouldPersistTaps="handled">
        {fields.map((field) =>
          field.kind === 'select' ? (
            <AdminSelectField<string>
              key={field.key}
              label={field.label}
              value={values[field.key] ?? ''}
              options={field.options}
              onChange={(next) => onChange({ ...values, [field.key]: next })}
              error={errors[field.key]}
            />
          ) : (
            <TextField
              key={field.key}
              label={field.label}
              value={values[field.key] ?? ''}
              onChangeText={(next) => onChange({ ...values, [field.key]: next })}
              placeholder={field.placeholder}
              keyboardType={field.keyboardType}
              autoCapitalize={field.autoCapitalize ?? 'sentences'}
              autoCorrect={false}
              editable={!busy && !field.readOnly}
              multiline={field.multiline}
              error={errors[field.key]}
            />
          ),
        )}
      </ScrollView>
      {formError ? (
        <ThemedText accessibilityLiveRegion="polite" themeColor="error" style={styles.formError}>
          {formError}
        </ThemedText>
      ) : null}
      <View style={styles.actions}>
        <Button label={submitLabel} shape="pill" loading={busy} disabled={busy} onPress={onSubmit} />
        {onDelete ? <Button label="Xoá" shape="pill" variant="destructive" disabled={busy} onPress={onDelete} /> : null}
        <Button label="Huỷ" shape="pill" variant="secondary" disabled={busy} onPress={onCancel} />
      </View>
    </AdminSheetFrame>
  );
}

type EntityEditorSheetsProps = {
  editor: EntityEditor;
  fields: EntityFormField[];
  createTitle: string;
  editTitle: string;
  /** Omit to hide "Xoá". */
  deleteTitle?: string;
  deleteMessage?: string;
};

/** The form sheet and the delete confirmation of a `useEntityEditor`. The delete asks for a reason, like every admin action. */
export function EntityEditorSheets({ editor, fields, createTitle, editTitle, deleteTitle, deleteMessage }: EntityEditorSheetsProps) {
  const editing = editor.editingId !== undefined;
  return (
    <>
      <EntityFormSheet
        visible={editor.sheet === 'form'}
        title={editing ? editTitle : createTitle}
        fields={fields}
        values={editor.values}
        onChange={editor.setValues}
        errors={editor.errors}
        formError={editor.formError}
        busy={editor.busy}
        onSubmit={editor.submit}
        onDelete={editing && deleteTitle ? editor.askDelete : undefined}
        onCancel={editor.close}
      />
      {deleteTitle ? (
        <AdminReasonSheet
          visible={editor.sheet === 'delete'}
          title={deleteTitle}
          message={deleteMessage}
          extra={
            editor.formError ? (
              <ThemedText accessibilityLiveRegion="polite" themeColor="error" style={styles.formError}>
                {editor.formError}
              </ThemedText>
            ) : null
          }
          confirmLabel="Xoá"
          cancelLabel="Quay lại"
          destructive
          busy={editor.busy}
          onConfirm={editor.confirmDelete}
          onCancel={editor.cancelDelete}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    textAlign: 'center',
  },
  // The sheet keeps the buttons in view: the fields scroll when the keyboard leaves little room.
  scroll: {
    maxHeight: 420,
    flexGrow: 0,
  },
  fields: {
    gap: 14,
  },
  formError: {
    fontSize: 13,
    lineHeight: 20,
  },
  actions: {
    gap: 10,
  },
});
