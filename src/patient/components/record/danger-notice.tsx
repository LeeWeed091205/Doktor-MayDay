import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import { dialHotline } from '@/patient/logic/emergency';

type DangerNoticeProps = {
  /** Bold first part: "Bạn vừa chọn triệu chứng hô hấp." */
  title: string;
  text: string;
  /** Only the words, no buttons (BN-B4b). */
  plain?: boolean;
  onDismiss: () => void;
};

/**
 * The red box that opens under a question when a dangerous answer is chosen (BN-A3, BN-B4b): "Gọi hotline" dials, or opens the
 * emergency screen while the hospital has not given a number; "Tôi vẫn ổn" closes the box.
 */
export function DangerNotice({ title, text, plain = false, onDismiss }: DangerNoticeProps) {
  const router = useRouter();

  async function handleCall() {
    // Same fallback as `welcome.tsx`: no number yet (or no dialer) means the emergency screen.
    if (!(await dialHotline())) {
      router.push('/emergency');
    }
  }

  return (
    <View accessibilityRole="alert" style={styles.card}>
      <View style={styles.head}>
        <View style={styles.icon}>
          <AntIcon name="WarningFilled" size={16} color={Colors.error} />
        </View>
        <ThemedText style={styles.text}>
          <ThemedText style={[styles.text, styles.strong]}>{title}</ThemedText> {text}
        </ThemedText>
      </View>
      {plain ? null : (
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Gọi hotline" onPress={() => void handleCall()} style={styles.call}>
            <AntIcon name="PhoneFilled" size={14} color={Colors.onPrimary} />
            <ThemedText themeColor="onPrimary" style={styles.buttonText}>
              Gọi hotline
            </ThemedText>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Tôi vẫn ổn" onPress={onDismiss} style={styles.dismiss}>
            <ThemedText themeColor="error" style={styles.buttonText}>
              Tôi vẫn ổn
            </ThemedText>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    backgroundColor: Colors.background,
    // Design: 0 6px 14px -10px rgba(245,34,45,.18); RN has no spread radius.
    shadowColor: Colors.error,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 2,
  },
  head: {
    flexDirection: 'row',
    gap: 10,
  },
  icon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    backgroundColor: Colors.errorSoft,
  },
  text: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
  strong: {
    flex: 0,
    fontWeight: 600,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  call: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 22,
    backgroundColor: Colors.error,
  },
  dismiss: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.tagRedBorder,
    backgroundColor: Colors.background,
  },
  buttonText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
});
