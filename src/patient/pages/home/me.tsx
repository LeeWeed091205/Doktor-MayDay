import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  getMyProfile,
  getNotificationSettings,
  saveNotificationSettings,
  type PatientProfile,
} from '@/patient/api/home';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { PatientUserIllustration } from '@/patient/components/illustrations/patient-user';
import { LogoutSheet } from '@/patient/components/logout-sheet';
import { RecordRow } from '@/patient/components/record-row';
import { SettingSwitch } from '@/shared/components/profile/setting-switch';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors, FontFamily } from '@/shared/constants/theme';
import { Routes } from '@/routes';

/**
 * BN-66 "Cá nhân": who the patient is (from the HIS, read-only), the settings and the sign-out, which opens BN-69.
 * "Sửa SĐT, email" and "Bảo mật & quyền riêng tư" are drawn as in the design but lead nowhere: the design has no screen for
 * them. "Cỡ chữ lớn" only remembers the choice (ASSUMPTION).
 */
export default function MeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [largeText, setLargeText] = useState(false);
  const [failed, setFailed] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    Promise.all([getMyProfile(), getNotificationSettings()])
      .then(([loadedProfile, settings]) => {
        setProfile(loadedProfile);
        setLargeText(settings.largeText);
      })
      .catch(() => setFailed(true));
  }, []);

  useFocusEffect(load);

  function handleLargeText(next: boolean) {
    setLargeText(next);
    saveNotificationSettings({ largeText: next }).catch(() => setLargeText(!next));
  }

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
              <View style={styles.avatarRing}>
                <View style={styles.avatar}>
                  <PatientUserIllustration size={151} style={styles.avatarPicture} />
                </View>
              </View>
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
                icon="FontSizeOutlined"
                tile={{ background: Colors.fillTertiary, ink: Colors.textSecondary }}
                title="Cỡ chữ lớn"
                trailing={<SettingSwitch accessibilityLabel="Cỡ chữ lớn" checked={largeText} onChange={handleLargeText} />}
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
