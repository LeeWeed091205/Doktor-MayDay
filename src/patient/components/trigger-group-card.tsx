import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, FontFamily, Radius, type ThemeColor } from '@/shared/constants/theme';

type TriggerGroupCardProps = {
  title: string;
  icon: AntIconName;
  /** Colours of the 32 px tile that holds the icon. */
  tile: { background: ThemeColor; ink: ThemeColor };
  /** What to write under the group once it is ticked ("Tên thuốc và thời gian từ lúc dùng…"); also shown while it is not. */
  placeholder: string;
  selected: boolean;
  detail: string;
  onToggle: () => void;
  onChangeDetail: (text: string) => void;
};

/** One group of BN-17 (food, drug, insect, other). Ticking it opens a field to say which one and when; unticked it only shows the prompt. */
export function TriggerGroupCard({
  title,
  icon,
  tile,
  placeholder,
  selected,
  detail,
  onToggle,
  onChangeDetail,
}: TriggerGroupCardProps) {
  return (
    <View style={[styles.card, selected && styles.cardSelected]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={title}
        accessibilityState={{ checked: selected }}
        onPress={onToggle}
        style={styles.head}>
        <View style={[styles.tile, { backgroundColor: Colors[tile.background] }]}>
          <AntIcon name={icon} size={16} color={Colors[tile.ink]} />
        </View>
        <ThemedText style={styles.title}>{title}</ThemedText>
        {selected ? <AntIcon name="CheckCircleFilled" size={18} color={Colors.primary} /> : null}
      </Pressable>
      {selected ? (
        <TextInput
          accessibilityLabel={`${title}: ${placeholder}`}
          placeholder={placeholder}
          placeholderTextColor={Colors.inkTertiary}
          selectionColor={Colors.primary}
          value={detail}
          onChangeText={onChangeDetail}
          style={styles.input}
        />
      ) : (
        <ThemedText themeColor="inkTertiary" style={styles.prompt}>
          {placeholder}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardSelected: {
    // 2 px border instead of 1: the padding drops by 1 px so the card keeps its size.
    paddingVertical: 9,
    paddingHorizontal: 11,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  tile: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  title: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  prompt: {
    paddingLeft: 42,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: Radius.control,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
    fontFamily: FontFamily.body,
    fontSize: 15,
    color: Colors.text,
  },
});
