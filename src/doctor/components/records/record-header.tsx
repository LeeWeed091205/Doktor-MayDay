import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type RecordHeaderProps = {
  title: string;
  subtitle?: string;
  /** "back" is the arrow of the step screens; "close" is the cross of BS-30. */
  icon?: 'back' | 'close';
  onPressIcon?: () => void;
  /** Save status chip at the right edge. */
  right?: ReactNode;
};

/** Top bar of the record screens: back or close button, title and subtitle, save chip. */
export function RecordHeader({ title, subtitle, icon = 'back', onPressIcon, right }: RecordHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { marginTop: insets.top }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={icon === 'close' ? 'Đóng' : 'Quay lại'}
        onPress={onPressIcon ?? (() => router.back())}
        style={styles.iconButton}>
        <AntIcon name={icon === 'close' ? 'CloseOutlined' : 'ArrowLeftOutlined'} size={22} color={Colors.text} />
      </Pressable>
      <View style={styles.titles}>
        <ThemedText accessibilityRole="header" numberOfLines={1} style={styles.title}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText themeColor="inkTertiary" numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 8,
    paddingRight: 16,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titles: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 600,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 18,
  },
});
