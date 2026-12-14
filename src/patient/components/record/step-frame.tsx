import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { IntakeHeader } from '@/patient/components/intake-header';
import { OfflineQueue } from '@/patient/components/record/offline-queue';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type StepFrameProps = {
  /** "A.2 DA": the step line of the header. */
  title: string;
  /** Share of the bar that is filled, 0 to 1. */
  progress: number;
  /** Shows "Đã lưu" in the header. */
  saved: boolean;
  /** Space between the questions (16 unless the design's screen differs). */
  gap?: number;
  continueLabel?: string;
  onBack: () => void;
  onContinue: () => void;
  children: ReactNode;
};

/** Frame of one step of the record (BN-A2 and the like): header, the questions in a scroll, and the "←" and "Tiếp tục" bar. */
export function StepFrame({
  title,
  progress,
  saved,
  gap = 16,
  continueLabel = 'Tiếp tục',
  onBack,
  onContinue,
  children,
}: StepFrameProps) {
  const insets = useSafeAreaInsets();

  return (
    <AuthBackground>
      <IntakeHeader step={title} progress={progress} saved={saved} />
      {/* On Android the window already shrinks above the keyboard, so `padding` there would count the keyboard twice and squeeze the content. */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { gap }]}>
          {/* BN-72: the offline bar and the sync list, right under the header; nothing while online and nothing waits. */}
          <OfflineQueue />
          {children}
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={onBack} style={styles.back}>
            <AntIcon name="ArrowLeftOutlined" size={20} color={Colors.text} />
          </Pressable>
          <View style={styles.flex}>
            <Button shape="pill" elevated label={continueLabel} onPress={onContinue} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
  back: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
  },
});
