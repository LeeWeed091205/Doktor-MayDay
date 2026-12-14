import { StyleSheet, View } from 'react-native';

import type { PublishStage } from '@/admin/api/templates';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type StepState = 'done' | 'current' | 'next';

type PublishStepperProps = {
  stage: PublishStage;
  draftNote: string;
  stagingNote: string;
  productionNote: string;
};

const STATE_WORD: Record<StepState, string> = { done: 'đã xong', current: 'đang chạy', next: 'chưa tới' };

/** The state of the three steps for each stage. In production all of them are done. */
function stepStates(stage: PublishStage): [StepState, StepState, StepState] {
  if (stage === 'production') {
    return ['done', 'done', 'done'];
  }
  if (stage === 'staging') {
    return ['done', 'current', 'next'];
  }
  return ['current', 'next', 'next'];
}

/**
 * The three steps of AD-33: "Bản nháp", "Staging", "Production" with a grey line under each. A done step shows "✓", the
 * others show their number, and the accessibility label says the state in words, so the state is not only a colour.
 */
export function PublishStepper({ stage, draftNote, stagingNote, productionNote }: PublishStepperProps) {
  const states = stepStates(stage);
  const steps = [
    { label: 'Bản nháp', note: draftNote },
    { label: 'Staging', note: stagingNote },
    { label: 'Production', note: productionNote },
  ];

  return (
    <View accessibilityRole="list">
      {steps.map((step, index) => {
        const state = states[index];
        const last = index === steps.length - 1;
        return (
          <View
            key={step.label}
            accessible
            accessibilityLabel={`Bước ${index + 1}, ${step.label}, ${STATE_WORD[state]}. ${step.note}`}
            style={styles.step}>
            <View style={styles.rail}>
              <View style={[styles.circle, state === 'done' && styles.circleDone, state === 'current' && styles.circleCurrent]}>
                <ThemedText themeColor={state === 'next' ? 'textSecondary' : 'onPrimary'} style={styles.circleLabel}>
                  {state === 'done' ? '✓' : String(index + 1)}
                </ThemedText>
              </View>
              {last ? null : <View style={styles.line} />}
            </View>
            <View style={[styles.text, last && styles.textLast]}>
              <ThemedText themeColor={state === 'current' ? 'primary' : 'text'} style={styles.label}>
                {step.label}
              </ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.note}>
                {step.note}
              </ThemedText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: a row with a gap of 14; the left rail is 28 wide.
  step: {
    flexDirection: 'row',
    gap: 14,
  },
  rail: {
    width: 28,
    alignItems: 'center',
  },
  // Design: 28 px disc, 13/700 text; done is green, current is purple, next is a grey fill.
  circle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.fillTertiary,
  },
  circleDone: {
    backgroundColor: Colors.chartGreen,
  },
  circleCurrent: {
    backgroundColor: Colors.primary,
  },
  circleLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: 700,
  },
  // Design: a 2 px line, at least 28 high, that fills the rest of the step.
  line: {
    flex: 1,
    width: 2,
    minHeight: 28,
    backgroundColor: Colors.borderSecondary,
  },
  text: {
    flex: 1,
    paddingBottom: 16,
  },
  textLast: {
    paddingBottom: 0,
  },
  label: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  note: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
});
