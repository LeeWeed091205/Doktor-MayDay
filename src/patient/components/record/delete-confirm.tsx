import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, View } from 'react-native';

import { TrashIllustration } from '@/patient/components/illustrations/trash';
import { BnInput } from '@/patient/components/bn-input';
import { PillButton } from '@/patient/components/pill-button';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

// ASSUMPTION: BN-74 says the second step asks for a confirm word but does not name it; "XOÁ" matches the button's verb.
const CONFIRM_WORD = 'XOÁ';

function isConfirmWord(text: string): boolean {
  return text.trim().normalize('NFC').toLocaleUpperCase('vi') === CONFIRM_WORD;
}

type DeleteConfirmProps = {
  visible: boolean;
  /** How many photos go: "3". */
  count: number;
  /** "lần khám 1" */
  visitName: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * BN-74: deleting the photos of a visit takes two steps. Step 1 asks "Xoá?"; step 2 ("XÁC NHẬN LẦN 2") says it is permanent and
 * turns "Xoá vĩnh viễn" on only after the patient types the confirm word. "Huỷ" and "Giữ lại" close without deleting.
 */
export function DeleteConfirm({ visible, ...rest }: DeleteConfirmProps) {
  // The dialog is mounted only while open, so every opening starts at step 1 with an empty field.
  return visible ? <DeleteDialog {...rest} /> : null;
}

function DeleteDialog({ count, visitName, onConfirm, onCancel }: Omit<DeleteConfirmProps, 'visible'>) {
  const [step, setStep] = useState<1 | 2>(1);
  const [typed, setTyped] = useState('');

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onCancel}>
      {/* On Android the window already shrinks above the keyboard, so `padding` there would count the keyboard twice and squeeze the content. */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.mask}>
        <View accessibilityViewIsModal style={styles.card}>
          {step === 1 ? (
            <>
              {/* ASSUMPTION: the design only says "lần 1 hỏi 'Xoá?'"; the line under it and the button labels are not drawn. */}
              <ThemedText accessibilityRole="header" style={styles.title}>
                Xoá?
              </ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.text}>
                {count} ảnh của {visitName}.
              </ThemedText>
              <View style={styles.buttons}>
                <Button shape="pill" variant="destructive" elevated label="Xoá" onPress={() => setStep(2)} />
                <PillButton tone="ghost" label="Huỷ" onPress={onCancel} />
              </View>
            </>
          ) : (
            <>
              <View pointerEvents="none" style={styles.picture}>
                <TrashIllustration size={180} />
              </View>
              <ThemedText themeColor="error" style={styles.kicker}>
                XÁC NHẬN LẦN 2
              </ThemedText>
              <ThemedText accessibilityRole="header" style={styles.title}>
                Xoá vĩnh viễn {count} ảnh của {visitName}?
              </ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.text}>
                Bác sĩ sẽ không còn xem được các ảnh này để so sánh. Không thể hoàn tác.
              </ThemedText>
              <View style={styles.field}>
                <BnInput
                  label={`Gõ ${CONFIRM_WORD} để xác nhận`}
                  value={typed}
                  onChangeText={setTyped}
                  autoCapitalize="characters"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.buttons}>
                <Button
                  shape="pill"
                  variant="destructive"
                  elevated
                  label="Xoá vĩnh viễn"
                  disabled={!isConfirmWord(typed)}
                  onPress={onConfirm}
                />
                <PillButton tone="ghost" label="Giữ lại" onPress={onCancel} />
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  mask: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: Colors.worklistConflictMask,
  },
  card: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
    paddingTop: 28,
    paddingHorizontal: 22,
    paddingBottom: 22,
    borderRadius: 28,
    backgroundColor: Colors.background,
  },
  // Design: 180 px picture turned -10 degrees, hanging 118 px above the card, with a deep purple shadow.
  picture: {
    marginTop: -118,
    marginBottom: -10,
    transform: [{ rotate: '-10deg' }],
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
  kicker: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  title: {
    textAlign: 'center',
    fontSize: 19,
    lineHeight: 27,
    fontWeight: 600,
  },
  text: {
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
  },
  field: {
    alignSelf: 'stretch',
  },
  buttons: {
    alignSelf: 'stretch',
    gap: 8,
  },
});
