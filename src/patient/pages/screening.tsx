import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { PatientEmergencyIllustration } from '@/patient/components/illustrations/patient-emergency';
import { PatientRedAlertIllustration } from '@/patient/components/illustrations/patient-red-alert';
import { AnaphylaxisSheet } from '@/patient/components/anaphylaxis-sheet';
import { OfflineNotice } from '@/patient/components/offline-notice';
import { SignCheckRow } from '@/patient/components/sign-check-row';
import { RecordTag } from '@/shared/components/records/record-tag';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { markScreeningStarted, submitScreening } from '@/patient/api/triage';
import { SCREENING_SIGNS, hasDangerSign } from '@/patient/logic/screening';
import { useOnline } from '@/patient/logic/use-online';

/**
 * BN-01: the red-flag screening, with no login. BN-02 is the popup over it when a sign is ticked; BN-04 is the same
 * screen without network (a notice on top, the "emergency" picture, shorter help text). It reads nothing from the network.
 */
export default function ScreeningScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const online = useOnline();
  const [selected, setSelected] = useState<string[]>([]);
  const [sheetVisible, setSheetVisible] = useState(false);

  useEffect(() => {
    markScreeningStarted();
  }, []);

  function toggle(id: string, checked: boolean) {
    setSelected((current) => (checked ? [...current, id] : current.filter((item) => item !== id)));
  }

  function handleConfirm() {
    if (hasDangerSign(selected)) {
      void submitScreening(selected);
      setSheetVisible(true);
    }
  }

  return (
    <AuthBackground>
      <View style={[styles.header, { marginTop: insets.top }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng"
          onPress={() => router.back()}
          style={styles.closeButton}>
          <AntIcon name="CloseOutlined" size={22} color={Colors.text} />
        </Pressable>
        <ThemedText numberOfLines={1} themeColor="primary" style={styles.eyebrow}>
          KIỂM TRA NHANH · ~30 GIÂY
        </ThemedText>
        <View style={styles.picture}>
          {online ? <PatientRedAlertIllustration size={66} /> : <PatientEmergencyIllustration size={66} />}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {online ? null : <OfflineNotice />}
        <View style={styles.intro}>
          {online ? (
            <View style={styles.tags}>
              <RecordTag label="APP" tone="purple" />
              <View style={styles.plainTag}>
                <ThemedText style={styles.plainTagText}>Không cần đăng nhập</ThemedText>
              </View>
            </View>
          ) : null}
          <ThemedText accessibilityRole="header" style={styles.title}>
            Bạn có đang gặp phải tình trạng nào sau đây không?
          </ThemedText>
          <ThemedText themeColor="inkSecondary" style={styles.subtitle}>
            {online
              ? 'Chọn tất cả nếu có. Nếu không có dấu hiệu nào, bấm “Tôi không có dấu hiệu nào”.'
              : 'Chọn tất cả nếu có.'}
          </ThemedText>
        </View>
        <View style={styles.signs}>
          {SCREENING_SIGNS.map((sign) => (
            <SignCheckRow
              key={sign.id}
              label={sign.label}
              checked={selected.includes(sign.id)}
              onChange={(checked) => toggle(sign.id, checked)}
            />
          ))}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button
          shape="pill"
          label="Xác nhận"
          disabled={selected.length === 0}
          onPress={handleConfirm}
        />
        {/* ASSUMPTION: ticking a sign and then saying "none" contradict each other, so the second button waits until the ticks are cleared. */}
        <Button
          shape="pill"
          variant="secondary"
          label="Tôi không có dấu hiệu nào"
          disabled={selected.length > 0}
          onPress={() => {
            void submitScreening([]);
            router.push('/phone-login');
          }}
        />
      </View>

      <AnaphylaxisSheet
        visible={sheetVisible}
        onCall={() => {
          setSheetVisible(false);
          router.push('/emergency');
        }}
        onDismiss={() => setSheetVisible(false)}
      />
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 8,
    paddingRight: 16,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  // Design: 66 px picture turned 10 degrees, hanging 8 px out of the bar, with a soft purple shadow.
  picture: {
    margin: -8,
    marginLeft: 0,
    transform: [{ rotate: '10deg' }],
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  content: {
    gap: 18,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  intro: {
    gap: 6,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  plainTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.fillQuaternary,
  },
  plainTagText: {
    fontSize: 12,
    lineHeight: 20,
    fontWeight: 400,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
  },
  signs: {
    gap: 10,
  },
  footer: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
