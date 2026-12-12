import { StyleSheet, View } from 'react-native';

import type { LabOrderStatus } from '@/doctor/api/attachments';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type TagStyle = { background: string; border: string; text: string };

/** Ant Design preset tags the design uses: green for "Có kết quả", gold for "Đang chờ". */
const TAGS: Record<LabOrderStatus, TagStyle & { label: string }> = {
  resulted: { label: 'Có kết quả', background: Colors.successSoft, border: Colors.tagSuccessBorder, text: Colors.success },
  pending: { label: 'Đang chờ', background: Colors.tagGoldBg, border: Colors.tagGoldBorder, text: Colors.tagGoldText },
};

type LabStatusTagProps = {
  status: LabOrderStatus;
  /** Replaces the default text, e.g. "2 đang chờ" at the top of BS-38. */
  label?: string;
};

/** Status tag of a lab order (22 px tall, as the Ant Design Tag). */
export function LabStatusTag({ status, label }: LabStatusTagProps) {
  const tag = TAGS[status];
  return (
    <View style={[styles.tag, { backgroundColor: tag.background, borderColor: tag.border }]}>
      <ThemedText style={[styles.text, { color: tag.text }]}>{label ?? tag.label}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 4,
    borderWidth: 1,
    justifyContent: 'center',
  },
  text: {
    fontSize: 12,
    lineHeight: 20,
  },
});
