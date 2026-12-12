import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, type ButtonProps } from '@/shared/components/ui/button';

/**
 * Button row pinned to the bottom of a patient screen. No fill and no divider, so the page gradient (`--scr-bg`) shows
 * through to the bottom edge (a white bar clashed with it on BS-11).
 */
export function BottomActionBar(props: ButtonProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
      <Button shape="pill" {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
