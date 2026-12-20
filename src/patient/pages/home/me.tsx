import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { removeAvatar, uploadAvatar } from '@/patient/api/account';
import { getMyProfile, type PatientProfile } from '@/patient/api/home';
import { ApiError, getApiBaseUrl } from '@/shared/api/client';
import { reachableMedia } from '@/shared/api/media-url';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { PatientUserIllustration } from '@/patient/components/illustrations/patient-user';
import { LogoutSheet } from '@/patient/components/logout-sheet';
import { RecordRow } from '@/patient/components/record-row';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { showAlert } from '@/shared/components/ui/dialog';
import { Colors, FontFamily } from '@/shared/constants/theme';
import { Routes } from '@/routes';

/**
 * BN-66 "Cá nhân": who the patient is (from the HIS, read-only), the settings and the sign-out, which opens BN-69.
 * "Sửa SĐT, email" and "Bảo mật & quyền riêng tư" are drawn as in the design but lead nowhere: the design has no screen for
 * them. The "Cỡ chữ lớn" row was removed: it only remembered the choice and changed nothing.
 *
 * Task 6.2: "Đổi mật khẩu" opens the shared change-password screen. With the backend the avatar is a button that uploads or
 * removes the photo (`PUT`/`DELETE /profile/avatar`, as the doctor's BS-60); the mock keeps the illustration only.
 */
export default function MeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [failed, setFailed] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  // A link that cannot be loaded (e.g. MinIO out of reach) falls back to the illustration, not a blank circle.
  const [failedAvatar, setFailedAvatar] = useState<string>();

  const load = useCallback(() => {
    setFailed(false);
    getMyProfile()
      .then(setProfile)
      .catch(() => setFailed(true));
  }, []);

  useFocusEffect(load);

  async function pickAvatar(source: 'camera' | 'library') {
    try {
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 };
      const result =
        source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      const asset = result.assets[0];
      await uploadAvatar({ uri: asset.uri, fileName: asset.fileName, fileSize: asset.fileSize, mimeType: asset.mimeType, webFile: asset.file });
      load();
    } catch (error) {
      showAlert('Không đổi được ảnh', error instanceof ApiError ? error.message : 'Thử lại sau.');
    }
  }

  async function dropAvatar() {
    try {
      await removeAvatar();
      load();
    } catch (error) {
      showAlert('Không xoá được ảnh', error instanceof ApiError ? error.message : 'Thử lại sau.');
    }
  }

  function handleEditAvatar(hasPhoto: boolean) {
    showAlert('Ảnh đại diện', undefined, [
      { text: 'Chọn từ thư viện', onPress: () => void pickAvatar('library') },
      { text: 'Chụp ảnh', onPress: () => void pickAvatar('camera') },
      ...(hasPhoto ? [{ text: 'Xoá ảnh', style: 'destructive' as const, onPress: () => void dropAvatar() }] : []),
      { text: 'Đóng', style: 'cancel' as const },
    ]);
  }

  const photo = profile?.avatarUrl && profile.avatarUrl !== failedAvatar ? profile.avatarUrl : undefined;
  const canEditAvatar = Boolean(getApiBaseUrl());

  return (
    <AuthBackground>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
        {failed ? (
          <View style={styles.failed}>
            <ThemedText style={styles.failedTitle}>Không tải được dữ liệu</ThemedText>
            <Button shape="pill" variant="secondary" label="Thử lại" onPress={load} />
          </View>
        ) : null}

        {profile ? (
          <>
            <View style={styles.who}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Đổi ảnh đại diện"
                disabled={!canEditAvatar}
                onPress={() => handleEditAvatar(Boolean(profile.avatarUrl))}
                style={styles.avatarRing}>
                <View style={[styles.avatar, photo ? styles.avatarClip : null]}>
                  {photo ? (
                    <Image
                      source={reachableMedia(photo)}
                      style={styles.photo}
                      contentFit="cover"
                      onError={() => setFailedAvatar(photo)}
                    />
                  ) : (
                    <PatientUserIllustration size={151} style={styles.avatarPicture} />
                  )}
                </View>
                {canEditAvatar ? (
                  <View style={styles.camera}>
                    <AntIcon name="CameraOutlined" size={14} color={Colors.onPrimary} />
                  </View>
                ) : null}
              </Pressable>
              <ThemedText accessibilityRole="header" style={styles.name}>
                {profile.fullName}
              </ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.contact}>
                {profile.contactLine}
              </ThemedText>
            </View>

            {profile.birthYear || profile.gender || profile.addressLine ? (
              <View style={styles.card}>
                <InfoLine label="Năm sinh" value={profile.birthYear} />
                <InfoLine label="Giới tính" value={profile.gender} />
                <InfoLine label="Địa chỉ" value={profile.addressLine} />
              </View>
            ) : null}

            <View>
              {/* The backend has no email for an account, so the design's "Sửa SĐT, email" opens the person edit (PROFILE_PERSON_PUT). */}
              <RecordRow
                icon="EditOutlined"
                tile={{ background: Colors.primarySoft, ink: Colors.primary }}
                title="Sửa thông tin cá nhân"
                onPress={() => router.push(Routes.patient.myPerson())}
              />
              <RecordRow
                icon="SafetyCertificateOutlined"
                tile={{ background: Colors.tagCyanBg, ink: Colors.tagCyanText }}
                title="Thông tin hành chính y tế"
                onPress={() => router.push(Routes.patient.myMedical())}
              />
              <RecordRow
                icon="LockOutlined"
                tile={{ background: Colors.tagPurpleBg, ink: Colors.tagPurpleText }}
                title="Đổi mật khẩu"
                onPress={() => router.push(Routes.patient.myPassword())}
              />
              <RecordRow
                icon="LogoutOutlined"
                tile={{ background: Colors.errorSoft, ink: Colors.error }}
                title="Đăng xuất"
                danger
                onPress={() => setSignOutOpen(true)}
              />
            </View>
          </>
        ) : null}
      </ScrollView>
      <LogoutSheet visible={signOutOpen} onClose={() => setSignOutOpen(false)} />
    </AuthBackground>
  );
}

/** Not shown when `value` is '' (the backend has no such data for this patient). */
function InfoLine({ label, value }: { label: string; value: string }) {
  if (!value) {
    return null;
  }
  return (
    <View style={styles.line}>
      <ThemedText themeColor="textSecondary" style={styles.lineText}>
        {label}
      </ThemedText>
      <ThemedText style={[styles.lineText, styles.lineValue]}>{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  failed: {
    gap: 8,
    padding: 16,
  },
  failedTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  who: {
    alignItems: 'center',
    gap: 6,
    paddingTop: 8,
  },
  // Design: a 120 px soft purple disc with a 6 px paler ring, the picture 151 px and 6 px low so it overflows the disc.
  avatarRing: {
    width: 132,
    height: 132,
    borderRadius: 66,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.avatarRing,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  // Only a photo is clipped to the disc: the illustration overflows it on purpose.
  avatarClip: {
    overflow: 'hidden',
  },
  photo: {
    width: 120,
    height: 120,
  },
  camera: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.background,
    backgroundColor: Colors.accent,
  },
  avatarPicture: {
    marginTop: 6,
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  name: {
    fontFamily: FontFamily.heading,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 700,
  },
  contact: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
  card: {
    gap: 6,
    padding: 14,
    borderRadius: 16,
    backgroundColor: Colors.fillQuaternary,
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  lineText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 400,
  },
  lineValue: {
    fontWeight: 500,
  },
});
