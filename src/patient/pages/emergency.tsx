import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getCurrentSession } from '@/shared/auth/session';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { PatientEmergencyIllustration } from '@/patient/components/illustrations/patient-emergency';
import { PillButton } from '@/patient/components/pill-button';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import { recordEmergencyCall } from '@/patient/api/triage';
import { HOTLINE_NUMBER, dialHotline, hotlineLabel } from '@/patient/logic/emergency';

// The four tips of BN-03, worded as the design has them.
const TIPS = [
  'Nằm đầu thấp, kê cao chân',
  'Không đứng lên đột ngột',
  'Nếu có bút Adrenalin, tiêm mặt ngoài giữa đùi',
  'Gửi vị trí để tổng đài tìm bạn nhanh hơn',
];

function formatElapsed(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

/** BN-03: the call screen with the first-aid tips. Opening it starts the call (`tel:`) once the hotline number is known. */
export default function EmergencyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [seconds, setSeconds] = useState(0);
  // ASSUMPTION: sharing the location is only simulated (no location permission is asked, expo-location is not installed).
  const [locationSent, setLocationSent] = useState(false);

  /**
   * Signed in, the screen was opened from the app (the alert on "Hôm nay"), so hanging up goes back there. Signed out, it was
   * opened from the screening or BN-00, which hanging up leaves for BN-00 as before.
   */
  function hangUp() {
    if (!getCurrentSession()) {
      router.replace('/welcome');
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/today');
    }
  }

  useEffect(() => {
    void dialHotline();
    void recordEmergencyCall(HOTLINE_NUMBER || undefined);
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.root}>
      <View pointerEvents="none" style={styles.glow} />

      <View style={[styles.head, { paddingTop: insets.top + 20 }]}>
        <ThemedText themeColor="onPrimary" style={styles.status}>
          {`ĐANG GỌI · ${formatElapsed(seconds)}`}
        </ThemedText>
        <View style={styles.callRingOuter}>
          <View style={styles.callRingInner}>
            <View style={styles.callDisc}>
              <AntIcon name="PhoneFilled" size={44} color={Colors.error} />
            </View>
          </View>
        </View>
        <ThemedText themeColor="onPrimary" style={styles.hotline}>
          Hotline cấp cứu · BV Da liễu Trung ương
        </ThemedText>
        <ThemedText themeColor="onPrimary" style={styles.number}>
          {hotlineLabel()}
        </ThemedText>
        <ThemedText themeColor="onPrimary" style={styles.advice}>
          Giữ điện thoại và nói rõ triệu chứng sưng nề, khó thở.
        </ThemedText>
      </View>

      <View style={styles.card}>
        <ScrollView contentContainerStyle={styles.cardContent}>
          <View style={styles.cardHead}>
            <View style={styles.tile}>
              <AntIcon name="MedicineBoxOutlined" size={16} color={Colors.error} />
            </View>
            <ThemedText accessibilityRole="header" style={styles.cardTitle}>
              Trong lúc chờ
            </ThemedText>
            <View style={styles.picture}>
              <PatientEmergencyIllustration size={40} />
            </View>
          </View>
          {TIPS.map((tip, index) => (
            <View key={tip} style={styles.tip}>
              <View style={styles.tipNumber}>
                <ThemedText themeColor="error" style={styles.tipNumberText}>
                  {index + 1}
                </ThemedText>
              </View>
              <ThemedText style={styles.tipText}>{tip}</ThemedText>
            </View>
          ))}
        </ScrollView>
        <PillButton
          tone="danger"
          label={locationSent ? 'Đã gửi vị trí' : 'Gửi vị trí của tôi'}
          icon={<AntIcon name="EnvironmentFilled" size={16} color={Colors.onPrimary} />}
          disabled={locationSent}
          onPress={() => setLocationSent(true)}
        />
      </View>

      <View style={[styles.foot, { paddingBottom: 4 + Math.max(insets.bottom, 16) }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kết thúc cuộc gọi"
          onPress={hangUp}
          style={styles.hangUp}>
          <View style={styles.hangUpIcon}>
            <AntIcon name="PhoneFilled" size={26} color={Colors.error} />
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: Colors.dangerDeep,
  },
  glow: {
    position: 'absolute',
    left: '50%',
    top: 150,
    width: 300,
    height: 300,
    marginLeft: -150,
    borderRadius: 150,
    backgroundColor: Colors.onDangerGlow,
  },
  head: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 24,
  },
  status: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
    letterSpacing: 1.5,
    opacity: 0.85,
  },
  // Design: a 104 px white disc with rings of white at 18 % (14 px) and 8 % (30 px), 18 px above and 14 px below.
  callRingOuter: {
    width: 164,
    height: 164,
    marginTop: 8,
    marginBottom: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 82,
    backgroundColor: Colors.heroDotFaint,
  },
  callRingInner: {
    width: 132,
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 66,
    backgroundColor: Colors.worklistHeroRing,
  },
  callDisc: {
    width: 104,
    height: 104,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 52,
    backgroundColor: Colors.background,
  },
  hotline: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
    opacity: 0.9,
  },
  number: {
    fontSize: 30,
    lineHeight: 38,
    fontWeight: 700,
    letterSpacing: 1,
  },
  advice: {
    maxWidth: 300,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
    textAlign: 'center',
    opacity: 0.9,
  },
  card: {
    flex: 1,
    minHeight: 0,
    marginTop: 22,
    marginHorizontal: 16,
    gap: 12,
    padding: 18,
    borderRadius: 24,
    backgroundColor: Colors.background,
  },
  cardContent: {
    gap: 12,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tile: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: Colors.errorSoft,
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  picture: {
    marginVertical: -6,
    marginRight: -4,
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  tipNumber: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: Colors.errorSoft,
  },
  tipNumberText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: 700,
  },
  tipText: {
    flex: 1,
    paddingTop: 2,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  foot: {
    alignItems: 'center',
    paddingTop: 16,
  },
  hangUp: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 32,
    backgroundColor: Colors.background,
  },
  hangUpIcon: {
    transform: [{ rotate: '135deg' }],
  },
});
