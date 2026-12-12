import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

const TOTAL_STEPS = 9;

type StepperProps = {
  title: string;
  /** Step number as the design draws it (2, 3, 4, 6 or 7 of 9). */
  step: number;
};

/** Step title, "Bước n/9" and nine thin bars: finished steps are primary, the current one primary-hover, the rest grey. */
export function Stepper({ title, step }: StepperProps) {
  return (
    <View accessible accessibilityLabel={`${title}, bước ${step} trên ${TOTAL_STEPS}`} style={styles.container}>
      <View style={styles.row}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        <ThemedText themeColor="inkTertiary" style={styles.count}>
          Bước {step}/{TOTAL_STEPS}
        </ThemedText>
      </View>
      <View style={styles.bars}>
        {Array.from({ length: TOTAL_STEPS }, (_, index) => (
          // Design (BS-34, step 3): bars 1-2 primary, bar 3 primary-hover, the other six `--ant-color-fill-secondary`.
          <View
            key={index}
            style={[
              styles.bar,
              { backgroundColor: index < step - 1 ? Colors.primary : index === step - 1 ? Colors.primaryHover : Colors.fillSecondary },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  count: {
    fontSize: 13,
    lineHeight: 20,
  },
  bars: {
    flexDirection: 'row',
    gap: 4,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
});
