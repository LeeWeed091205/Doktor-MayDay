import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors, FontFamily } from '@/shared/constants/theme';

// This is the shared "reason is mandatory" sheet for every sensitive admin action (AD-24 note: "Mọi thao tác nhạy cảm bắt buộc
// lý do; lưu actor, thời điểm, IP, thiết bị."). The screen owns the operation (`useAdminOperation`) and passes `busy`; the
// sheet only collects the reason and, when asked, a second confirmation.

type AdminSheetFrameProps = {
  visible: boolean;
  /** Android back button. */
  onRequestClose: () => void;
  /** A picture hanging off the top edge of the sheet (AD-24: 170 px, turned -8 degrees). */
  illustration?: ReactNode;
  children: ReactNode;
};

/**
 * The bottom sheet of AD-24: a dimmed screen, a white sheet with 28 px top corners, a handle and a gap of 14 between its
 * blocks. `AdminReasonSheet` and the doctor filter sheet are drawn in it.
 */
export function AdminSheetFrame({ visible, onRequestClose, illustration, children }: AdminSheetFrameProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onRequestClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: 12 + insets.bottom }]}>
          {illustration ? <View style={styles.illustration}>{illustration}</View> : null}
          <View style={styles.handle} />
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export type AdminReasonSheetProps = {
  visible: boolean;
  title: string;
  message?: string;
  illustration?: ReactNode;
  /** Shown between the message and the reason field, e.g. a "Bắt buộc bật lại 2FA" card or an `OperationStatus`. */
  extra?: ReactNode;
  /** Default "Lý do". The label always ends with a red "*". */
  reasonLabel?: string;
  reasonPlaceholder?: string;
  confirmLabel: string;
  /** Default "Huỷ". */
  cancelLabel?: string;
  /** The confirm button is red. */
  destructive?: boolean;
  /** An operation is running: both buttons are off. */
  busy?: boolean;
  /** When set, the first press of the confirm button shows this second step; `onConfirm` is called only from step 2. */
  secondConfirm?: { title: string; message: string; confirmLabel: string };
  onConfirm: (reason: string) => void;
  onCancel: () => void;
};

/** The sheet body is mounted only while the sheet is visible, so the reason and the step start over on every opening. */
function ReasonSheetBody({
  title,
  message,
  extra,
  reasonLabel = 'Lý do',
  reasonPlaceholder,
  confirmLabel,
  cancelLabel = 'Huỷ',
  destructive = false,
  busy = false,
  secondConfirm,
  onConfirm,
  onCancel,
}: Omit<AdminReasonSheetProps, 'visible' | 'illustration'>) {
  const [reason, setReason] = useState('');
  const [focused, setFocused] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const variant = destructive ? 'destructive' : 'primary';
  const canConfirm = reason.trim() !== '';

  if (step === 2 && secondConfirm) {
    return (
      <>
        <ThemedText accessibilityRole="header" style={styles.title}>
          {secondConfirm.title}
        </ThemedText>
        <ThemedText themeColor="inkSecondary" style={styles.message}>
          {secondConfirm.message}
        </ThemedText>
        {extra}
        <Button
          label={secondConfirm.confirmLabel}
          shape="pill"
          variant={variant}
          loading={busy}
          disabled={busy}
          onPress={() => onConfirm(reason.trim())}
        />
        <Button label="Quay lại" shape="pill" variant="secondary" disabled={busy} onPress={() => setStep(1)} />
      </>
    );
  }

  return (
    <>
      <ThemedText accessibilityRole="header" style={styles.title}>
        {title}
      </ThemedText>
      {message ? (
        <ThemedText themeColor="inkSecondary" style={styles.message}>
          {message}
        </ThemedText>
      ) : null}
      {extra}
      <View style={styles.reason}>
        <ThemedText themeColor="inkSecondary" style={styles.reasonLabel}>
          {reasonLabel} <ThemedText themeColor="error" style={styles.reasonLabel}>*</ThemedText>
        </ThemedText>
        <TextInput
          accessibilityLabel={`${reasonLabel} (bắt buộc)`}
          placeholder={reasonPlaceholder}
          placeholderTextColor={Colors.inkTertiary}
          value={reason}
          onChangeText={setReason}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          editable={!busy}
          multiline
          textAlignVertical="top"
          style={[styles.reasonInput, focused && styles.reasonInputFocused]}
        />
      </View>
      <Button
        label={confirmLabel}
        shape="pill"
        variant={variant}
        loading={busy}
        disabled={busy || !canConfirm}
        onPress={() => (secondConfirm ? setStep(2) : onConfirm(reason.trim()))}
      />
      <Button label={cancelLabel} shape="pill" variant="secondary" disabled={busy} onPress={onCancel} />
    </>
  );
}

function noop() {}

/** AD-24: the sheet that asks for a reason before a sensitive action. The confirm button stays off while the reason is blank. */
export function AdminReasonSheet({ visible, illustration, ...body }: AdminReasonSheetProps) {
  return (
    // The back button is ignored while an operation runs, like the cancel button.
    <AdminSheetFrame visible={visible} onRequestClose={body.busy ? noop : body.onCancel} illustration={illustration}>
      {visible ? <ReasonSheetBody {...body} /> : null}
    </AdminSheetFrame>
  );
}

const styles = StyleSheet.create({
  // Design: the screen is covered by rgba(20,20,50,.55) and the sheet sits at the bottom.
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: Colors.worklistConflictMask,
  },
  // Design: radius 28 28 0 0, padding 28 24 12, gap 14.
  sheet: {
    gap: 14,
    paddingTop: 28,
    paddingHorizontal: 24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Colors.background,
  },
  // Design: 170 px, margin -112 0 -6, turned -8 degrees, a purple drop shadow.
  illustration: {
    alignSelf: 'center',
    marginTop: -112,
    marginBottom: -6,
    transform: [{ rotate: '-8deg' }],
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.tagDefaultBorder,
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
    textAlign: 'center',
  },
  reason: {
    gap: 6,
  },
  reasonLabel: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 500,
  },
  // Design: min height 72, radius 12, 1 px border, padding 10 14, 15/22 text.
  reasonInput: {
    minHeight: 72,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    color: Colors.text,
    fontFamily: FontFamily.body,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  reasonInputFocused: {
    borderColor: Colors.primary,
  },
});
