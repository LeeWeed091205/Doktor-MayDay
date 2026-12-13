import type { Href } from 'expo-router';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { MenuRow } from '@/doctor/components/profile/menu-row';
import { Routes } from '@/routes';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';

export type ExamPartKey = 'clinical' | 'vitals' | 'lesions' | 'activity' | 'labs' | 'stimulation' | 'prescriptions';

type ExamPart = {
  key: ExamPartKey;
  label: string;
  icon: AntIconName;
  /** The screen of the part; absent while it has none (the row then says why). */
  href?: (recordId: string, examId: string) => Href;
  /** Shown instead of the arrow's destination when there is no screen. */
  pending?: string;
};

// D6a–D6g in the order of the design. Tasks 3.6 (a–c) and 3.7 (e–g) give each part its `href`; D6d waits for BE-5.
const PARTS: ExamPart[] = [
  { key: 'clinical', label: 'Khám lâm sàng', icon: 'MedicineBoxOutlined', href: Routes.doctor.examClinical },
  { key: 'vitals', label: 'Sinh tồn', icon: 'DashboardOutlined', href: Routes.doctor.examVitals },
  { key: 'lesions', label: 'Chi tiết tổn thương', icon: 'PictureOutlined', href: Routes.doctor.examLesions },
  { key: 'activity', label: 'Mức độ hoạt động (PROMs)', icon: 'LineChartOutlined', pending: 'Chờ BE-5' },
  { key: 'labs', label: 'Cận lâm sàng', icon: 'ExperimentOutlined', href: Routes.doctor.examLabs },
  { key: 'stimulation', label: 'Test kích thích', icon: 'BulbFilled', href: Routes.doctor.examStimulation },
  { key: 'prescriptions', label: 'Đơn thuốc', icon: 'FileTextOutlined', href: Routes.doctor.examPrescriptions },
];

type ExamPartsProps = {
  recordId: string;
  examId: string;
};

/** The parts of an exam under its overview on D6: one row each, opening D6a–D6g. */
export function ExamParts({ recordId, examId }: ExamPartsProps) {
  const router = useRouter();

  return (
    <View style={styles.parts}>
      <ThemedText accessibilityRole="header" style={styles.title}>
        Các phần của phiên khám
      </ThemedText>
      <View>
        {PARTS.map((part) => {
          const href = part.href?.(recordId, examId);
          return (
            <MenuRow
              key={part.key}
              icon={part.icon}
              label={part.label}
              hint={href ? undefined : part.pending}
              onPress={href ? () => router.push(href) : undefined}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  parts: {
    gap: 4,
  },
  title: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
});
