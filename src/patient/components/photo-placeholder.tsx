import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Fonts } from '@/shared/constants/theme';

type PhotoPlaceholderProps = {
  height: number;
  radius: number;
  label: string;
  /** Fades the tile (a photo still uploading in BN-14). */
  dim?: boolean;
};

/**
 * A grey tile with a caption where the design has not got its picture yet ("ảnh sẩn phù"...: the hospital has to supply the
 * real photos). The design stripes it; this is a flat fill of the average colour.
 */
export function PhotoPlaceholder({ height, radius, label, dim = false }: PhotoPlaceholderProps) {
  return (
    <View style={[styles.tile, { height, borderRadius: radius }, dim && styles.dim]}>
      <ThemedText style={styles.label}>{label}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: Colors.placeholderFill,
  },
  dim: {
    opacity: 0.6,
  },
  label: {
    paddingHorizontal: 6,
    fontFamily: Fonts.mono,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: 400,
    color: Colors.placeholderInk,
    textAlign: 'center',
  },
});
