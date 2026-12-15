import type { Href } from 'expo-router';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Routes } from '@/routes';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type ExamPartKey = 'clinical' | 'vitals' | 'lesions' | 'activity' | 'labs' | 'stimulation' | 'prescriptions';

type ExamPart = {
  key: ExamPartKey;
  label: string;
  icon: AntIconName;
  /** Tile and glyph colours of the part. */
  tone: { bg: string; fg: string };
  /** The screen of the part; absent while it has none (the row then says why). */
  href?: (recordId: string, examId: string) => Href;
  /** Shown instead of the arrow's destination when there is no screen. */
  pending?: string;
};

const PRIMARY = { bg: Colors.primarySoft, fg: Colors.primary };
const CYAN = { bg: Colors.tagCyanBg, fg: Colors.tagCyanText };
const ORANGE = { bg: Colors.tagNewBg, fg: Colors.tagNewText };
const VIOLET = { bg: Colors.tagPurpleBg, fg: Colors.iconPurple };
const GOLD = { bg: Colors.tagGoldBg, fg: Colors.tagGoldText };
const GREEN = { bg: Colors.successSoft, fg: Colors.success };

// D6a–D6g in the order of the design. Tasks 3.6 (a–c) and 3.7 (e–g) give each part its `href`; D6d waits for BE-5.
const PARTS: ExamPart[] = [
  { key: 'clinical', label: 'Khám lâm sàng', icon: 'MedicineBoxOutlined', tone: PRIMARY, href: Routes.doctor.examClinical },
  { key: 'vitals', label: 'Sinh tồn', icon: 'DashboardOutlined', tone: CYAN, href: Routes.doctor.examVitals },
  { key: 'lesions', label: 'Chi tiết tổn thương', icon: 'PictureOutlined', tone: ORANGE, href: Routes.doctor.examLesions },
  { key: 'activity', label: 'Mức độ hoạt động (PROMs)', icon: 'LineChartOutlined', tone: VIOLET, pending: 'Chờ BE-5' },
  { key: 'labs', label: 'Cận lâm sàng', icon: 'ExperimentOutlined', tone: VIOLET, href: Routes.doctor.examLabs },
  { key: 'stimulation', label: 'Test kích thích', icon: 'BulbFilled', tone: GOLD, href: Routes.doctor.examStimulation },
  { key: 'prescriptions', label: 'Đơn thuốc', icon: 'FileTextOutlined', tone: GREEN, href: Routes.doctor.examPrescriptions },
];

type ExamPartsProps = {
  recordId: string;
  examId: string;
};

/** The parts of an exam under its overview on D6: one card each with a coloured tile, opening D6a–D6g. */
export function ExamParts({ recordId, examId }: ExamPartsProps) {
  const router = useRouter();

  return (
    <View style={styles.parts}>
      <ThemedText accessibilityRole="header" style={styles.title}>
        Các phần của phiên khám
      </ThemedText>
      {PARTS.map((part) => {
        const href = part.href?.(recordId, examId);
        return (
          <Pressable
            key={part.key}
            accessibilityRole="button"
            accessibilityLabel={href ? part.label : `${part.label}, ${part.pending ?? ''}`.trim()}
            disabled={!href}
            onPress={href ? () => router.push(href) : undefined}
            style={({ pressed }) => [styles.row, !href && styles.rowPending, pressed && styles.rowPressed]}>
            <View style={[styles.tile, { backgroundColor: part.tone.bg }]}>
              <AntIcon name={part.icon} size={18} color={part.tone.fg} />
            </View>
            <ThemedText style={styles.label}>{part.label}</ThemedText>
            {href ? (
              <AntIcon name="RightOutlined" size={14} color={Colors.inkTertiary} />
            ) : (
              <ThemedText themeColor="inkTertiary" style={styles.pending}>
                {part.pending}
              </ThemedText>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  parts: {
    gap: 10,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 700,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  rowPending: {
    opacity: 0.7,
  },
  rowPressed: {
    opacity: 0.7,
  },
  tile: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  label: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  pending: {
    fontSize: 13,
    lineHeight: 20,
  },
});
