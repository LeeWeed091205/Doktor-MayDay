import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type NoteBoxProps = {
  text: string;
  icon: AntIconName;
  /** "primary" is the blue hint (BS-30, BS-36); "neutral" is the grey one (BS-36b). */
  tone?: 'primary' | 'neutral';
};

/** Hint box under a form: icon at the left, 13/20 text. */
export function NoteBox({ text, icon, tone = 'primary' }: NoteBoxProps) {
  const primary = tone === 'primary';
  return (
    <View style={[styles.box, primary ? styles.primary : styles.neutral]}>
      <View style={styles.icon}>
        <AntIcon name={icon} size={16} color={primary ? Colors.primary : Colors.inkTertiary} />
      </View>
      <ThemedText style={styles.text}>{text}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  primary: {
    borderColor: Colors.primaryBorder,
    backgroundColor: Colors.primarySoft,
  },
  neutral: {
    borderColor: 'transparent',
    backgroundColor: Colors.fillQuaternary,
  },
  icon: {
    paddingTop: 2,
  },
  text: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
});
