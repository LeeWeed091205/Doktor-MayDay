import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import type { PreviewQuestion } from '@/admin/api/templates';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type QuestionPreviewProps = {
  question: PreviewQuestion;
  /** 0 to 1, the width of the progress bar. */
  progress: number;
};

/**
 * The question as the patient sees it inside the black phone frame of AD-32: section label, progress bar, text and the
 * options. Read only: no option can be pressed, and there is no way to edit or reorder (that is on the web).
 * ASSUMPTION [Inference]: the design draws the option that reveals more questions as the chosen one, so it is drawn chosen.
 */
export function QuestionPreview({ question, progress }: QuestionPreviewProps) {
  return (
    <View style={styles.frame}>
      {question.section ? (
        <ThemedText themeColor="primary" style={styles.section}>
          {question.section}
        </ThemedText>
      ) : null}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.track}>
        <LinearGradient
          colors={[Colors.primary, Colors.accent]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]}
        />
      </View>

      {question.text === null ? (
        // Needs designer sign-off: the SPEC has the content of question 9 only; this sentence is the agent's wording.
        <ThemedText themeColor="inkSecondary" style={styles.empty}>
          Chưa có nội dung câu này trong dữ liệu giả
        </ThemedText>
      ) : (
        <ThemedText style={styles.text}>{question.text}</ThemedText>
      )}
      {question.help ? (
        <ThemedText themeColor="inkSecondary" style={styles.help}>
          {question.help}
        </ThemedText>
      ) : null}
      {question.hint ? (
        <View style={styles.answerBox}>
          <ThemedText themeColor="inkTertiary" style={styles.answerHint}>
            {question.hint}
          </ThemedText>
        </View>
      ) : null}

      {question.options.map((option) => {
        const chosen = option.reveals !== null;
        return (
          <View
            key={option.label}
            accessible
            accessibilityRole="text"
            accessibilityLabel={option.label}
            style={[styles.option, chosen && styles.optionChosen]}>
            <View style={[styles.radio, chosen && styles.radioChosen]} />
            <ThemedText style={[styles.optionLabel, { fontWeight: chosen ? 600 : 400 }]}>{option.label}</ThemedText>
          </View>
        );
      })}

      {question.options.map((option) =>
        option.reveals !== null ? (
          <ThemedText key={`reveals-${option.label}`} themeColor="inkSecondary" style={styles.reveals}>
            {`→ ${option.reveals}`}
          </ThemedText>
        ) : null,
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: radius 28, an 8 px border in near black, white fill, padding 14, gap 12.
  frame: {
    flex: 1,
    gap: 12,
    padding: 14,
    borderRadius: 28,
    borderWidth: 8,
    borderColor: Colors.previewFrame,
    backgroundColor: Colors.background,
    overflow: 'hidden',
  },
  section: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  // Design: 5 px high, radius 3, light track and a purple to orange fill.
  track: {
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.fillTertiary,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  text: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: 600,
  },
  empty: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
  },
  help: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  // A question without options (backend templates): the box the answer goes in, drawn like an option row.
  answerBox: {
    minHeight: 52,
    justifyContent: 'center',
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  answerHint: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
  },
  // Design: min height 52, radius 14, padding 12 14, gap 12, a 1 px light border.
  option: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  // Design: a 2 px purple border and the soft purple fill.
  optionChosen: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  radioChosen: {
    borderWidth: 7,
    borderColor: Colors.primary,
  },
  optionLabel: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
  reveals: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
});
