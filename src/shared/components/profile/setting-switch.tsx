import { Pressable, StyleSheet, View } from 'react-native';

import { Colors } from '@/shared/constants/theme';

type SettingSwitchProps = {
  checked: boolean;
  /** A locked switch is fixed by hospital policy: dimmed and not pressable. */
  disabled?: boolean;
  accessibilityLabel: string;
  onChange: (checked: boolean) => void;
};

const WIDTH = 44;
const HEIGHT = 22;
const KNOB = 18;
const GAP = (HEIGHT - KNOB) / 2;

/**
 * Switch in the Ant Design style of BS-62 (44x22): primary track when on, grey when off, white knob. There is no
 * `Switch` in `components/ui`, and the native one looks different on Android (checkpoint decision `custom`).
 * ASSUMPTION [Unverified]: the disabled opacity 0.4 is the Ant Design v5 default; the design file does not state it.
 */
export function SettingSwitch({ checked, disabled = false, accessibilityLabel, onChange }: SettingSwitchProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      hitSlop={{ top: 11, bottom: 11, left: 4, right: 4 }}
      onPress={() => onChange(!checked)}
      style={[styles.track, { backgroundColor: checked ? Colors.primary : Colors.fill }, disabled && styles.disabled]}>
      <View style={[styles.knob, { left: checked ? WIDTH - KNOB - GAP : GAP }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: WIDTH,
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
  },
  disabled: {
    opacity: 0.4,
  },
  knob: {
    position: 'absolute',
    top: GAP,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: Colors.onPrimary,
  },
});
