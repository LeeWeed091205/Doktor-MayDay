import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type AccountActionRowProps = {
  icon: AntIconName;
  title: string;
  subtitle: string;
  /** Red tile and title (AD-21 "Khoá tài khoản"). */
  destructive?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/**
 * A two-line action row of AD-21: icon tile, title, a grey line under it and "›". `AdminMenuRow` has one line only, so this
 * is a separate row.
 */
export function AccountActionRow({ icon, title, subtitle, destructive = false, disabled = false, onPress }: AccountActionRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, disabled && styles.disabled]}>
      <View style={[styles.tile, destructive && styles.tileDestructive]}>
        <AntIcon name={icon} size={18} color={destructive ? Colors.error : Colors.primary} />
      </View>
      <View style={styles.text}>
        <ThemedText numberOfLines={1} themeColor={destructive ? 'error' : 'text'} style={styles.title}>
          {title}
        </ThemedText>
        <ThemedText numberOfLines={1} themeColor="inkTertiary" style={styles.subtitle}>
          {subtitle}
        </ThemedText>
      </View>
      <ThemedText themeColor="inkTertiary" style={styles.arrow}>
        ›
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Design: min height 60, gap 12, a light line under each row.
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  pressed: {
    backgroundColor: Colors.fillQuaternary,
  },
  disabled: {
    opacity: 0.5,
  },
  // Design: 40 px tile, radius 12, soft purple (soft red for the destructive row).
  tile: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
  },
  tileDestructive: {
    backgroundColor: Colors.errorSoft,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  title: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 500,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  arrow: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: 400,
  },
});
