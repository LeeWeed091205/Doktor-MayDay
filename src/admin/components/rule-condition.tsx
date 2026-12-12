import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type RuleConditionBlockProps = {
  exposureField: string;
  exposureValue: string;
  symptomField: string;
  symptoms: string[];
  outcomeLabel: string;
};

function ConditionLine({ tag, text, danger = false }: { tag: string; text: string; danger?: boolean }) {
  return (
    <View style={styles.line}>
      <View style={[styles.tag, danger ? styles.tagDanger : styles.tagInfo]}>
        <ThemedText themeColor={danger ? 'error' : 'primary'} style={styles.tagText}>
          {tag}
        </ThemedText>
      </View>
      <ThemedText style={styles.text}>{text}</ThemedText>
    </View>
  );
}

/** The "Điều kiện" card of AD-41: NẾU / VÀ / THÌ. The field names are the data keys, shown as the design shows them. */
export function RuleConditionBlock({ exposureField, exposureValue, symptomField, symptoms, outcomeLabel }: RuleConditionBlockProps) {
  return (
    <View style={styles.card}>
      <ThemedText accessibilityRole="header" style={styles.title}>
        Điều kiện
      </ThemedText>
      <ConditionLine tag="NẾU" text={`${exposureField} = ${exposureValue}`} />
      <ConditionLine tag="VÀ" text={`${symptomField} ∈ {${symptoms.join(', ')}}`} />
      <ConditionLine tag="THÌ" text={outcomeLabel} danger />
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: white card, 16 radius, 1 px border, padding 14, gap 10.
  card: {
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  title: {
    fontSize: 15,
    fontWeight: 600,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  // Design: min width 44, 24 high, radius 6, 11 px bold.
  tag: {
    minWidth: 44,
    height: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagInfo: {
    backgroundColor: Colors.primarySoft,
  },
  tagDanger: {
    backgroundColor: Colors.errorSoft,
  },
  tagText: {
    fontSize: 11,
    fontWeight: 700,
  },
  text: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
});
