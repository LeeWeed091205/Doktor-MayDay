import { useSyncExternalStore } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button, type ButtonVariant } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

export type DialogButton = {
  text: string;
  /** 'cancel' is the quiet button, 'destructive' the red one, anything else the primary one. */
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
};

type DialogRequest = { title: string; message?: string; buttons: DialogButton[] };

let current: DialogRequest | undefined;
const listeners = new Set<() => void>();

function emit(next: DialogRequest | undefined) {
  current = next;
  listeners.forEach((listener) => listener());
}

/**
 * The themed stand-in for `Alert.alert(title, message, buttons)`: same arguments, but it shows the card of the app (the
 * purple primary, red for a destructive choice) instead of the system dialog, whose colours follow the phone, not the
 * theme. `<DialogHost />` must be mounted once, in the root layout.
 */
export function showAlert(title: string, message?: string, buttons?: DialogButton[]): void {
  emit({ title, message, buttons: buttons && buttons.length > 0 ? buttons : [{ text: 'Đóng', style: 'cancel' }] });
}

const VARIANT: Record<NonNullable<DialogButton['style']>, ButtonVariant> = {
  default: 'primary',
  cancel: 'secondary',
  destructive: 'destructive',
};

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getCurrent(): DialogRequest | undefined {
  return current;
}

/**
 * Renders the dialog `showAlert` asks for. `current` must come in through the hook: read straight from the module, the React
 * Compiler takes it for a constant and every later dialog shows, and runs, the first one.
 */
export function DialogHost() {
  const request = useSyncExternalStore(subscribe, getCurrent, getCurrent);

  if (!request) {
    return null;
  }

  const { title, message, buttons } = request;
  const destructive = buttons.some((button) => button.style === 'destructive');
  const cancel = buttons.find((button) => button.style === 'cancel');

  function press(button: DialogButton) {
    emit(undefined);
    button.onPress?.();
  }

  return (
    <Modal transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => cancel && press(cancel)}>
      <Pressable accessibilityLabel="Đóng" style={styles.overlay} onPress={() => cancel && press(cancel)}>
        {/* The card swallows taps so a tap on it does not reach the dimmed layer. */}
        <Pressable accessibilityViewIsModal style={styles.card}>
          <View style={[styles.tile, { backgroundColor: destructive ? Colors.errorSoft : Colors.primarySoft }]}>
            <AntIcon
              name={destructive ? 'WarningFilled' : 'InfoCircleFilled'}
              size={26}
              color={destructive ? Colors.error : Colors.primary}
            />
          </View>
          <ThemedText accessibilityRole="header" style={styles.title}>
            {title}
          </ThemedText>
          {message ? (
            <ThemedText themeColor="inkSecondary" style={styles.message}>
              {message}
            </ThemedText>
          ) : null}
          <View style={buttons.length > 2 ? styles.column : styles.row}>
            {buttons.map((button) => (
              <View key={button.text} style={buttons.length > 2 ? undefined : styles.action}>
                <Button label={button.text} variant={VARIANT[button.style ?? 'default']} shape="pill" onPress={() => press(button)} />
              </View>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: Colors.mask,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    gap: 12,
    padding: 24,
    borderRadius: 28,
    backgroundColor: Colors.background,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 12,
  },
  tile: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 700,
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: 10,
    marginTop: 8,
  },
  column: {
    alignSelf: 'stretch',
    gap: 10,
    marginTop: 8,
  },
  action: {
    flex: 1,
  },
});
