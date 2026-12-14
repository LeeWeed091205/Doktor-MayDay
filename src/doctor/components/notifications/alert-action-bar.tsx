import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type SoftButtonProps = {
  label: string;
  /** Without a handler the button is display only (no screen behind "Phản hồi" and "Ủy quyền" yet). */
  onPress?: () => void;
};

/** The design's `softSm` button: 48 px, pill, primary-bg fill, primary text 15/600. */
function SoftButton({ label, onPress }: SoftButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.soft, pressed && onPress ? styles.softPressed : undefined]}>
      <ThemedText themeColor="primary" numberOfLines={1} style={styles.softText}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

type AlertActionBarProps = {
  onOpenRecord?: () => void;
  onAcknowledge: () => void;
  acknowledging: boolean;
};

/**
 * Bottom bar of BS-51: three soft buttons ("Phản hồi", "Mở bệnh án", "Ủy quyền") and the red "Xác nhận đã xem".
 * No fill and no divider: the page gradient shows through (a white bar clashed with it on BS-11).
 */
export function AlertActionBar({ onOpenRecord, onAcknowledge, acknowledging }: AlertActionBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
      <View style={styles.softRow}>
        <View style={styles.cell}>
          <SoftButton label="Phản hồi" />
        </View>
        <View style={styles.cell}>
          <SoftButton label="Mở bệnh án" onPress={onOpenRecord} />
        </View>
        <View style={styles.cell}>
          <SoftButton label="Ủy quyền" />
        </View>
      </View>
      <Button
        label="Xác nhận đã xem"
        variant="destructive"
        size="cta"
        shape="pill"
        loading={acknowledging}
        onPress={onAcknowledge}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    gap: 10,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
  softRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cell: {
    flex: 1,
  },
  soft: {
    height: 48,
    paddingHorizontal: 8,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  softPressed: {
    backgroundColor: Colors.primarySoftHover,
  },
  softText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
});
