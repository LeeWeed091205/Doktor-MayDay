import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';

import { AuthBackground } from '@/shared/components/auth/auth-background';
import { Colors } from '@/shared/constants/theme';

type RecordScreenProps = {
  header: ReactNode;
  patientBar?: ReactNode;
  /** Banner under the patient strip (the urgent alert of BS-31). */
  alert?: ReactNode;
  chips?: ReactNode;
  stepper?: ReactNode;
  /** "page" lets the page gradient show behind the content; "layout" is the light grey form area of the step screens. */
  contentTone?: 'page' | 'layout';
  /** Button bar pinned to the bottom; it has no fill, so the page gradient shows through. */
  footer?: ReactNode;
  /** Space between the content blocks, when the design differs from the shared 16 (BS-30 20, BS-37 10, BS-43 18). */
  gap?: number;
  children: ReactNode;
};

/** Frame shared by BS-30..BS-43: header, patient strip, optional banner, chips and stepper, scrolling content, bottom bar. */
export function RecordScreen({
  header,
  patientBar,
  alert,
  chips,
  stepper,
  contentTone = 'page',
  footer,
  gap,
  children,
}: RecordScreenProps) {
  return (
    <AuthBackground>
      {header}
      {patientBar}
      {alert}
      {chips}
      {stepper}
      {/* Expo docs (keyboard-handling): on Android the app is edge-to-edge, so the window does not resize for the keyboard; set `behavior` on both platforms. */}
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <View style={[styles.flex, contentTone === 'layout' && styles.layout]}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.content,
              contentTone === 'layout' && styles.contentLayout,
              gap === undefined ? undefined : { gap },
            ]}>
            {children}
          </ScrollView>
        </View>
        {footer}
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  layout: {
    marginTop: 10,
    backgroundColor: Colors.layoutBackground,
  },
  content: {
    gap: 16,
    paddingTop: 16,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  // The grey form area of BS-32 is padded 16/16/8 and spaces its cards by 14.
  contentLayout: {
    gap: 14,
    paddingHorizontal: 16,
  },
});
