import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedIllustration } from '@/shared/components/auth/animated-illustration';
import { HeroFigure } from '@/shared/components/auth/hero-figure';
import { CapsulesIllustration } from '@/shared/components/auth/illustrations/capsules';
import { MedicalCrossIllustration } from '@/shared/components/auth/illustrations/medical-cross';
import { PillBottleIllustration } from '@/shared/components/auth/illustrations/pill-bottle';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { FirstAidKitIllustration } from '@/patient/components/illustrations/first-aid-kit';
import { PatientIllustration } from '@/shared/components/patients/illustrations/patient';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors, FontFamily } from '@/shared/constants/theme';

/** BN-00: the welcome screen. It always opens first, with no login, and leads to the safety check. */
export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <View pointerEvents="none" style={styles.bigCircle} />
      <View pointerEvents="none" style={styles.softCircle} />
      <View pointerEvents="none" style={styles.ring} />

      <AnimatedIllustration kind="pop-float" delay={600} style={[styles.deco, { right: 34, top: 70 }]}>
        <MedicalCrossIllustration size={52} />
      </AnimatedIllustration>
      <AnimatedIllustration kind="pop-float" delay={800} style={[styles.deco, { left: 22, top: 196 }]}>
        <CapsulesIllustration size={60} />
      </AnimatedIllustration>
      <AnimatedIllustration kind="pop-float" delay={1000} style={[styles.deco, { right: 18, top: 186 }]}>
        <FirstAidKitIllustration size={54} />
      </AnimatedIllustration>
      <AnimatedIllustration kind="pop-float" delay={1200} style={[styles.deco, { left: 110, top: 268 }]}>
        <PillBottleIllustration size={48} />
      </AnimatedIllustration>

      <View style={[styles.head, { paddingTop: insets.top + 12 }]}>
        <ThemedText themeColor="onPrimary" style={styles.brand}>
          BỆNH VIỆN DA LIỄU TRUNG ƯƠNG
        </ThemedText>
        <ThemedText accessibilityRole="header" themeColor="onPrimary" style={styles.hello}>
          Mày đay &amp; Phù mạch
        </ThemedText>
      </View>

      <HeroFigure figureKey="patient" maxSize={250} placement={() => ({ right: 0, bottom: -30 })}>
        {(size) => <PatientIllustration size={size} />}
      </HeroFigure>

      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <ThemedText accessibilityRole="header" style={styles.sheetTitle}>
          Kiểm tra an toàn trước
        </ThemedText>
        <ThemedText themeColor="inkSecondary" style={styles.sheetText}>
          Trước khi bắt đầu, chúng tôi cần kiểm tra nhanh vài dấu hiệu nguy hiểm. Mất khoảng 30 giây.
        </ThemedText>
        <Button
          shape="pill"
          elevated
          label="Kiểm tra dấu hiệu nguy hiểm"
          onPress={() => router.push('/screening')}
        />
        <Button
          shape="pill"
          variant="secondary"
          label="Tôi đã có tài khoản"
          onPress={() => router.push('/login')}
        />
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Gọi hotline cấp cứu của viện"
          onPress={() => router.push('/emergency')}
          style={styles.hotline}>
          <AntIcon name="PhoneFilled" size={14} color={Colors.error} />
          <ThemedText themeColor="error" style={styles.hotlineText}>
            Gọi hotline cấp cứu của viện
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: Colors.accent,
  },
  bigCircle: {
    position: 'absolute',
    left: -120,
    top: 250,
    width: 520,
    height: 520,
    borderRadius: 260,
    backgroundColor: Colors.primary,
  },
  softCircle: {
    position: 'absolute',
    right: -70,
    top: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: Colors.heroSoftCircle,
  },
  ring: {
    position: 'absolute',
    left: -50,
    top: 120,
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 14,
    borderColor: Colors.heroRingStroke,
  },
  deco: {
    position: 'absolute',
  },
  head: {
    paddingHorizontal: 28,
    gap: 4,
  },
  brand: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 1.5,
    opacity: 0.9,
  },
  hello: {
    maxWidth: 240,
    fontFamily: FontFamily.heading,
    fontSize: 30,
    lineHeight: 38,
    fontWeight: 700,
  },
  sheet: {
    zIndex: 2,
    elevation: 8,
    gap: 14,
    paddingTop: 26,
    paddingHorizontal: 24,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    backgroundColor: Colors.background,
    shadowColor: Colors.sheetShadowInk,
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
  },
  sheetTitle: {
    fontFamily: FontFamily.heading,
    fontSize: 23,
    lineHeight: 30,
    fontWeight: 700,
  },
  sheetText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  hotline: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  hotlineText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
});
