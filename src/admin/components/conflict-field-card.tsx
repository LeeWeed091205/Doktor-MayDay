import { Pressable, StyleSheet, View } from 'react-native';

import { MONO_FONT } from '@/admin/components/detail-field';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type ConflictChoice = 'mine' | 'theirs';

type ConflictFieldCardProps = {
  field: { name: string; mine: string; theirs: string };
  /** The person who saved the other version ("le.thi.hoa"). */
  savedBy: string;
  choice: ConflictChoice;
  onChoose: (next: ConflictChoice) => void;
};

type OptionProps = {
  title: string;
  value: string;
  selected: boolean;
  onPress: () => void;
};

/** One of the two answers of AD-37: a round radio, the title and the value of that version. */
function ChoiceOption({ title, value, selected, onPress }: OptionProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${title}: ${value}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionSelected]}>
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected ? <AntIcon name="CheckOutlined" size={12} color={Colors.onPrimary} /> : null}
      </View>
      <View style={styles.optionText}>
        <ThemedText style={[styles.optionTitle, { fontWeight: selected ? 600 : 400 }]}>{title}</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.optionValue}>
          {value}
        </ThemedText>
      </View>
    </Pressable>
  );
}

/**
 * A field that both people changed (AD-37): "Giữ bản của tôi" or "Lấy bản của <người kia>". The chosen option has a purple
 * border and a tick inside the ring, so it does not rely on colour alone.
 */
export function ConflictFieldCard({ field, savedBy, choice, onChoose }: ConflictFieldCardProps) {
  return (
    <View accessibilityRole="radiogroup" style={styles.card}>
      {/* The design draws the two options only; the field name is added so that more than one clashing field can be told apart. */}
      <ThemedText style={styles.name}>{field.name}</ThemedText>
      <ChoiceOption title="Giữ bản của tôi" value={field.mine} selected={choice === 'mine'} onPress={() => onChoose('mine')} />
      <ChoiceOption
        title={`Lấy bản của ${savedBy}`}
        value={field.theirs}
        selected={choice === 'theirs'}
        onPress={() => onChoose('theirs')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
  },
  name: {
    fontFamily: MONO_FONT,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  // Design: min height 52, radius 14, padding 12 14, gap 12, 1 px light border; chosen: 2 px purple border, soft purple fill.
  option: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  optionSelected: {
    borderWidth: 2,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  // Design: 22 px ring with a 1.5 px border; chosen: a purple disc (a 7 px border in the design), here with a tick.
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  radioSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  optionText: {
    flex: 1,
    gap: 2,
  },
  optionTitle: {
    fontSize: 15,
    lineHeight: 22,
  },
  optionValue: {
    fontSize: 13,
    lineHeight: 19,
  },
});
