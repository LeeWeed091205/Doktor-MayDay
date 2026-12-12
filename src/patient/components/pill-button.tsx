import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type PillButtonProps = {
  label: string;
  /** 'danger' is the red call button; 'ghost' is the plain Ant default button of BN-02. */
  tone: 'danger' | 'ghost';
  icon?: ReactNode;
  disabled?: boolean;
  onPress: () => void;
};

/** 52 px pill with an optional icon: the red and the plain buttons of the emergency screens (the shared Button has neither). */
export function PillButton({ label, tone, icon, disabled = false, onPress }: PillButtonProps) {
  const danger = tone === 'danger';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        danger ? styles.danger : styles.ghost,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <View style={styles.content}>
        {icon}
        <ThemedText themeColor={danger ? 'onPrimary' : 'text'} style={styles.label}>
          {label}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    minWidth: 44,
    paddingHorizontal: 24,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  danger: {
    backgroundColor: Colors.error,
    // Design: 0 8px 20px -6px rgba(207,19,34,.5). RN has no spread radius, so the radius is smaller.
    shadowColor: Colors.error,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 6,
  },
  ghost: {
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.5,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
});
