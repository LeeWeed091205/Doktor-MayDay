import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthBackground } from '@/shared/components/auth/auth-background';
import { PatientPermissionIllustration } from '@/shared/components/auth/illustrations/patient-permission';
import { SkeletonBackdrop } from '@/shared/components/auth/skeleton-backdrop';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { clearSession } from '@/shared/auth/session';
import { SESSION_REPLACED_COPY, toSessionEndReason } from '@/shared/auth/session-end';
import { Colors } from '@/shared/constants/theme';

export default function SessionExpiredScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // The time of the last draft, if a form saved one. No form saves drafts yet, so it is only passed from the dev screen.
  // `reason` is 'replaced' when the account signed in on another device (set by the root layout).
  const { draftSavedAt, reason } = useLocalSearchParams<{ draftSavedAt?: string; reason?: string }>();
  const replaced = toSessionEndReason(reason) === 'replaced';

  // An expired session must not stay on the device.
  useEffect(() => {
    void clearSession();
  }, []);

  return (
    <AuthBackground>
      <View style={{ paddingTop: insets.top, flex: 1 }}>
        <SkeletonBackdrop variant="worklist" />
      </View>

      <View style={styles.mask}>
        <View
          accessibilityViewIsModal
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View pointerEvents="none" style={styles.art}>
            <PatientPermissionIllustration size={180} />
          </View>
          <View style={styles.handle} />
          <ThemedText accessibilityRole="header" style={styles.title}>
            {replaced ? SESSION_REPLACED_COPY.title : 'Phiên làm việc đã hết hạn'}
          </ThemedText>
          <ThemedText themeColor="inkSecondary" style={styles.message}>
            {replaced
              ? SESSION_REPLACED_COPY.message
              : 'Dữ liệu bệnh án trên thiết bị đã được ẩn để bảo vệ thông tin bệnh nhân. Đăng nhập lại để tiếp tục công việc.'}
          </ThemedText>
          {draftSavedAt ? (
            <View style={styles.draft}>
              <View style={styles.draftIcon}>
                <AntIcon name="CheckCircleFilled" size={16} color={Colors.success} />
              </View>
              <ThemedText style={styles.draftText}>Nội dung bạn đang nhập đã được lưu nháp lúc {draftSavedAt}</ThemedText>
            </View>
          ) : null}
          <View style={styles.action}>
            <Button size="cta" shape="pill" label="Đăng nhập lại" onPress={() => router.replace('/login')} />
          </View>
        </View>
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  mask: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.mask,
    justifyContent: 'flex-end',
  },
  sheet: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: 16,
    paddingTop: 12,
    paddingHorizontal: 24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Colors.background,
  },
  art: {
    marginTop: -110,
    marginBottom: -10,
    transform: [{ rotate: '-10deg' }],
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.fill,
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  draft: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: Colors.successSoft,
  },
  draftIcon: {
    paddingTop: 2,
  },
  draftText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
  },
  action: {
    alignSelf: 'stretch',
    marginTop: 8,
  },
});
