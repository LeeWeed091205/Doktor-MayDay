import { Pressable, StyleSheet, View } from 'react-native';

import type { PendingAccountItem } from '@/admin/api/users';
import { InitialsAvatar, type AvatarTone } from '@/admin/components/user-row';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type PendingAccountCardProps = {
  item: PendingAccountItem;
  avatarTone?: AvatarTone;
  disabled: boolean;
  onReject: () => void;
  onApprove: () => void;
};

/** A card of AD-23: avatar, name, a grey line (orange when the staff code is missing), then "Từ chối" and "Duyệt". */
export function PendingAccountCard({ item, avatarTone, disabled, onReject, onApprove }: PendingAccountCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.who}>
        <InitialsAvatar initials={item.initials} tone={avatarTone} />
        <View style={styles.text}>
          <ThemedText style={styles.name}>{item.name}</ThemedText>
          <ThemedText themeColor={item.staffCode ? 'inkTertiary' : 'warning'} style={styles.detail}>
            {item.detail}
          </ThemedText>
        </View>
      </View>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Từ chối ${item.name}`}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onReject}
          style={({ pressed }) => [styles.button, styles.reject, pressed && styles.rejectPressed, disabled && styles.disabled]}>
          <ThemedText themeColor="error" style={styles.buttonLabel}>
            Từ chối
          </ThemedText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Duyệt ${item.name}`}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onApprove}
          style={({ pressed }) => [styles.button, styles.approve, pressed && styles.approvePressed, disabled && styles.disabled]}>
          <ThemedText themeColor="onPrimary" style={styles.buttonLabel}>
            Duyệt
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: white card, 1 px border, radius 16, padding 14, gap 12.
  card: {
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  who: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  detail: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  // Design: two equal pills, min height 44, 14/600 text.
  button: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  reject: {
    borderWidth: 1,
    borderColor: Colors.errorBorderStrong,
    backgroundColor: Colors.background,
  },
  rejectPressed: {
    backgroundColor: Colors.errorSoft,
  },
  approve: {
    backgroundColor: Colors.primary,
  },
  approvePressed: {
    backgroundColor: Colors.primaryActive,
  },
  disabled: {
    opacity: 0.5,
  },
  buttonLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
});
