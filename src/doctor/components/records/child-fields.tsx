import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Colors } from '@/shared/constants/theme';

/** Fields that belong to the field above: indented with a blue left border, shown only while the parent is on. */
export function ChildFields({ children }: { children: ReactNode }) {
  return <View style={styles.container}>{children}</View>;
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
    marginLeft: 6,
    paddingLeft: 16,
    borderLeftWidth: 2,
    borderLeftColor: Colors.primaryBorder,
  },
});
