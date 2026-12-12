import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';

type FieldRowProps = {
  label: string;
  /** Source tag at the right of the label ("BN tự khai", "BS chỉnh sửa"). */
  tag?: ReactNode;
  children: ReactNode;
};

/** A field of the record forms: label (14/500) with an optional source tag, then the control. */
export function FieldRow({ label, tag, children }: FieldRowProps) {
  return (
    <View style={styles.field}>
      <View style={styles.head}>
        <ThemedText style={styles.label}>{label}</ThemedText>
        {tag}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 10,
    minWidth: 0,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 500,
  },
});
