import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PatientPermissionIllustration } from '@/shared/components/auth/illustrations/patient-permission';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { PillButton } from '@/patient/components/pill-button';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type StateScreenProps = {
  title: string;
  message: string;
  /** Red round badge on the picture (the stop sign of BN-08). */
  badgeIcon?: AntIconName;
  /** Back arrow at the top left; leave out when there is nowhere to go back to. */
  onBack?: () => void;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  children?: ReactNode;
};

/** A full-screen state of the patient app (BN-08 "no access", BN-07 "session expired"): picture, title, text and one or two buttons. */
export function StateScreen({
  title,
  message,
  badgeIcon,
  onBack,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
  children,
}: StateScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <AuthBackground>
      <View style={[styles.header, { marginTop: insets.top }]}>
        {onBack ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={onBack} style={styles.backButton}>
            <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
          </Pressable>
        ) : null}
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.column}>
          <View style={styles.picture}>
            <View style={styles.art}>
              <PatientPermissionIllustration size={200} />
            </View>
            {badgeIcon ? (
              <View style={styles.badge}>
                <AntIcon name={badgeIcon} size={22} color={Colors.onPrimary} />
              </View>
            ) : null}
          </View>
          <ThemedText accessibilityRole="header" style={styles.title}>
            {title}
          </ThemedText>
          <ThemedText themeColor="inkSecondary" style={styles.message}>
            {message}
          </ThemedText>
          {children}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button shape="pill" label={primaryLabel} onPress={onPrimary} />
        {secondaryLabel && onSecondary ? <PillButton tone="ghost" label={secondaryLabel} onPress={onSecondary} /> : null}
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 56,
    justifyContent: 'center',
    paddingLeft: 8,
    paddingRight: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexGrow: 1,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  column: {
    alignItems: 'center',
    gap: 28,
    paddingTop: 24,
  },
  picture: {
    width: 200,
    height: 200,
  },
  art: {
    transform: [{ rotate: '-8deg' }],
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  badge: {
    position: 'absolute',
    right: 14,
    bottom: 22,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 4,
    borderColor: Colors.background,
    backgroundColor: Colors.error,
  },
  title: {
    marginTop: 12,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    textAlign: 'center',
  },
  message: {
    maxWidth: 310,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
    textAlign: 'center',
  },
  footer: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
