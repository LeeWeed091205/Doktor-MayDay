import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius, Spacing, type ThemeColor } from '@/shared/constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'destructive';
export type ButtonSize = 'cta' | 'default';

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  /** 'pill' is fully rounded (`shape="round"` in the design). Default keeps the 12 px corners. */
  shape?: 'control' | 'pill';
  /** Adds the design's purple drop shadow. Android only approximates it with `elevation`. */
  elevated?: boolean;
};

// Heights from the style guide: 52 standard, 56 for the doctor app's primary action.
const HEIGHT: Record<ButtonSize, number> = { cta: 56, default: 52 };

const COLORS: Record<ButtonVariant, { background: ThemeColor; pressed: ThemeColor; text: ThemeColor }> = {
  primary: { background: 'primary', pressed: 'primaryActive', text: 'onPrimary' },
  secondary: { background: 'primarySoft', pressed: 'primarySoftHover', text: 'primary' },
  // Destructive is a different hue from primary so the two are never confused.
  destructive: { background: 'error', pressed: 'error', text: 'onPrimary' },
};

export function Button({
  label,
  variant = 'primary',
  size = 'default',
  loading = false,
  shape = 'control',
  elevated = false,
  disabled = false,
  ...rest
}: ButtonProps) {
  const palette = COLORS[variant];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        {
          height: HEIGHT[size],
          backgroundColor: Colors[pressed ? palette.pressed : palette.background],
        },
        shape === 'pill' && { borderRadius: HEIGHT[size] / 2 },
        elevated && styles.elevated,
        variant === 'destructive' && pressed && styles.pressedDimmed,
        disabled && styles.disabled,
      ]}
      {...rest}>
      <View style={styles.content}>
        {loading && <ActivityIndicator color={Colors[palette.text]} />}
        <ThemedText themeColor={palette.text} style={styles.label}>
          {label}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minWidth: 44,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  label: {
    fontWeight: 600,
  },
  // Design: 0 8px 20px -6px rgba(75,75,163,.5). RN has no spread radius, so iOS uses a slightly smaller radius.
  elevated: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 6,
  },
  pressedDimmed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.5,
  },
});
