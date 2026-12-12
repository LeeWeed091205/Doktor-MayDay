import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type TodoCardProps = {
  icon: AntIconName;
  title: string;
  subtitle: string;
  onPress: () => void;
};

/** A "Việc cần làm" card of BN-60 with an icon tile, two lines of text and a chevron. */
export function TodoCard({ icon, title, subtitle, onPress }: TodoCardProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${subtitle}`} onPress={onPress} style={styles.card}>
      <View style={styles.tile}>
        <AntIcon name={icon} size={20} color={Colors.primary} />
      </View>
      <View style={styles.text}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.subtitle}>
          {subtitle}
        </ThemedText>
      </View>
      <ThemedText themeColor="inkTertiary" style={styles.chevron}>
        ›
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  tile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  chevron: {
    fontSize: 20,
    lineHeight: 20,
    fontWeight: 400,
  },
});
