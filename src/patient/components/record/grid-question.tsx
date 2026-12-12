import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, FontFamily } from '@/shared/constants/theme';
import type { AnswerValue, Question, QuestionOption } from '@/patient/logic/record/types';

// Pieces shared by the grid, the drug cards and the family list (BN-A2, A6, A7, A9): a row of equal answer chips, a one-line
// field and the dashed "+ Thêm ..." button.

function isChosen(value: AnswerValue | undefined, option: string): boolean {
  return Array.isArray(value) ? (value as unknown[]).includes(option) : value === option;
}

type ChipRowsProps = {
  options: QuestionOption[];
  /** Chips to a line; the last line keeps the width of the others. */
  columns: number;
  value: AnswerValue | undefined;
  label: string;
  /** 48 for the answers of a question (BN-A2), 44 inside a card (BN-A6, BN-A7). */
  height?: 44 | 48;
  /** 14 by default; the design uses 13 for the long labels of BN-A6 and "ĐÁP ỨNG". */
  fontSize?: 13 | 14;
  /** `value` is a list and several chips can be chosen (BN-B3c "HAY XUẤT HIỆN"); `onChange` gets the chip that was pressed. */
  multiple?: boolean;
  onChange: (value: string) => void;
};

/** A grid of equal answer chips, `columns` to a line: one answer, a 2 px border when chosen. */
export function ChipRows({ options, columns, value, label, height = 48, fontSize = 14, multiple = false, onChange }: ChipRowsProps) {
  const lines: QuestionOption[][] = [];
  for (let start = 0; start < options.length; start += columns) {
    lines.push(options.slice(start, start + columns));
  }
  return (
    <View accessibilityRole={multiple ? undefined : 'radiogroup'} accessibilityLabel={label} style={styles.grid}>
      {lines.map((line) => (
        <View key={line[0].value} style={styles.gridLine}>
          {line.map((option) => {
            const selected = isChosen(value, option.value);
            return (
              <Pressable
                key={option.value}
                accessibilityRole={multiple ? 'checkbox' : 'radio'}
                accessibilityLabel={option.label}
                accessibilityState={{ checked: selected }}
                onPress={() => onChange(option.value)}
                style={[styles.gridChip, { minHeight: height }, selected && styles.gridChipSelected]}>
                <ThemedText
                  themeColor={selected ? 'primary' : 'text'}
                  style={[styles.gridChipText, { fontSize }, selected && styles.gridChipTextSelected]}>
                  {option.label}
                </ThemedText>
              </Pressable>
            );
          })}
          {Array.from({ length: columns - line.length }, (_, index) => (
            <View key={`blank-${index}`} style={styles.gridBlank} />
          ))}
        </View>
      ))}
    </View>
  );
}

type LineInputProps = {
  value: string;
  placeholder?: string;
  accessibilityLabel: string;
  prefixIcon?: AntIconName;
  /** Fixed words after the text ("tuần" of BN-B6). */
  suffix?: string;
  onChangeText: (text: string) => void;
};

/** The Ant large input of the design: 48 high, 12 px corners, 15 px text, an optional icon before it and words after it. */
export function LineInput({ value, placeholder, accessibilityLabel, prefixIcon, suffix, onChangeText }: LineInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.inputBox, focused && styles.inputBoxFocused]}>
      {prefixIcon ? <AntIcon name={prefixIcon} size={18} color={Colors.primary} /> : null}
      <TextInput
        accessibilityLabel={accessibilityLabel}
        placeholder={placeholder}
        placeholderTextColor={Colors.inkTertiary}
        selectionColor={Colors.primary}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.input}
      />
      {suffix ? <ThemedText style={styles.suffix}>{suffix}</ThemedText> : null}
    </View>
  );
}

/** The dashed "+ Thêm ..." button under a list of cards (BN-A7, BN-A9): 48 high, primary text; BN-B3c's is 44. */
export function AddButton({ label, height = 48, onPress }: { label: string; height?: 44 | 48; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[styles.add, { minHeight: height }]}>
      <ThemedText themeColor="primary" style={styles.plus}>
        +
      </ThemedText>
      <ThemedText themeColor="primary" style={styles.addText}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

// "Trước / Đồng thời / Sau / Không" of BN-A6.
const TIMING: QuestionOption[] = [
  { value: 'before', label: 'Trước' },
  { value: 'same', label: 'Đồng thời' },
  { value: 'after', label: 'Sau' },
  { value: 'none', label: 'Không' },
];

// The stored value is flat: `<row>` holds the timing, `<row>:days` the "Cách n ngày", and a sign the patient adds is
// `extra:<n>:name` and `extra:<n>` (so the value stays one object of strings and numbers).
type GridValue = Record<string, string | number>;

const EXTRA_NAME = /^extra:(\d+):name$/;

type GridQuestionProps = {
  question: Question;
  value: AnswerValue | undefined;
  onChange: (value: GridValue) => void;
};

function asGrid(value: AnswerValue | undefined): GridValue {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as GridValue) : {};
}

/** BN-A6: for each sign (`question.options`), when it came against the hives, with "Cách n ngày" for Trước and Sau. */
export function GridQuestion({ question, value, onChange }: GridQuestionProps) {
  const current = asGrid(value);
  const rows = (question.options ?? []).map((option) => ({ key: option.value, title: option.label, editable: false }));
  const extras = Object.keys(current)
    .map((key) => EXTRA_NAME.exec(key)?.[1])
    .filter((index): index is string => index !== undefined)
    .map((index) => ({ key: `extra:${index}`, title: '', editable: true }));

  function setTiming(key: string, timing: string) {
    const next = { ...current, [key]: timing };
    if (timing !== 'before' && timing !== 'after') {
      delete next[`${key}:days`];
    }
    onChange(next);
  }

  function setDays(key: string, text: string) {
    const digits = text.replace(/\D/g, '');
    const next = { ...current };
    if (digits === '') {
      delete next[`${key}:days`];
    } else {
      next[`${key}:days`] = Number(digits);
    }
    onChange(next);
  }

  function addExtra() {
    const used = extras.map((row) => Number(row.key.slice('extra:'.length)));
    const index = used.length > 0 ? Math.max(...used) + 1 : 1;
    onChange({ ...current, [`extra:${index}:name`]: '' });
  }

  return (
    <View style={styles.rows}>
      {[...rows, ...extras].map((row) => {
        const timing = current[row.key];
        const days = current[`${row.key}:days`];
        return (
          <View key={row.key} style={styles.card}>
            {row.editable ? (
              // ASSUMPTION: the design does not show what "+ Dấu hiệu nhiễm trùng khác" opens; it adds a row with a name field.
              <LineInput
                accessibilityLabel="Tên dấu hiệu"
                placeholder="Tên dấu hiệu"
                value={String(current[`${row.key}:name`] ?? '')}
                onChangeText={(text) => onChange({ ...current, [`${row.key}:name`]: text })}
              />
            ) : (
              <ThemedText style={styles.cardTitle}>{row.title}</ThemedText>
            )}
            <ChipRows
              options={TIMING}
              columns={4}
              height={44}
              fontSize={13}
              label={row.title || 'Dấu hiệu khác'}
              value={typeof timing === 'string' ? timing : undefined}
              onChange={(next) => setTiming(row.key, next)}
            />
            {timing === 'before' || timing === 'after' ? (
              <View style={styles.days}>
                <ThemedText themeColor="inkSecondary" style={styles.daysText}>
                  Cách
                </ThemedText>
                <TextInput
                  accessibilityLabel="Số ngày"
                  keyboardType="number-pad"
                  maxLength={3}
                  selectionColor={Colors.primary}
                  value={typeof days === 'number' ? String(days) : ''}
                  onChangeText={(text) => setDays(row.key, text)}
                  style={styles.daysBox}
                />
                <ThemedText themeColor="inkSecondary" style={styles.daysText}>
                  ngày
                </ThemedText>
              </View>
            ) : null}
          </View>
        );
      })}
      {question.addLabel ? (
        <Pressable accessibilityRole="button" accessibilityLabel={question.addLabel} onPress={addExtra} style={styles.addLink}>
          <ThemedText themeColor="primary" style={styles.plus}>
            +
          </ThemedText>
          <ThemedText themeColor="primary" style={styles.addLinkText}>
            {question.addLabel}
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 8,
  },
  gridLine: {
    flexDirection: 'row',
    gap: 8,
  },
  gridChip: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  gridChipSelected: {
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  gridBlank: {
    flex: 1,
  },
  gridChipText: {
    lineHeight: 18,
    fontWeight: 500,
    textAlign: 'center',
  },
  gridChipTextSelected: {
    fontWeight: 600,
  },
  inputBox: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  inputBoxFocused: {
    borderColor: Colors.primary,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 0,
    fontFamily: FontFamily.body,
    fontSize: 15,
    color: Colors.text,
  },
  suffix: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  add: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.primaryBorder,
  },
  plus: {
    fontSize: 20,
    lineHeight: 20,
    fontWeight: 500,
  },
  addText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  rows: {
    gap: 12,
  },
  card: {
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  days: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  daysText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
  daysBox: {
    minWidth: 52,
    height: 40,
    paddingVertical: 0,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    fontFamily: FontFamily.body,
    fontSize: 15,
    fontWeight: 600,
    color: Colors.text,
    textAlign: 'center',
  },
  addLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addLinkText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
});
