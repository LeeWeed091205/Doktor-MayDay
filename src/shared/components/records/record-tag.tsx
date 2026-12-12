import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';

export type RecordTagTone = 'default' | 'blue' | 'cyan' | 'green' | 'gold' | 'purple';

const TONES: Record<RecordTagTone, { background: string; border: string; text: string }> = {
  default: { background: Colors.fillQuaternary, border: Colors.borderSecondary, text: Colors.text },
  blue: { background: Colors.tagProcessingBg, border: Colors.tagProcessingBorder, text: Colors.info },
  cyan: { background: Colors.tagCyanBg, border: Colors.tagCyanBorder, text: Colors.tagCyanText },
  green: { background: Colors.successSoft, border: Colors.tagSuccessBorder, text: Colors.success },
  gold: { background: Colors.tagGoldBg, border: Colors.tagGoldBorder, text: Colors.tagGoldText },
  purple: { background: Colors.tagPurpleBg, border: Colors.tagPurpleBorder, text: Colors.tagPurpleText },
};

type RecordTagProps = {
  label: string;
  tone?: RecordTagTone;
};

/** Ant-style tag of the record screens ("Tự động", "Từ HIS", "BN tự khai", "BS chỉnh sửa"...). */
export function RecordTag({ label, tone = 'default' }: RecordTagProps) {
  const colors = TONES[tone];
  return (
    <View style={[styles.tag, { backgroundColor: colors.background, borderColor: colors.border }]}>
      <ThemedText style={[styles.text, { color: colors.text }]}>{label}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    borderRadius: Radius.tag,
    borderWidth: 1,
  },
  text: {
    fontSize: 12,
    lineHeight: 20,
  },
});
