import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { RP, useLoop } from '@/shared/components/flat-records/record-palette';
import { TagIcon, type TagIconName } from '@/shared/components/flat-records/status-tag';
import { ThemedText } from '@/shared/components/themed-text';

type HardButtonProps = {
  label: string;
  icon: TagIconName;
  /** 'solid' is the purple primary action; 'outline' the white one with a pale edge. */
  variant: 'solid' | 'outline';
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  /** The icons of two buttons side by side float out of step: `phase` × 600 ms. */
  phase?: number;
};

const LOOK = {
  solid: { fill: RP.purple, edge: RP.purpleShade, border: RP.purple, text: '#FFFFFF' },
  outline: { fill: '#FFFFFF', edge: RP.purpleBorder, border: RP.purpleBorder, text: RP.purpleDeep },
} as const;

/**
 * A 14 px button on a hard 3 px edge (no blur). Pressed, it sinks 2 px and the edge shrinks to 1 px. Its 20 px icon floats
 * 3 px (2.6 s).
 */
export function HardButton({ label, icon, variant, onPress, loading = false, disabled = false, phase = 0 }: HardButtonProps) {
  const look = LOOK[variant];
  const float = useLoop(2600, phase * 600);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -3 * float.value }] }));

  return (
    <View style={[styles.edge, { backgroundColor: look.edge }, disabled && styles.disabled]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: disabled || loading, busy: loading }}
        disabled={disabled || loading}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: look.fill, borderColor: look.border },
          pressed && styles.pressed,
        ]}>
        {loading ? (
          <ActivityIndicator color={look.text} />
        ) : (
          <Animated.View style={iconStyle}>
            <TagIcon name={icon} color={look.text} size={20} />
          </Animated.View>
        )}
        <ThemedText style={[styles.label, { color: look.text }]}>{label}</ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  edge: {
    flex: 1,
    paddingBottom: 3,
    borderRadius: 14,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  pressed: {
    transform: [{ translateY: 2 }],
  },
  disabled: {
    opacity: 0.55,
  },
  label: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
  },
});
