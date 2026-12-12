import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthBackground } from '@/shared/components/auth/auth-background';
import { IntakeHeader } from '@/patient/components/intake-header';
import { SourceTag, type SourceTagTone } from '@/patient/components/record/question-view';
import { MicroscopeIllustration } from '@/shared/components/patients/illustrations/microscope';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type ExtraRow = { code: string; name: string; detail: string; status: string; tone: SourceTagTone };

// The four sets of questions still to come. Only UAS7 has a screen (patient-home); the other three wait for content or approval.
const EXTRA_ROWS: ExtraRow[] = [
  { code: 'UAS7', name: 'Hoạt động bệnh', detail: '7 ngày', status: 'Đã có', tone: 'green' },
  { code: 'UCT', name: 'Mức kiểm soát', detail: '4 câu', status: 'Chờ nội dung', tone: 'neutral' },
  { code: 'AAS7', name: 'Nếu có phù mạch', detail: '7 ngày', status: 'Chưa duyệt', tone: 'gold' },
  { code: 'AECT', name: 'Kiểm soát phù mạch', detail: '5 câu', status: 'Chờ nội dung', tone: 'neutral' },
];

/**
 * BN-B0 "Phân nhóm dự kiến" of Nhánh B: the expected group, the four sets of questions still to answer, and the button to the
 * section map. ASSUMPTION: the group is fixed to CSU. The design lists four groups (CSU, CIndU, CSU đồng mắc CIndU, Phù mạch đơn
 * thuần) with one warning sentence each, but the sentences are not written yet: they wait for the clinical doctor. The four
 * rows are for reading only; UCT, AAS7 and AECT have no screen.
 */
export function ResultB() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <AuthBackground>
      <IntakeHeader step="PHÂN NHÓM DỰ KIẾN" progress={1} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View pointerEvents="none" style={styles.heroClip}>
            <View style={styles.heroCircle} />
          </View>
          <View pointerEvents="none" style={styles.heroPicture}>
            <MicroscopeIllustration size={170} />
          </View>
          <View style={styles.tags}>
            <SourceTag label="APP" tone="purple" />
          </View>
          <ThemedText accessibilityRole="header" themeColor="onPrimary" style={styles.heroTitle}>
            Mày đay mạn tính tự phát (CSU)
          </ThemedText>
          <ThemedText themeColor="onPrimary" style={styles.heroText}>
            Đến cơ sở y tế để quản lý và điều trị lâu dài.
          </ThemedText>
        </View>

        <View style={styles.extras}>
          <ThemedText themeColor="inkTertiary" style={styles.caption}>
            CẦN TRẢ LỜI THÊM
          </ThemedText>
          {EXTRA_ROWS.map((row) => (
            <View key={row.code} style={styles.extra}>
              <ThemedText themeColor="primary" style={styles.extraCode}>
                {row.code}
              </ThemedText>
              <View style={styles.extraText}>
                <ThemedText style={styles.extraName}>{row.name}</ThemedText>
                <ThemedText themeColor="inkTertiary" style={styles.extraDetail}>
                  {row.detail}
                </ThemedText>
              </View>
              <SourceTag label={row.status} tone={row.tone} />
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button
          shape="pill"
          elevated
          label="Bắt đầu bộ câu hỏi mạn tính"
          onPress={() => router.push({ pathname: '/record/map', params: { branch: 'B' } })}
        />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  // Design: the picture hangs 44 px above the card, so the card starts 40 px lower than the rhythm of the screen.
  hero: {
    marginTop: 40,
    gap: 8,
    padding: 20,
    borderRadius: 24,
    backgroundColor: Colors.recordHeroDark,
  },
  heroClip: {
    ...StyleSheet.absoluteFill,
    borderRadius: 24,
    overflow: 'hidden',
  },
  heroCircle: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: Colors.primary,
  },
  heroPicture: {
    position: 'absolute',
    right: -26,
    top: -44,
    zIndex: 1,
    transform: [{ rotate: '12deg' }],
    // Design: two drop shadows (0 14px 18px and 0 4px 6px); only the first is drawn.
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
  },
  tags: {
    flexDirection: 'row',
    gap: 6,
  },
  heroTitle: {
    maxWidth: 200,
    fontSize: 21,
    lineHeight: 28,
    fontWeight: 700,
    zIndex: 2,
  },
  heroText: {
    maxWidth: 220,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
    opacity: 0.9,
    zIndex: 2,
  },
  extras: {
    gap: 10,
  },
  caption: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  extra: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
  },
  extraCode: {
    width: 52,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 700,
  },
  extraText: {
    flex: 1,
  },
  extraName: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
  },
  extraDetail: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
