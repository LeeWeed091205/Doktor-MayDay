import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChoicePill } from '@/patient/components/record/date-chips';
import { AddButton, ChipRows } from '@/patient/components/record/grid-question';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import type { AnswerValue, QuestionOption } from '@/patient/logic/record/types';

/** One kind of wheal the patient describes (BN-B3c "Dạng n"). */
export type LesionForm = {
  id: string;
  shape?: string;
  size?: string;
  duration?: string;
  time?: string[];
};

/** The answer: the forms without a drug and with one. */
export type LesionAnswer = { noMed: LesionForm[]; withMed: LesionForm[] };

type Tab = keyof LesionAnswer;

const TABS: { key: Tab; label: string }[] = [
  { key: 'noMed', label: 'Khi KHÔNG thuốc' },
  { key: 'withMed', label: 'Khi CÓ thuốc' },
];

const SHAPES: QuestionOption[] = [
  { value: 'ring', label: 'Hình vòng' },
  { value: 'broken', label: 'Đứt đoạn' },
  { value: 'map', label: 'Bản đồ' },
  { value: 'round', label: 'Tròn' },
  { value: 'dot', label: 'Chấm' },
  { value: 'other', label: 'Khác' },
];

const SIZES: QuestionOption[] = [
  { value: 'le5', label: '≤ 5mm' },
  { value: 'gt5', label: '> 5mm' },
];

// ASSUMPTION: the design says these time marks still need the team's decision ("cần nhóm chốt"); the words are the design's.
const DURATIONS: QuestionOption[] = [
  { value: 'lt2h', label: '< 2 giờ' },
  { value: '2to6h', label: '2–6 giờ' },
  { value: '6to24h', label: '6–24 giờ' },
];

const TIMES: QuestionOption[] = [
  { value: 'morning', label: 'Sáng' },
  { value: 'afternoon', label: 'Chiều' },
  { value: 'night', label: 'Đêm' },
];

// The form shown while a list is empty keeps one id, so it does not remount while the patient taps in it.
const BLANK: LesionForm = { id: 'form-0' };

let nextId = 1;

function newForm(): LesionForm {
  return { id: `form-${Date.now()}-${nextId++}` };
}

function asAnswer(value: AnswerValue | undefined): LesionAnswer {
  const stored = value && typeof value === 'object' && !Array.isArray(value) ? (value as Partial<LesionAnswer>) : {};
  return { noMed: stored.noMed ?? [], withMed: stored.withMed ?? [] };
}

type LesionFormsProps = {
  value: AnswerValue | undefined;
  onChange: (value: LesionAnswer) => void;
  /** Space between the switch, the card and the add button: the step's own gap in the design (12). */
  gap?: number;
};

/**
 * BN-B3c: a switch "Khi KHÔNG thuốc" / "Khi CÓ thuốc", and under it the forms of the chosen side as cards ("Dạng n") with shape, size,
 * how long a wheal stays and when it shows up, then "+ Thêm một dạng tổn thương". The two sides keep their own forms. A side
 * always has at least one form, so "Xoá" is hidden on the last one.
 */
export function LesionForms({ value, onChange, gap = 12 }: LesionFormsProps) {
  const [tab, setTab] = useState<Tab>('noMed');
  const answer = asAnswer(value);
  const stored = answer[tab];
  const forms = stored.length > 0 ? stored : [BLANK];

  function save(next: LesionForm[]) {
    onChange({ ...answer, [tab]: next });
  }

  function patch(id: string, change: Partial<LesionForm>) {
    save(forms.map((form) => (form.id === id ? { ...form, ...change } : form)));
  }

  function toggleTime(form: LesionForm, time: string) {
    const current = form.time ?? [];
    patch(form.id, { time: current.includes(time) ? current.filter((item) => item !== time) : [...current, time] });
  }

  return (
    <View style={{ gap }}>
      <View accessibilityRole="tablist" style={styles.tabs}>
        {TABS.map((item) => {
          const selected = item.key === tab;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityLabel={item.label}
              accessibilityState={{ selected }}
              onPress={() => setTab(item.key)}
              style={[styles.tab, selected && styles.tabSelected]}>
              <ThemedText
                themeColor={selected ? 'text' : 'inkSecondary'}
                style={[styles.tabText, selected && styles.tabTextSelected]}>
                {item.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
      {forms.map((form, index) => (
        <View key={form.id} style={styles.card}>
          <View style={styles.cardHead}>
            <ThemedText style={styles.cardTitle}>{`Dạng ${index + 1}`}</ThemedText>
            {forms.length > 1 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Xoá dạng ${index + 1}`}
                hitSlop={8}
                onPress={() => save(forms.filter((item) => item.id !== form.id))}>
                <ThemedText themeColor="error" style={styles.remove}>
                  Xoá
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
          <ThemedText themeColor="inkTertiary" style={styles.caption}>
            DẠNG TỔN THƯƠNG
          </ThemedText>
          <View accessibilityRole="radiogroup" accessibilityLabel={`Dạng tổn thương ${index + 1}`} style={styles.pills}>
            {SHAPES.map((option) => (
              <ChoicePill
                key={option.value}
                label={option.label}
                selected={form.shape === option.value}
                onPress={() => patch(form.id, { shape: option.value })}
              />
            ))}
          </View>
          <ThemedText themeColor="inkTertiary" style={styles.caption}>
            KÍCH THƯỚC
          </ThemedText>
          <ChipRows
            options={SIZES}
            columns={2}
            height={44}
            label={`Kích thước ${index + 1}`}
            value={form.size}
            onChange={(size) => patch(form.id, { size })}
          />
          <ThemedText themeColor="inkTertiary" style={styles.caption}>
            MỖI NỐT TỒN TẠI
          </ThemedText>
          <View accessibilityRole="radiogroup" accessibilityLabel={`Mỗi nốt tồn tại ${index + 1}`} style={styles.pills}>
            {DURATIONS.map((option) => (
              <ChoicePill
                key={option.value}
                label={option.label}
                selected={form.duration === option.value}
                onPress={() => patch(form.id, { duration: option.value })}
              />
            ))}
          </View>
          <ThemedText themeColor="inkTertiary" style={styles.caption}>
            HAY XUẤT HIỆN
          </ThemedText>
          <ChipRows
            options={TIMES}
            columns={3}
            height={44}
            multiple
            label={`Hay xuất hiện ${index + 1}`}
            value={form.time}
            onChange={(time) => toggleTime(form, time)}
          />
        </View>
      ))}
      <AddButton label="Thêm một dạng tổn thương" height={44} onPress={() => save([...forms, newForm()])} />
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: 14,
    backgroundColor: Colors.fillTertiary,
  },
  tab: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  tabSelected: {
    backgroundColor: Colors.background,
    // Design: 0 1px 3px rgba(0,0,0,.08).
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  tabText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  tabTextSelected: {
    fontWeight: 600,
  },
  card: {
    gap: 8,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  remove: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  caption: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
