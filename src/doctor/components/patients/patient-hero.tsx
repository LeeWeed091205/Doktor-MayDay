import { StyleSheet, View } from 'react-native';

import type { Patient } from '@/doctor/api/patients';
import { MedicalCrossIllustration } from '@/doctor/components/patients/illustrations/medical-cross';
import { PatientIllustration } from '@/shared/components/patients/illustrations/patient';
import { genderLabel } from '@/doctor/components/patients/format';
import { ThemedText } from '@/shared/components/themed-text';
import { ageFrom, formatDate } from '@/doctor/components/worklist/format';
import { Colors, FontFamily } from '@/shared/constants/theme';

type PatientHeroProps = {
  patient: Patient;
  now: Date;
};

/** Purple card of BS-23: name, "code · gender · age", insurance, disease tags, with the patient illustration. */
export function PatientHero({ patient, now }: PatientHeroProps) {
  // The backend only sends the year of birth to a doctor: the age is then the difference of years.
  const age = patient.birthDate ? ageFrom(patient.birthDate, now) : patient.birthYear ? now.getFullYear() - patient.birthYear : undefined;
  const line = [patient.code, genderLabel(patient.gender), age === undefined ? undefined : `${age} tuổi`]
    .filter(Boolean)
    .join(' · ');
  const insurance = formatDate(patient.insuranceUntil);

  return (
    // The shadow lives on the outer view: the inner one clips the artwork, and a clipping view loses its iOS shadow.
    <View style={styles.shadow}>
      <View style={styles.card}>
        <View pointerEvents="none" style={styles.decor}>
          <View style={styles.coralCircle} />
          <View style={styles.ring} />
          <View style={styles.faintCircle} />
          <View style={styles.coralDot} />
          <View style={styles.whiteDot} />
          <MedicalCrossIllustration size={30} style={styles.cross} />
        </View>
        <PatientIllustration size={190} style={styles.illustration} />

        <View style={styles.text}>
          <ThemedText accessibilityRole="header" themeColor="onPrimary" style={styles.name}>
            {patient.name}
          </ThemedText>
          <ThemedText themeColor="onPrimarySoft" style={styles.meta}>
            {line}
          </ThemedText>
          {insurance ? (
            <ThemedText themeColor="onPrimarySoft" style={styles.meta}>
              BHYT đến {insurance}
            </ThemedText>
          ) : null}
          {patient.diseases && patient.diseases.length > 0 ? (
            <View style={styles.chips}>
              {patient.diseases.map((disease) => (
                <View key={disease} style={styles.chip}>
                  <ThemedText themeColor="onPrimary" style={styles.chipText}>
                    {disease}
                  </ThemedText>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: 0 14px 28px -14px rgba(75,75,163,0.7).
  shadow: {
    borderRadius: 20,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.7,
    shadowRadius: 14,
    elevation: 8,
  },
  card: {
    minHeight: 148,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 18,
    paddingRight: 18,
    paddingBottom: 18,
    paddingLeft: 20,
    borderRadius: 20,
    overflow: 'hidden',
  },
  decor: {
    ...StyleSheet.absoluteFill,
  },
  coralCircle: {
    position: 'absolute',
    right: -50,
    top: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: Colors.accent,
  },
  ring: {
    position: 'absolute',
    right: 96,
    bottom: -34,
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 12,
    borderColor: Colors.worklistHeroRingFaint,
  },
  faintCircle: {
    position: 'absolute',
    left: -26,
    top: -26,
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: Colors.heroDotFaint,
  },
  coralDot: {
    position: 'absolute',
    right: 150,
    top: 16,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.heroCoralDot,
  },
  whiteDot: {
    position: 'absolute',
    right: 12,
    bottom: 14,
    width: 6,
    height: 6,
    borderRadius: 3,
    opacity: 0.7,
    backgroundColor: Colors.onPrimary,
  },
  cross: {
    position: 'absolute',
    right: 118,
    top: 10,
    opacity: 0.9,
  },
  illustration: {
    position: 'absolute',
    right: -18,
    bottom: -30,
  },
  text: {
    flex: 1,
    maxWidth: 200,
    gap: 2,
  },
  name: {
    fontFamily: FontFamily.heading,
    fontSize: 21,
    lineHeight: 28,
    fontWeight: 700,
  },
  meta: {
    fontSize: 13,
    lineHeight: 20,
  },
  chips: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  chip: {
    paddingVertical: 2,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: Colors.worklistHeroRing,
  },
  chipText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
});
