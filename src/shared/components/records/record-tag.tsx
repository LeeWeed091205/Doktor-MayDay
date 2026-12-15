import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type RecordTagTone = 'default' | 'blue' | 'cyan' | 'green' | 'gold' | 'purple' | 'orange' | 'violet' | 'plain';

const TONES: Record<RecordTagTone, { background: string; border: string; text: string }> = {
  default: { background: Colors.fillQuaternary, border: Colors.borderSecondary, text: Colors.text },
  // The app's own two colours: coral (the sign-in head) and the primary purple.
  orange: { background: Colors.peachSoft, border: Colors.tagOrangeBorder, text: Colors.peachInk },
  violet: { background: Colors.primarySoft, border: Colors.primarySoftHover, text: Colors.primary },
  // White pill for a status: the colour is the dot in front of the label.
  plain: { background: Colors.background, border: Colors.borderSecondary, text: Colors.text },
  blue: { background: Colors.tagProcessingBg, border: Colors.tagProcessingBorder, text: Colors.info },
  cyan: { background: Colors.tagCyanBg, border: Colors.tagCyanBorder, text: Colors.tagCyanText },
  green: { background: Colors.successSoft, border: Colors.tagSuccessBorder, text: Colors.success },
  gold: { background: Colors.tagGoldBg, border: Colors.tagGoldBorder, text: Colors.tagGoldText },
  purple: { background: Colors.tagPurpleBg, border: Colors.tagPurpleBorder, text: Colors.tagPurpleText },
};

type RecordTagProps = {
  label: string;
  tone?: RecordTagTone;
  /** Colour of a small dot in front of the label (a status). */
  dot?: string;
};

/** Pill tag of the record screens ("Mày đay cấp", "Chờ xử lý", "Tự động", "Từ HIS", "BN tự khai", "BS chỉnh sửa"...). */
export function RecordTag({ label, tone = 'default', dot }: RecordTagProps) {
  const colors = TONES[tone];
  return (
    <View style={[styles.tag, { backgroundColor: colors.background, borderColor: colors.border }]}>
      {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
      <ThemedText numberOfLines={1} style={[styles.text, { color: colors.text }]}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 2,
    // Fully rounded (a pill), like the buttons of the app.
    borderRadius: 999,
    borderWidth: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  // Never narrower than its own width: on Android a label measured a little short wrapped its last word out of sight
  // ("Đang xử lý" read "Đang xử").
  text: {
    flexShrink: 0,
    fontSize: 12,
    lineHeight: 20,
    fontWeight: 500,
    textAlign: 'center',
  },
});
