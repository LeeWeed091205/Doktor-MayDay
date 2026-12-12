import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';

type PatientTagProps = {
  label: string;
  tone: 'purple' | 'default';
};

/** Ant-style tag. ASSUMPTION [Unverified]: purple and default use the Ant v5 default colours (the design file has no values). */
export function PatientTag({ label, tone }: PatientTagProps) {
  const purple = tone === 'purple';
  return (
    <View
      style={[
        styles.tag,
        {
          backgroundColor: purple ? Colors.tagPurpleBg : Colors.fillQuaternary,
          borderColor: purple ? Colors.tagPurpleBorder : Colors.borderSecondary,
        },
      ]}>
      <ThemedText style={[styles.text, purple && { color: Colors.tagPurpleText }]}>{label}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    paddingHorizontal: 7,
    borderRadius: Radius.tag,
    borderWidth: 1,
  },
  text: {
    fontSize: 12,
    lineHeight: 20,
  },
});
