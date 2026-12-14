import { Pressable, StyleSheet, View } from 'react-native';

import type { RolePermissionGroup, RolePermissionItem } from '@/admin/api/users';
import { AdminEmptyState } from '@/admin/components/states';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

// A7 (task 2.1): the permissions of a role as checkboxes, one block per permission group. The backend has a flat list of
// permissions; the old AD-28 table (resource rows x four actions) no longer fits it.

/** The ids that are ticked when the screen opens. */
export function grantedIds(groups: RolePermissionGroup[]): Set<string> {
  return new Set(groups.flatMap((group) => group.items.filter((item) => item.granted).map((item) => item.id)));
}

/** How many rows differ from what is saved. */
export function countChanges(groups: RolePermissionGroup[], selected: Set<string>): number {
  return groups.reduce(
    (total, group) => total + group.items.filter((item) => item.granted !== selected.has(item.id)).length,
    0,
  );
}

/** A new set with `id` flipped. */
export function toggleId(selected: Set<string>, id: string): Set<string> {
  const next = new Set(selected);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return next;
}

type CheckRowProps = {
  item: RolePermissionItem;
  checked: boolean;
  changed: boolean;
  disabled: boolean;
  onPress: () => void;
};

function PermissionCheckRow({ item, checked, changed, disabled, onPress }: CheckRowProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={item.label}
      accessibilityHint={item.description || undefined}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, changed && styles.rowChanged, pressed && styles.rowPressed]}>
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? (
          <ThemedText themeColor="onPrimary" style={styles.tick}>
            ✓
          </ThemedText>
        ) : null}
      </View>
      <View style={styles.text}>
        <ThemedText style={styles.label}>{item.label}</ThemedText>
        {item.description ? (
          <ThemedText themeColor="inkTertiary" style={styles.description}>
            {item.description}
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
}

type PermissionChecklistProps = {
  groups: RolePermissionGroup[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  /** Shown under the title when the role has no permission to list. */
  emptyMessage?: string;
  /** An operation is running: the rows are off. */
  disabled?: boolean;
};

/** One block per group: an upper-case group title and a card of checkbox rows. A row that differs from the saved value is tinted. */
export function PermissionChecklist({ groups, selected, onToggle, emptyMessage, disabled = false }: PermissionChecklistProps) {
  const changes = countChanges(groups, selected);

  if (groups.length === 0) {
    return <AdminEmptyState title="Chưa có quyền nào để gán" message={emptyMessage} />;
  }

  return (
    <View style={styles.wrap}>
      {groups.map((group) => (
        <View key={group.key} style={styles.group}>
          <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.groupTitle}>
            {group.label.toUpperCase()}
          </ThemedText>
          <View style={styles.card}>
            {group.items.map((item, index) => (
              <View key={item.id} style={index > 0 ? styles.divider : undefined}>
                <PermissionCheckRow
                  item={item}
                  checked={selected.has(item.id)}
                  changed={item.granted !== selected.has(item.id)}
                  disabled={disabled}
                  onPress={() => onToggle(item.id)}
                />
              </View>
            ))}
          </View>
        </View>
      ))}

      {changes > 0 ? (
        <ThemedText accessibilityLiveRegion="polite" themeColor="textSecondary" style={styles.summary}>
          {`${changes} thay đổi chưa lưu`}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 16,
  },
  group: {
    gap: 8,
  },
  groupTitle: {
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  // Same card as the old matrix: radius 16, 1 px border, hidden overflow.
  card: {
    overflow: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderSecondary,
  },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  // The row with an unsaved change has the soft purple fill, as in AD-28.
  rowChanged: {
    backgroundColor: Colors.primarySoft,
  },
  rowPressed: {
    backgroundColor: Colors.fillQuaternary,
  },
  // 22 px box, radius 7, a 1.5 px grey border when off, a purple fill and a white "✓" when on.
  box: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  boxChecked: {
    borderWidth: 0,
    backgroundColor: Colors.primary,
  },
  tick: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: 700,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
  },
  description: {
    fontSize: 12,
    lineHeight: 18,
  },
  summary: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
});
