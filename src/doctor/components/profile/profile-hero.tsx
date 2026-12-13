import { StyleSheet, View } from 'react-native';

import { DoctorFemaleIllustration } from '@/shared/components/auth/illustrations/doctor-female';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

const AVATAR = 120;
const RING = 6;
// The design draws the artwork at 132 px inside a 120 px circle, so the circle crops it.
const ARTWORK = 132;

type ProfileHeroProps = {
  name: string;
  /** Not shown when ''. */
  email: string;
};

/**
 * Avatar, name and email of BS-60. ASSUMPTION [Unverified]: the design's drop-shadow on the artwork is not drawn
 * (react-native-svg has no filter); this is a known deviation.
 */
export function ProfileHero({ name, email }: ProfileHeroProps) {
  return (
    <View style={styles.hero}>
      <View style={styles.ring}>
        <View style={styles.avatar}>
          <DoctorFemaleIllustration size={ARTWORK} />
        </View>
      </View>
      <ThemedText style={styles.name}>{name}</ThemedText>
      {email ? (
        <ThemedText themeColor="inkSecondary" style={styles.email}>
          {email}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: 6,
  },
  // The design's `box-shadow: 0 0 0 6px` takes no layout space, so the ring is a padded wrapper pulled back by a negative
  // margin: the name keeps the same distance from the 120 px circle.
  ring: {
    padding: RING,
    borderRadius: (AVATAR + RING * 2) / 2,
    backgroundColor: Colors.avatarRing,
    margin: -RING,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: Colors.primarySoft,
  },
  name: {
    marginTop: 6,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
  email: {
    fontSize: 14,
    lineHeight: 22,
  },
});
