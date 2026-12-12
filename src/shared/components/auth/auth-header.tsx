import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Spacing } from '@/shared/constants/theme';

type AuthHeaderProps = {
  title: string;
  onBack?: () => void;
};

export function AuthHeader({ title, onBack }: AuthHeaderProps) {
  return (
    <View style={styles.row}>
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={onBack} style={styles.back}>
          <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
        </Pressable>
      ) : (
        <View style={styles.back} />
      )}
      <ThemedText accessibilityRole="header" style={styles.title}>
        {title}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    height: 56,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
});
