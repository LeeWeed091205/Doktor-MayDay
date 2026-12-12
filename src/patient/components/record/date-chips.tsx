import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import type { AnswerValue, QuestionOption } from '@/patient/logic/record/types';

type ChoicePillProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

/** A pill for one answer out of several (BN-A1, BN-A8): 44 high, filled primary when chosen, no tick (`BnChip` ticks, for many). */
export function ChoicePill({ label, selected, onPress }: ChoicePillProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.pill, selected && styles.pillSelected]}>
      <ThemedText themeColor={selected ? 'onPrimary' : 'text'} style={[styles.pillText, selected && styles.pillTextSelected]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function pad(part: number): string {
  return String(part).padStart(2, '0');
}

function toIso(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function fromIso(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** "2026-09-02" as the design writes it: "02 / 09 / 2026". */
function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day} / ${month} / ${year}`;
}

type DateChipsProps = {
  label: string;
  options: QuestionOption[];
  /** A chip value or an ISO date ("2026-09-02"). */
  value: AnswerValue | undefined;
  onChange: (value: string) => void;
};

/** BN-A1: quick chips for "when did it start", and "HOẶC CHỌN NGÀY CỤ THỂ" with a calendar. Choosing one clears the other. */
export function DateChips({ label, options, value, onChange }: DateChipsProps) {
  const [open, setOpen] = useState(false);
  const iso = typeof value === 'string' && ISO_DATE.test(value) ? value : undefined;

  function openPicker() {
    const current = iso ? fromIso(iso) : new Date();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: current,
        mode: 'date',
        maximumDate: new Date(),
        onValueChange: (_event, date) => onChange(toIso(date)),
      });
      return;
    }
    setOpen((shown) => !shown);
  }

  return (
    <View style={styles.container}>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.pills}>
        {options.map((option) => (
          <ChoicePill
            key={option.value}
            label={option.label}
            selected={value === option.value}
            onPress={() => onChange(option.value)}
          />
        ))}
      </View>
      <View style={styles.dateBlock}>
        <ThemedText themeColor="inkTertiary" style={styles.caption}>
          HOẶC CHỌN NGÀY CỤ THỂ
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Chọn ngày cụ thể"
          onPress={openPicker}
          style={styles.field}>
          <AntIcon name="CalendarOutlined" size={18} color={Colors.primary} />
          {/* ASSUMPTION: the design shows only a filled field ("02 / 09 / 2026"); the empty text is ours. */}
          <ThemedText themeColor={iso ? 'text' : 'inkTertiary'} style={styles.fieldText}>
            {iso ? formatDate(iso) : 'dd / mm / yyyy'}
          </ThemedText>
        </Pressable>
        {open && Platform.OS !== 'android' ? (
          <DateTimePicker
            value={iso ? fromIso(iso) : new Date()}
            mode="date"
            display="inline"
            maximumDate={new Date()}
            accentColor={Colors.primary}
            onValueChange={(_event, date) => onChange(toIso(date))}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  pillSelected: {
    borderColor: 'transparent',
    backgroundColor: Colors.primary,
  },
  pillText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  pillTextSelected: {
    fontWeight: 600,
  },
  dateBlock: {
    gap: 8,
  },
  caption: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  // Design: Ant large input, 48 high, 12 px corners, calendar icon before the text.
  field: {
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
  fieldText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
});
