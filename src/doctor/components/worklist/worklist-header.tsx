import { StyleSheet, TextInput, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { greeting } from '@/doctor/components/worklist/format';
import { Colors, FontFamily } from '@/shared/constants/theme';

type WorklistHeaderProps = {
  now: Date;
  doctorName: string;
  doctorInitials: string;
  /**
   * Number on the bell. The design shows 3; there is no notification data yet, so the worklist passes a sample value.
   * Without it (the backend has no notifications yet, BE-5) the bell has no badge.
   */
  bellBadge?: number;
};

/** Greeting row of BS-10: avatar, greeting + doctor name, bell with a count. */
export function WorklistHeader({ now, doctorName, doctorInitials, bellBadge }: WorklistHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.avatar}>
        <ThemedText themeColor="onPrimary" style={styles.avatarText}>
          {doctorInitials}
        </ThemedText>
      </View>
      <View style={styles.greeting}>
        <ThemedText themeColor="inkTertiary" style={styles.greetingText}>
          {greeting(now)}
        </ThemedText>
        <ThemedText accessibilityRole="header" style={styles.name}>
          {doctorName}
        </ThemedText>
      </View>
      <View
        accessible
        accessibilityLabel={bellBadge ? `Thông báo, ${bellBadge} chưa xem` : 'Thông báo'}
        style={styles.bell}>
        <AntIcon name="BellOutlined" size={24} color={Colors.text} />
        {bellBadge ? (
          <View style={styles.badge}>
            <ThemedText themeColor="onPrimary" style={styles.badgeText}>
              {bellBadge}
            </ThemedText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

type WorklistSearchProps = {
  value: string;
  onChangeText: (value: string) => void;
};

/** Search field of BS-10. The filter icon at the end is display only (no filter sheet in the design). */
export function WorklistSearch({ value, onChangeText }: WorklistSearchProps) {
  return (
    <View style={styles.search}>
      <AntIcon name="SearchOutlined" size={16} color={Colors.inkTertiary} />
      <TextInput
        accessibilityLabel="Tìm theo tên, mã hồ sơ"
        placeholder="Tìm theo tên, mã hồ sơ"
        placeholderTextColor={Colors.inkTertiary}
        selectionColor={Colors.primary}
        value={value}
        onChangeText={onChangeText}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        style={styles.searchInput}
      />
      <AntIcon name="FilterOutlined" size={16} color={Colors.primary} />
    </View>
  );
}

/** Title row of BS-10b (empty and load-error states): "Hồ sơ của tôi" and a search icon. */
export function CompactHeader({ title }: { title: string }) {
  return (
    <View style={styles.compactRow}>
      <ThemedText accessibilityRole="header" style={styles.compactTitle}>
        {title}
      </ThemedText>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.compactIcon}>
        <AntIcon name="SearchOutlined" size={22} color={Colors.text} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
  },
  avatarText: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  greeting: {
    flex: 1,
  },
  greetingText: {
    fontSize: 14,
    lineHeight: 22,
  },
  name: {
    fontFamily: FontFamily.heading,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 700,
  },
  bell: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.error,
  },
  badgeText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: 600,
  },
  // ASSUMPTION [Unverified]: the design's Ant "large" input is drawn at 48 px with radius 12 and a light border; its
  // props (ds.s20) are not in the design file.
  search: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    padding: 0,
    fontSize: 16,
    fontFamily: FontFamily.body,
    color: Colors.text,
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  compactTitle: {
    flex: 1,
    fontFamily: FontFamily.heading,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 700,
  },
  compactIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
