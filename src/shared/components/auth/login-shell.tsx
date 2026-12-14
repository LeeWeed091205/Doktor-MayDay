import { useEffect, useState, type ReactNode } from 'react';
import { Dimensions, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedIllustration } from '@/shared/components/auth/animated-illustration';
import { HeroFigure } from '@/shared/components/auth/hero-figure';
import { CapsulesIllustration } from '@/shared/components/auth/illustrations/capsules';
import { DoctorFemaleIllustration } from '@/shared/components/auth/illustrations/doctor-female';
import { MedicalCrossIllustration } from '@/shared/components/auth/illustrations/medical-cross';
import { MicroscopeIllustration } from '@/shared/components/auth/illustrations/microscope';
import { PillBottleIllustration } from '@/shared/components/auth/illustrations/pill-bottle';
import { RoleTabs, type Role } from '@/shared/components/auth/role-tabs';
import { PatientIllustration } from '@/shared/components/patients/illustrations/patient';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, FontFamily } from '@/shared/constants/theme';

// ASSUMPTION: the doctor sheet is about 521 dp on the Android emulator (more on an iPhone, which has a taller bottom inset), so the
// height is set above that. Both roles use it, so switching the tab leaves the sheet and the room left for the figure unchanged.
// [Unverified] on other screen sizes and font scales: a taller doctor form would make the two sheets differ again.
const SHEET_MIN_HEIGHT = 560;

// Same offset for both figures: the figure's size is worked out from it, so different values would make the two differ in size.
const FIGURE_BOTTOM = -28;

const HEAD: Record<Role, string> = {
  doctor: 'Xin chào, bác sĩ',
  // Copy drafted by the agent: the design has no greeting on BN-05. Needs designer sign-off.
  patient: 'Xin chào, bạn',
};

// A keyboard counts as "up" only when it takes real room (over a fifth of the screen). With a hardware keyboard (an emulator
// typed on from a PC) Android still sends the show event, with a tiny or zero height: hiding the figure and the art for that
// would leave the head empty although nothing covers it.
const KEYBOARD_MIN_SCREEN_FRACTION = 0.2;

function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (event) =>
      setVisible(event.endCoordinates.height > Dimensions.get('window').height * KEYBOARD_MIN_SCREEN_FRACTION),
    );
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return visible;
}

type LoginShellProps = {
  role: Role;
  onChangeRole: (role: Role) => void;
  /** The white sheet under the role tabs: titles, fields and buttons of the role. */
  children: ReactNode;
};

/**
 * The sign-in screen both roles share (BS-01 and, at the user's request, BN-05): coral head, the figure of the role, and a white
 * sheet of a fixed height under the role tabs. Switching the tab changes only the figure and the fields. The figure is hidden
 * while the keyboard is up, the sheet scrolls, and a tap on the coral part hides the keyboard.
 */
export function LoginShell({ role, onChangeRole, children }: LoginShellProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();

  return (
    // Expo docs (keyboard-handling): Android is edge-to-edge, so set `behavior` or the fields and button stay under the keyboard.
    // `enabled` follows the same "a real keyboard is up" rule: with a hardware keyboard the padding would otherwise add a strip of
    // the coral background under the sheet.
    <KeyboardAvoidingView behavior="padding" enabled={keyboardVisible} style={styles.root}>
      {/* While the keyboard is up the figure is hidden, so the big purple circle and the floating art go with it: left behind,
          they would be an empty purple blob (and the art would float over nothing). */}
      {keyboardVisible ? null : <View pointerEvents="none" style={styles.bigCircle} />}
      <View pointerEvents="none" style={styles.softCircle} />
      <View pointerEvents="none" style={styles.ring} />
      <View pointerEvents="none" style={[styles.dot, styles.dotA]} />
      <View pointerEvents="none" style={[styles.dot, styles.dotB]} />

      {keyboardVisible ? null : (
        <>
          <AnimatedIllustration kind="pop-float" delay={600} style={[styles.deco, { right: 34, top: 64 }]}>
            <MedicalCrossIllustration size={54} />
          </AnimatedIllustration>
          <AnimatedIllustration kind="pop-float" delay={800} style={[styles.deco, { left: 18, top: 200 }]}>
            <CapsulesIllustration size={62} />
          </AnimatedIllustration>
          {/* Left of the figure, not at the right edge as in BS-01: the figure now rises to meet the taller sheet and would cover it. */}
          <AnimatedIllustration kind="pop-float" delay={1000} style={[styles.deco, { left: 92, top: 150 }]}>
            <PillBottleIllustration size={52} />
          </AnimatedIllustration>
          <AnimatedIllustration kind="pop-float" delay={1200} style={[styles.deco, { left: 96, top: 270 }]}>
            <MicroscopeIllustration size={56} />
          </AnimatedIllustration>
        </>
      )}

      <Pressable accessible={false} onPress={Keyboard.dismiss} style={styles.top}>
        <View style={[styles.head, { paddingTop: insets.top + 12 }]}>
          <ThemedText themeColor="onPrimary" style={styles.brand}>
            DR MAYDAY
          </ThemedText>
          <ThemedText accessibilityRole="header" themeColor="onPrimary" style={styles.hello}>
            {HEAD[role]}
          </ThemedText>
        </View>

        <HeroFigure
          figureKey={role}
          hidden={keyboardVisible}
          maxSize={250}
          placement={(key) => ({ right: key === 'doctor' ? 6 : 0, bottom: FIGURE_BOTTOM })}>
          {(size, key) => (key === 'doctor' ? <DoctorFemaleIllustration size={size} /> : <PatientIllustration size={size} />)}
        </HeroFigure>
      </Pressable>

      <View style={styles.sheet}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.sheetContent,
            { paddingBottom: Math.max(insets.bottom, 16), minHeight: keyboardVisible ? undefined : SHEET_MIN_HEIGHT },
          ]}>
          <RoleTabs active={role} onChange={onChangeRole} />
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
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
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  ring: {
    position: 'absolute',
    left: -50,
    top: 120,
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 14,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  dot: {
    position: 'absolute',
    borderRadius: 7,
    backgroundColor: Colors.heroCoralDot,
  },
  dotA: { right: 40, top: 300, width: 14, height: 14 },
  dotB: { left: 46, top: 330, width: 10, height: 10, borderRadius: 5 },
  deco: {
    position: 'absolute',
  },
  top: {
    flex: 1,
    minHeight: 0,
  },
  head: {
    paddingHorizontal: 28,
    gap: 2,
  },
  brand: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
    letterSpacing: 1.5,
    opacity: 0.9,
  },
  hello: {
    maxWidth: 220,
    fontFamily: FontFamily.heading,
    fontSize: 30,
    lineHeight: 38,
    fontWeight: 700,
  },
  sheet: {
    zIndex: 2,
    elevation: 8,
    flexShrink: 1,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    backgroundColor: Colors.background,
    shadowColor: 'rgba(30,30,90,1)',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
  },
  sheetContent: {
    gap: 16,
    paddingTop: 26,
    paddingHorizontal: 24,
  },
});
