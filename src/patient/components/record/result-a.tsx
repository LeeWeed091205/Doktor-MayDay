import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { IntakeHeader } from '@/patient/components/intake-header';
import { PillButton } from '@/patient/components/pill-button';
import { SourceTag } from '@/patient/components/record/question-view';
import { PatientIllustration } from '@/shared/components/patients/illustrations/patient';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

const WARNINGS = [
  'Triệu chứng nặng lên hoặc lan rộng nhanh',
  'Xuất hiện khó thở, sưng môi – lưỡi, chóng mặt',
  'Kéo dài quá 6 tuần',
];

// The three levels of the design; the screening puts this patient on "Theo dõi tại nhà". The colour never stands alone.
const LEVELS = [
  { id: 'now', label: 'Đến viện ngay', color: Colors.error },
  { id: 'home', label: 'Theo dõi tại nhà', color: Colors.success },
  { id: 'long', label: 'Quản lý lâu dài', color: Colors.recordHeroDark },
] as const;
const CURRENT_LEVEL = 'home';

/**
 * BN-A0 "Kết quả sàng lọc" of Nhánh A: the common acute urticaria, when to go to the clinic and the three levels. "Khai báo chi
 * tiết bệnh án" opens the section map, "Để sau" goes back to the home tab. ASSUMPTION: the text and the level are fixed, as in
 * the design; the screening has no outcome other than this one for Nhánh A yet.
 */
export function ResultA() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <AuthBackground>
      <IntakeHeader step="KẾT QUẢ SÀNG LỌC" progress={1} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View pointerEvents="none" style={styles.heroClip}>
            <View style={styles.heroCircle} />
          </View>
          <View pointerEvents="none" style={styles.heroPicture}>
            <PatientIllustration size={175} />
          </View>
          <View style={styles.tags}>
            <SourceTag label="MỚI" />
          </View>
          <ThemedText accessibilityRole="header" themeColor="onPrimary" style={styles.heroTitle}>
            Mày đay cấp thông thường
          </ThemedText>
          <ThemedText themeColor="onPrimary" style={styles.heroText}>
            Bạn có thể theo dõi tại nhà và dùng thuốc theo hướng dẫn nếu đã có đơn trước đó.
          </ThemedText>
        </View>

        <View style={styles.warnings}>
          <ThemedText themeColor="inkTertiary" style={styles.caption}>
            HÃY ĐẾN CƠ SỞ Y TẾ NẾU
          </ThemedText>
          {WARNINGS.map((warning) => (
            <View key={warning} style={styles.warning}>
              <AntIcon name="WarningFilled" size={16} color={Colors.error} />
              <ThemedText style={styles.warningText}>{warning}</ThemedText>
            </View>
          ))}
        </View>

        <View style={styles.levels}>
          {LEVELS.map((level) => {
            const current = level.id === CURRENT_LEVEL;
            return (
              <View
                key={level.id}
                accessibilityLabel={current ? `${level.label}, mức của bạn` : level.label}
                style={[styles.level, current && { borderWidth: 2, borderColor: level.color }]}>
                <View style={[styles.levelDot, { backgroundColor: level.color }]} />
                <ThemedText style={[styles.levelText, current && styles.levelTextCurrent]}>{level.label}</ThemedText>
              </View>
            );
          })}
        </View>

        <View style={styles.note}>
          <View style={styles.noteTile}>
            <AntIcon name="ExclamationCircleFilled" size={16} color={Colors.warning} />
          </View>
          {/* ASSUMPTION: the doctor has not approved the advice wording yet, so this line stays until a clinician signs it off. */}
          <ThemedText style={styles.noteText}>Nội dung tư vấn cụ thể đang chờ bác sĩ duyệt câu chữ.</ThemedText>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button
          shape="pill"
          elevated
          label="Khai báo chi tiết bệnh án"
          onPress={() => router.push({ pathname: '/record/map', params: { branch: 'A' } })}
        />
        <PillButton tone="ghost" label="Để sau" onPress={() => router.replace('/today')} />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  hero: {
    minHeight: 190,
    gap: 8,
    padding: 20,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: Colors.recordResultTeal,
  },
  heroClip: {
    ...StyleSheet.absoluteFill,
    borderRadius: 24,
    overflow: 'hidden',
  },
  heroCircle: {
    position: 'absolute',
    right: -50,
    bottom: -70,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: Colors.accent,
    opacity: 0.9,
  },
  heroPicture: {
    position: 'absolute',
    right: -20,
    bottom: -24,
    zIndex: 1,
  },
  tags: {
    flexDirection: 'row',
    gap: 6,
  },
  heroTitle: {
    maxWidth: 190,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 700,
    zIndex: 2,
  },
  heroText: {
    maxWidth: 180,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
    opacity: 0.95,
    zIndex: 2,
  },
  warnings: {
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  caption: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  warning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  warningText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  levels: {
    flexDirection: 'row',
    gap: 8,
  },
  level: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
  },
  levelDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  levelText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
    textAlign: 'center',
  },
  levelTextCurrent: {
    fontWeight: 600,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.background,
    // Design: 0 6px 14px -10px rgba(250,140,22,.18); RN has no spread radius.
    shadowColor: Colors.warning,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 1,
  },
  noteTile: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.warningSoft,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  footer: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
