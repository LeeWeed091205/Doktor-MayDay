import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Colors } from '@/shared/constants/theme';

/**
 * The white rounded sheet the body of an exam screen sits on, under the gradient header: the same sheet as the tabs of D3,
 * so the exam screens look like the rest of the record.
 */
export function ExamSheet({ children }: { children: ReactNode }) {
  return <View style={styles.sheet}>{children}</View>;
}

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
    overflow: 'hidden',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
});
