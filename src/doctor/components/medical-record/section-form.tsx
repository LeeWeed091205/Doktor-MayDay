import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  DURATION_UNITS,
  shownKeys,
  toBody,
  toDraft,
  unitKey,
  type SectionDraft,
  type SectionField,
  type SectionGroup,
} from '@/doctor/api/record-sections';
import type { RecordSection } from '@/doctor/api/medical-records';
import { ChoiceGroup } from '@/doctor/components/records/choice-group';
import { FieldRow } from '@/doctor/components/records/field-row';
import { ApiError } from '@/shared/api/client';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { TextField } from '@/shared/components/ui/text-field';

const YES_NO = [
  { value: 'true', label: 'Có' },
  { value: 'false', label: 'Không' },
];

type SectionFormProps = {
  groups: SectionGroup[];
  /** The part as the backend has it, or null when it was never saved. */
  data: RecordSection | null;
  /** A closed record: the fields show but nothing can be saved. */
  readOnly: boolean;
  /** Saves the body of `toBody`; resolves with the part as the backend now has it. */
  onSave: (body: Record<string, unknown>) => Promise<RecordSection>;
};

type SaveState = { kind: 'idle' } | { kind: 'saving' } | { kind: 'saved' } | { kind: 'error'; message: string };

/**
 * One part of D4 drawn from its field list (src/doctor/api/record-sections.ts), with its own "Lưu" button: each part is
 * an upsert of its own. Fields whose condition does not hold are hidden and saved as empty.
 */
export function SectionForm({ groups, data, readOnly, onSave }: SectionFormProps) {
  const [draft, setDraft] = useState<SectionDraft>(() => toDraft(groups, data));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [save, setSave] = useState<SaveState>({ kind: 'idle' });
  const shown = shownKeys(groups, draft);

  function set(key: string, value: string) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
    setSave((prev) => (prev.kind === 'saved' ? { kind: 'idle' } : prev));
  }

  async function handleSave() {
    const result = toBody(groups, draft);
    setErrors(result.errors);
    if (Object.keys(result.errors).length > 0) {
      setSave({ kind: 'error', message: 'Còn ô chưa hợp lệ, xem các dòng báo đỏ.' });
      return;
    }
    setSave({ kind: 'saving' });
    try {
      const saved = await onSave(result.body);
      // Show what the backend kept (it may round a number), not what was typed.
      setDraft(toDraft(groups, saved));
      setSave({ kind: 'saved' });
    } catch (error) {
      setSave({
        kind: 'error',
        message: error instanceof ApiError ? error.message : 'Không lưu được. Kiểm tra kết nối rồi thử lại.',
      });
    }
  }

  function renderField(field: SectionField) {
    const value = draft[field.key] ?? '';
    const error = errors[field.key] || undefined;
    const editable = !readOnly;
    switch (field.kind) {
      case 'flag':
        return (
          <Checkbox
            key={field.key}
            label={field.label}
            checked={value === 'true'}
            onChange={(checked) => editable && set(field.key, checked ? 'true' : 'false')}
          />
        );
      case 'bool':
      case 'choice':
        return (
          <FieldRow key={field.key} label={field.label}>
            <ChoiceGroup
              accessibilityLabel={field.label}
              options={field.kind === 'bool' ? YES_NO : [...(field.options ?? [])]}
              value={value || undefined}
              // Tapping the chosen answer again clears it: a question may stay unanswered.
              onChange={(next) => editable && set(field.key, next === value ? '' : next)}
              layout={(field.options?.length ?? 2) > 3 ? 'list' : 'row'}
            />
            {error ? (
              <ThemedText themeColor="error" style={styles.error}>
                {error}
              </ThemedText>
            ) : null}
          </FieldRow>
        );
      case 'duration':
        return (
          <View key={field.key} style={styles.duration}>
            <TextField
              label={field.label}
              value={value}
              onChangeText={(next) => set(field.key, next)}
              keyboardType="number-pad"
              editable={editable}
              error={error}
            />
            <ChoiceGroup
              accessibilityLabel={`Đơn vị của ${field.label.toLowerCase()}`}
              options={[...DURATION_UNITS]}
              value={draft[unitKey(field.key)] || 'H'}
              onChange={(next) => editable && set(unitKey(field.key), next)}
            />
          </View>
        );
      default:
        return (
          <TextField
            key={field.key}
            label={field.required ? `${field.label} *` : field.label}
            value={value}
            onChangeText={(next) => set(field.key, next)}
            keyboardType={field.kind === 'int' ? 'number-pad' : field.kind === 'decimal' ? 'decimal-pad' : 'default'}
            multiline={field.multiline}
            editable={editable}
            error={error}
          />
        );
    }
  }

  return (
    <View style={styles.form}>
      {groups.map((group, index) => {
        const fields = group.fields.filter((field) => shown.has(field.key));
        if (fields.length === 0) return null;
        return (
          <View key={group.title ?? index} style={styles.group}>
            {group.title ? <ThemedText style={styles.groupTitle}>{group.title}</ThemedText> : null}
            {fields.map(renderField)}
          </View>
        );
      })}

      {save.kind === 'error' ? (
        <ThemedText themeColor="error" style={styles.error}>
          {save.message}
        </ThemedText>
      ) : null}
      {save.kind === 'saved' ? (
        <ThemedText themeColor="success" style={styles.error}>
          Đã lưu.
        </ThemedText>
      ) : null}
      {!readOnly ? (
        <Button label="Lưu phần này" shape="pill" loading={save.kind === 'saving'} onPress={() => void handleSave()} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 20,
  },
  group: {
    gap: 12,
  },
  groupTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  duration: {
    gap: 8,
  },
  error: {
    fontSize: 13,
    lineHeight: 20,
  },
});
