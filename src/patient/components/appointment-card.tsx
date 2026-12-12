import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type AppointmentCardProps = {
  /** "TH 10" */
  monthLabel: string;
  day: string;
  whenLine: string;
  doctor: string;
  place: string;
};

/** The purple card on top of BN-68: a white date tile and the time, the doctor and the room. */
export function AppointmentCard({ monthLabel, day, whenLine, doctor, place }: AppointmentCardProps) {
  return (
    <View style={styles.card}>
      <View pointerEvents="none" style={styles.circle} />
      <View style={styles.date}>
        <ThemedText themeColor="error" style={styles.month}>
          {monthLabel}
        </ThemedText>
        <ThemedText style={styles.day}>{day}</ThemedText>
      </View>
      <View style={styles.text}>
        <ThemedText themeColor="onPrimary" style={styles.when}>
          {whenLine}
        </ThemedText>
        <ThemedText themeColor="onPrimary" style={styles.small}>
          {doctor}
        </ThemedText>
        <ThemedText themeColor="onPrimary" style={styles.small}>
          {place}
        </ThemedText>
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
  circle: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: Colors.accent,
    opacity: 0.9,
  },
  date: {
    width: 72,
    height: 80,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  month: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
  day: {
    fontSize: 30,
    lineHeight: 34,
    fontWeight: 700,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  when: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
    opacity: 0.9,
  },
});
