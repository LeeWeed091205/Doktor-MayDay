import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  PERMISSION_ACTIONS,
  PERMISSION_ACTION_LABEL,
  type PermissionAction,
  type PermissionChange,
  type PermissionGroup,
  type PermissionGroupKey,
  type PermissionRow,
} from '@/admin/api/users';
import { SegmentedTabs } from '@/admin/components/segmented-tabs';
import { AdminEmptyState } from '@/admin/components/states';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

function isSameCell(change: PermissionChange, groupKey: PermissionGroupKey, rowId: string, action: PermissionAction) {
  return change.groupKey === groupKey && change.rowId === rowId && change.action === action;
}

/**
 * The text under the table of AD-28: "1 thay đổi chưa lưu · Kết quả xét nghiệm: bật Sửa". It names the first change; with more
 * than one the agent adds " (+n)" for the rest (the design shows one change only, Needs designer sign-off). No change gives ''.
 */
export function describeChanges(changes: PermissionChange[]): string {
  if (changes.length === 0) {
    return '';
  }
  const first = changes[0];
  const rest = changes.length > 1 ? ` (+${changes.length - 1})` : '';
  return `${changes.length} thay đổi chưa lưu · ${first.rowLabel}: ${first.enabled ? 'bật' : 'tắt'} ${PERMISSION_ACTION_LABEL[first.action]}${rest}`;
}

/**
 * The change list after the admin flips one cell: the cell's old entry goes away, and the new one is added only when it
 * differs from the saved value (flipping a cell back removes the change).
 */
export function toggleChange(groups: PermissionGroup[], changes: PermissionChange[], next: PermissionChange): PermissionChange[] {
  const saved = groups.find((group) => group.key === next.groupKey)?.rows.find((row) => row.id === next.rowId)?.allowed[next.action];
  const others = changes.filter((change) => !isSameCell(change, next.groupKey, next.rowId, next.action));
  return saved === next.enabled ? others : [...others, next];
}

type PermissionMatrixProps = {
  groups: PermissionGroup[];
  changes: PermissionChange[];
  /** Called with the value the cell would get; the screen merges it with `toggleChange`. */
  onToggle: (change: PermissionChange) => void;
  /** Shown under the title of the empty group state. */
  emptyMessage?: string;
  /** An operation is running: the cells are off. */
  disabled?: boolean;
};

function CheckCell({
  row,
  action,
  checked,
  disabled,
  onPress,
}: {
  row: PermissionRow;
  action: PermissionAction;
  checked: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${row.label}: ${PERMISSION_ACTION_LABEL[action]}`}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={styles.cell}>
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? (
          <ThemedText themeColor="onPrimary" style={styles.tick}>
            ✓
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
}

/**
 * The table of AD-28 and of step 2 of AD-22: tabs for the groups ("Bệnh án", "Template", "Nhật ký"), a row per resource and a
 * tickable cell per action. A cell shows the saved value flipped by `changes`; a row with a change has a tinted fill. The cell
 * is 44 px for touch and draws the 22 px box of the design.
 */
export function PermissionMatrix({ groups, changes, onToggle, emptyMessage, disabled = false }: PermissionMatrixProps) {
  const [activeKey, setActiveKey] = useState<PermissionGroupKey>(groups[0]?.key ?? 'records');
  const group = groups.find((item) => item.key === activeKey) ?? groups[0];
  const summary = describeChanges(changes);

  return (
    <View style={styles.wrap}>
      <SegmentedTabs options={groups.map((item) => ({ value: item.key, label: item.label }))} value={activeKey} onChange={setActiveKey} />

      {group && group.rows.length > 0 ? (
        <View style={styles.table}>
          <View style={styles.headRow}>
            <View style={styles.nameCell}>
              <ThemedText themeColor="textSecondary" style={styles.headLabel}>
                Tài nguyên
              </ThemedText>
            </View>
            {PERMISSION_ACTIONS.map((action) => (
              <View key={action} style={styles.actionCell}>
                <ThemedText themeColor="textSecondary" style={styles.headLabel}>
                  {PERMISSION_ACTION_LABEL[action]}
                </ThemedText>
              </View>
            ))}
          </View>

          {group.rows.map((row) => {
            const rowChanged = changes.some((change) => change.groupKey === group.key && change.rowId === row.id);
            return (
              <View key={row.id} style={[styles.row, rowChanged && styles.rowChanged]}>
                <View style={styles.nameCell}>
                  <ThemedText style={styles.rowLabel}>{row.label}</ThemedText>
                </View>
                {PERMISSION_ACTIONS.map((action) => {
                  const change = changes.find((item) => isSameCell(item, group.key, row.id, action));
                  const checked = change ? change.enabled : row.allowed[action];
                  return (
                    <View key={action} style={styles.actionCell}>
                      <CheckCell
                        row={row}
                        action={action}
                        checked={checked}
                        disabled={disabled}
                        onPress={() =>
                          onToggle({ groupKey: group.key, rowId: row.id, rowLabel: row.label, action, enabled: !checked })
                        }
                      />
                    </View>
                  );
                })}
              </View>
            );
          })}
        </View>
      ) : (
        // Needs designer sign-off: AD-28 draws only the table of "Bệnh án"; the title is the agent's wording.
        <AdminEmptyState title="Chưa có dữ liệu mẫu cho nhóm này" message={emptyMessage} />
      )}

      {summary !== '' ? (
        <ThemedText accessibilityLiveRegion="polite" themeColor="textSecondary" style={styles.summary}>
          {summary}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: gap 14 between the tabs, the table and the text under it.
  wrap: {
    gap: 14,
  },
  // Design: radius 16, 1 px border, hidden overflow.
  table: {
    overflow: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
  },
  // Design: grid 1.6fr + 4 x 1fr, grey fill, 12/600 text.
  headRow: {
    flexDirection: 'row',
    backgroundColor: Colors.fillQuaternary,
  },
  headLabel: {
    paddingVertical: 10,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSecondary,
  },
  // Design: the row with an unsaved change has the soft purple fill (`primary-bg`).
  rowChanged: {
    backgroundColor: Colors.primarySoft,
  },
  nameCell: {
    flex: 1.6,
    minWidth: 0,
    paddingHorizontal: 12,
  },
  actionCell: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  rowLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: 400,
  },
  cell: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Design: 22 px box, radius 7, a 1.5 px grey border when off, a purple fill and a white "✓" when on.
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
  summary: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
});
