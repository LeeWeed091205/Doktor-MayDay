import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type AdminScreenHeaderProps = {
  title: string;
  subtitle?: string;
  /** The tilted picture hanging off the right edge (66 px). */
  illustration?: ReactNode;
  /** A round button at the right, e.g. "+" to add a row on the screens that only exist with the backend. */
  action?: { icon: AntIconName; label: string; onPress: () => void };
  onBack: () => void;
};

/** Top bar of the admin detail screens (AD-11 to AD-14): back arrow, title with a grey line under it, and a tilted picture. */
export function AdminScreenHeader({ title, subtitle, illustration, action, onBack }: AdminScreenHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { marginTop: insets.top }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={onBack} style={styles.back}>
        <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
      </Pressable>
      <View style={styles.text}>
        <ThemedText accessibilityRole="header" numberOfLines={1} style={styles.title}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText numberOfLines={1} themeColor="inkTertiary" style={styles.subtitle}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {illustration ? <View style={styles.picture}>{illustration}</View> : null}
      {action ? (
        <Pressable accessibilityRole="button" accessibilityLabel={action.label} onPress={action.onPress} style={styles.action}>
          <AntIcon name={action.icon} size={20} color={Colors.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: 58 px high, padding 0 16 0 8, gap 6.
  header: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 8,
    paddingRight: 16,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  action: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: Colors.primarySoft,
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 600,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  // Design: 66 px picture turned 10 degrees, 8 px out of the bar, with a soft purple shadow (same as `IntakeHeader`).
  picture: {
    margin: -8,
    marginLeft: 0,
    transform: [{ rotate: '10deg' }],
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
