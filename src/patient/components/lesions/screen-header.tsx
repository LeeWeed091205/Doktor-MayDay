import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type ScreenHeaderProps = {
  title: string;
  /** Replaces the default `router.back()`. */
  onBack?: () => void;
  right?: ReactNode;
};

/** Back arrow, title and an optional action at the right, as the diary screens draw it. */
export function ScreenHeader({ title, onBack, right }: ScreenHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { marginTop: insets.top }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quay lại"
        onPress={onBack ?? (() => router.back())}
        style={styles.iconButton}>
        <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
      </Pressable>
      <ThemedText accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </ThemedText>
      {right}
    </View>
  );
}

export const headerStyles = StyleSheet.create({
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const styles = StyleSheet.create({
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 8,
    paddingRight: 16,
  },
  iconButton: headerStyles.iconButton,
  title: {
    flex: 1,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
});
