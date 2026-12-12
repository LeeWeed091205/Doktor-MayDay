import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type ScoreRingProps = {
  score: number;
  /** "Tuần 06–12/10" */
  weekLabel: string;
  /** "trung bình" in "Mức độ trung bình" */
  level: string;
  sentToDoctor: boolean;
};

/** The purple summary card of BN-62: a round score "18 / 42", the week, the level and whether the doctor has it. */
export function ScoreRing({ score, weekLabel, level, sentToDoctor }: ScoreRingProps) {
  return (
    <View style={styles.card}>
      <View pointerEvents="none" style={styles.circle} />
      <View style={styles.ring}>
        <ThemedText themeColor="onPrimary" style={styles.score}>
          {score}
        </ThemedText>
        <ThemedText themeColor="onPrimary" style={styles.total}>
          / 42
        </ThemedText>
      </View>
      <View style={styles.text}>
        <ThemedText themeColor="onPrimary" style={styles.small}>
          Tuần {weekLabel}
        </ThemedText>
        <ThemedText themeColor="onPrimary" style={styles.level}>
          Mức độ {level.toLowerCase()}
        </ThemedText>
        {sentToDoctor ? (
          <ThemedText themeColor="onPrimary" style={styles.small}>
            Đã gửi cho bác sĩ
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 18,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: Colors.primary,
  },
  // Design: a 140 px coral disc hanging out of the bottom right corner.
  circle: {
    position: 'absolute',
    right: -30,
    bottom: -50,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: Colors.accent,
    opacity: 0.85,
  },
  ring: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.heroSoftCircle,
  },
  score: {
    fontSize: 30,
    lineHeight: 34,
    fontWeight: 700,
  },
  total: {
    fontSize: 12,
    lineHeight: 18,
    opacity: 0.9,
  },
  text: {
    flex: 1,
    gap: 4,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
    opacity: 0.9,
  },
  level: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
});
