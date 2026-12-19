import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { RP, useLoop } from '@/shared/components/flat-records/record-palette';
import { ThemedText } from '@/shared/components/themed-text';

type CreateVisitButtonProps = {
  label?: string;
  onPress: () => void;
};

/**
 * "Tạo phiên khám": a full width purple button on a hard 3 px edge. Pressed, it sinks 2 px and the edge shrinks to 1 px.
 * The orange square with the white plus floats 3 px (2.4 s).
 */
export function CreateVisitButton({ label = 'Tạo phiên khám', onPress }: CreateVisitButtonProps) {
  const bob = useLoop(2400);
  const plus = useAnimatedStyle(() => ({ transform: [{ translateY: -3 * bob.value }] }));

  return (
    <View style={styles.edge}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <Animated.View style={[styles.square, plus]}>
          <View style={styles.plusH} />
          <View style={styles.plusV} />
        </Animated.View>
        <ThemedText style={styles.label}>{label}</ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  // The layer under the button: the 3 px edge shows below it.
  edge: {
    alignSelf: 'stretch',
    paddingBottom: 3,
    borderRadius: 14,
    backgroundColor: RP.purpleShade,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: RP.purple,
  },
  pressed: {
    transform: [{ translateY: 2 }],
  },
  square: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: RP.orange,
  },
  plusH: {
    position: 'absolute',
    width: 12,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#FFFFFF',
  },
  plusV: {
    position: 'absolute',
    width: 3,
    height: 12,
    borderRadius: 1.5,
    backgroundColor: '#FFFFFF',
  },
  label: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
    color: '#FFFFFF',
  },
});
