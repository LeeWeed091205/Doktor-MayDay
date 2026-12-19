import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { reachableMedia } from '@/shared/api/media-url';
import { DoctorFemaleIllustration } from '@/shared/components/auth/illustrations/doctor-female';
import { AntIcon } from '@/shared/components/icons/ant-icon';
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
  /** Link of the uploaded avatar; the doctor illustration is drawn when absent. */
  avatarUrl?: string;
  /** When set, the avatar is a button (change or remove the photo). */
  onEditAvatar?: () => void;
};

/**
 * Avatar, name and email of BS-60. ASSUMPTION [Unverified]: the design's drop-shadow on the artwork is not drawn
 * (react-native-svg has no filter); this is a known deviation.
 */
export function ProfileHero({ name, email, avatarUrl, onEditAvatar }: ProfileHeroProps) {
  // A link that cannot be loaded (e.g. the MinIO host is out of reach) falls back to the illustration, not a blank circle.
  const [failedUrl, setFailedUrl] = useState<string>();
  const photo = avatarUrl && avatarUrl !== failedUrl ? avatarUrl : undefined;
  return (
    <View style={styles.hero}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Đổi ảnh đại diện"
        disabled={!onEditAvatar}
        onPress={onEditAvatar}
        style={styles.ring}>
        <View style={styles.avatar}>
          {photo ? (
            <Image source={reachableMedia(photo)} style={styles.photo} contentFit="cover" onError={() => setFailedUrl(photo)} />
          ) : (
            <DoctorFemaleIllustration size={ARTWORK} />
          )}
        </View>
        {onEditAvatar ? (
          <View style={styles.camera}>
            <AntIcon name="CameraOutlined" size={14} color={Colors.onPrimary} />
          </View>
        ) : null}
      </Pressable>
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
  photo: {
    width: AVATAR,
    height: AVATAR,
  },
  camera: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.background,
    backgroundColor: Colors.accent,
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
