import { Pressable, StyleSheet, View } from 'react-native';

import type { RoleId, RoleItem } from '@/admin/api/users';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

// AD-27 tints each role's 40 px tile differently; the colours are the ones of the design.
const TILE_COLORS: Record<RoleId, { background: string; ink: string }> = {
  'system-admin': { background: Colors.primarySoft, ink: Colors.primary },
  'treating-doctor': { background: Colors.peachSoft, ink: Colors.peachInk },
  'department-head': { background: Colors.successSoft, ink: Colors.success },
  researcher: { background: Colors.tagCyanBg, ink: Colors.tagCyanText },
  auditor: { background: Colors.tagPurpleBg, ink: Colors.tagPurpleText },
  patient: { background: Colors.fillTertiary, ink: Colors.textSecondary },
};

type RoleRowProps = {
  role: RoleItem;
  onPress: () => void;
};

/** A row of AD-27: icon tile, role name, grey line with the head count and the scope, and a "›". */
export function RoleRow({ role, onPress }: RoleRowProps) {
  const tile = TILE_COLORS[role.id];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${role.name}, ${role.description}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={[styles.tile, { backgroundColor: tile.background }]}>
        <AntIcon name={role.icon} size={18} color={tile.ink} />
      </View>
      <View style={styles.text}>
        <ThemedText numberOfLines={1} style={styles.name}>
          {role.name}
        </ThemedText>
        <ThemedText numberOfLines={1} themeColor="inkTertiary" style={styles.description}>
          {role.description}
        </ThemedText>
      </View>
      <ThemedText themeColor="inkTertiary" style={styles.arrow}>
        ›
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Design: gap 12, min height 64, a 1 px line under each row.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  pressed: {
    backgroundColor: Colors.fillQuaternary,
  },
  // Design: 40 px tile, radius 12.
  tile: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  name: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 500,
  },
  description: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  arrow: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: 400,
  },
});
