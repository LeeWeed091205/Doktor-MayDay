import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { BnChip } from '@/patient/components/bn-chip';
import { BnInput } from '@/patient/components/bn-input';
import { AddButton } from '@/patient/components/record/grid-question';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import type { AnswerValue } from '@/patient/logic/record/types';

/** One relative who had a similar disease (BN-A9, BN-B8). */
export type PersonItem = {
  id: string;
  /** "Bố" */
  member: string;
  /** "Mày đay" */
  condition: string;
  /** "Từng đợt, hay tái phát mùa lạnh" */
  course: string;
};

// ASSUMPTION: the design shows the "Thành viên" field filled with "Bố" and a chevron, without its list; these choices are ours.
const MEMBERS = ['Bố', 'Mẹ', 'Anh/Chị/Em', 'Ông/Bà', 'Con', 'Khác'];

// The card shown while the list is empty keeps one id, so it does not remount while the patient types in it.
const BLANK: PersonItem = { id: 'person-0', member: '', condition: '', course: '' };

let nextId = 1;

function asItems(value: AnswerValue | undefined): PersonItem[] {
  return Array.isArray(value) && value.length > 0 && typeof value[0] === 'object' ? (value as unknown as PersonItem[]) : [];
}

type PersonCardProps = {
  index: number;
  item: PersonItem;
  onChange: (change: Partial<PersonItem>) => void;
  onRemove: () => void;
};

function PersonCard({ index, item, onChange, onRemove }: PersonCardProps) {
  const [choosing, setChoosing] = useState(false);

  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <View style={styles.who}>
          <View style={styles.avatar}>
            <AntIcon name="UserOutlined" size={16} color={Colors.primary} />
          </View>
          <ThemedText style={styles.cardTitle}>{`Người ${index + 1}`}</ThemedText>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Xoá người ${index + 1}`} hitSlop={8} onPress={onRemove}>
          <ThemedText themeColor="error" style={styles.remove}>
            Xoá
          </ThemedText>
        </Pressable>
      </View>
      <View style={styles.pair}>
        <View style={styles.half}>
          <View style={styles.field}>
            <ThemedText themeColor="inkSecondary" style={styles.fieldLabel}>
              Thành viên
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Thành viên"
              accessibilityState={{ expanded: choosing }}
              onPress={() => setChoosing((open) => !open)}
              style={styles.select}>
              <ThemedText themeColor={item.member ? 'text' : 'inkTertiary'} numberOfLines={1} style={styles.selectText}>
                {item.member || 'Chọn'}
              </ThemedText>
              <AntIcon name="DownOutlined" size={14} color={Colors.inkTertiary} />
            </Pressable>
          </View>
        </View>
        <View style={styles.half}>
          <BnInput label="Bệnh lý" value={item.condition} onChangeText={(condition) => onChange({ condition })} />
        </View>
      </View>
      {choosing ? (
        <View style={styles.members}>
          {MEMBERS.map((member) => (
            <BnChip
              key={member}
              label={member}
              selected={item.member === member}
              onPress={() => {
                onChange({ member });
                setChoosing(false);
              }}
            />
          ))}
        </View>
      ) : null}
      <BnInput label="Diễn biến" value={item.course} onChangeText={(course) => onChange({ course })} />
    </View>
  );
}

type PeopleListProps = {
  value: AnswerValue | undefined;
  onChange: (value: PersonItem[]) => void;
};

/**
 * BN-A9 and BN-B8: one card per relative ("Người n" with "Xoá": member, disease, course) and "+ Thêm người trong gia đình". An
 * empty list shows one blank card, as the design does.
 */
export function PeopleList({ value, onChange }: PeopleListProps) {
  const stored = asItems(value);
  const items = stored.length > 0 ? stored : [BLANK];

  function patch(id: string, change: Partial<PersonItem>) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }

  return (
    <View style={styles.container}>
      {items.map((item, index) => (
        <PersonCard
          key={item.id}
          index={index}
          item={item}
          onChange={(change) => patch(item.id, change)}
          onRemove={() => onChange(items.filter((other) => other.id !== item.id))}
        />
      ))}
      <AddButton
        label="Thêm người trong gia đình"
        onPress={() => onChange([...items, { id: `person-${Date.now()}-${nextId++}`, member: '', condition: '', course: '' }])}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  card: {
    gap: 10,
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
  who: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: Colors.primarySoft,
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
  pair: {
    flexDirection: 'row',
    gap: 10,
  },
  half: {
    flex: 1,
    minWidth: 0,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 500,
  },
  select: {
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
  selectText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  members: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
