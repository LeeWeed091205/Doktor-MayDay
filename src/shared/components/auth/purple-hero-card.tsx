import { StyleSheet, View } from 'react-native';

import { Colors } from '@/shared/constants/theme';

type PurpleHeroCardProps = {
  /** Illustration rendered at 190 px, tilted and rising above the card edge (not clipped). */
  illustration: (size: number) => React.ReactNode;
};

/** Purple hero card shared by BS-02 and BS-04. The drop-shadow of the illustration is not reproduced. */
export function PurpleHeroCard({ illustration }: PurpleHeroCardProps) {
  return (
    <View style={styles.card}>
      <View pointerEvents="none" style={styles.clip}>
        <View style={styles.coral} />
        <View style={styles.white} />
      </View>
      <View pointerEvents="none" style={styles.art}>
        {illustration(190)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'stretch',
    height: 140,
    flexShrink: 0,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    // Design: 0 12px 24px -10px rgba(75,75,163,.6). RN has no spread radius; Android only approximates with elevation.
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 8,
  },
  clip: {
    ...StyleSheet.absoluteFill,
    borderRadius: 24,
    overflow: 'hidden',
  },
  coral: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: Colors.accent,
    opacity: 0.9,
  },
  white: {
    position: 'absolute',
    left: -30,
    bottom: -60,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  art: {
    position: 'absolute',
    left: '50%',
    bottom: -8,
    width: 190,
    height: 190,
    marginLeft: -95,
    transform: [{ rotate: '-8deg' }],
  },
});
