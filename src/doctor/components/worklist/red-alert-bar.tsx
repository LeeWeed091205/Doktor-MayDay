import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

/**
 * "1 cảnh báo đỏ chưa xem" bar inside the BS-10 summary card. The "Xem" pill opens the urgent alert (BS-51); the count
 * stays the design's sample value (it does not follow "Xác nhận đã xem": user decision 2026-12-08).
 */
export function RedAlertBar() {
  const router = useRouter();

  return (
    <View style={styles.bar}>
      <View accessible accessibilityLabel="1 cảnh báo đỏ chưa xem" style={styles.label}>
        <View style={styles.tile}>
          <AntIcon name="WarningFilled" size={16} color={Colors.error} />
        </View>
        <ThemedText style={styles.text}>1 cảnh báo đỏ chưa xem</ThemedText>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Xem cảnh báo đỏ"
        // The urgent alert of the design's sample data; there is no list of red alerts to choose from.
        onPress={() => router.push({ pathname: '/notification/[id]', params: { id: 'nt-001' } })}
        style={styles.pill}>
        <ThemedText themeColor="onPrimary" style={styles.pillText}>
          Xem
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 10,
    borderRadius: 14,
    backgroundColor: Colors.background,
    // Design: 0 6px 14px -6px rgba(20,20,60,.4).
    shadowColor: Colors.worklistShadowInk,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  label: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tile: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.errorSoft,
  },
  text: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  pill: {
    height: 30,
    paddingHorizontal: 12,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
  },
  pillText: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
});
