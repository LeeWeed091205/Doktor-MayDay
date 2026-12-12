import { StyleSheet, View } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';

import { PatientUserIllustration } from '@/patient/components/illustrations/patient-user';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type RecordCardProps = {
  hisCode: string;
  diagnosis: string;
  doctorLine: string;
};

/** The coral card on top of BN-64: HIS code, diagnosis and the doctor, with a purple ellipse and the patient picture behind. */
export function RecordCard({ hisCode, diagnosis, doctorLine }: RecordCardProps) {
  return (
    <View style={styles.card}>
      <View pointerEvents="none" style={styles.clip}>
        {/* Design: a 200 x 160 ellipse, purple at 90 %, whose left edge hangs 40 px out and bottom edge 80 px out. */}
        <Svg width={200} height={160} style={styles.ellipse}>
          <Ellipse cx={100} cy={80} rx={100} ry={80} fill={Colors.primary} fillOpacity={0.9} />
        </Svg>
      </View>
      <View pointerEvents="none" style={styles.picture}>
        <PatientUserIllustration size={180} />
      </View>
      <ThemedText themeColor="onPrimary" style={styles.small}>
        Mã HIS · {hisCode}
      </ThemedText>
      <ThemedText themeColor="onPrimary" style={styles.diagnosis}>
        {diagnosis}
      </ThemedText>
      <ThemedText themeColor="onPrimary" style={[styles.small, styles.doctor]}>
        {doctorLine}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 150,
    gap: 4,
    padding: 18,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: Colors.accent,
  },
  clip: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  ellipse: {
    position: 'absolute',
    left: -40,
    bottom: -80,
  },
  picture: {
    position: 'absolute',
    right: -16,
    bottom: -30,
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
    opacity: 0.95,
  },
  diagnosis: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 700,
  },
  doctor: {
    maxWidth: 190,
  },
});
