import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AUDIT_RANGE_LABELS, CLEARED_AUDIT_FILTER, useAuditFilter } from '@/admin/logic/audit-filter';
import { formatInt } from '@/admin/logic/format';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AUDIT_ACTIONS, AUDIT_ROLES, countAuditEvents, type AuditFilter, type AuditRange } from '@/admin/api/audit';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

const RANGES: AuditRange[] = ['today', '7d', '30d', 'custom'];

type OptionChipProps = {
  label: string;
  selected: boolean;
  /** `radio` for the one-of-four time range, `checkbox` for the groups that take several. */
  role: 'radio' | 'checkbox';
  onPress: () => void;
};

// The design's chip is 40 px high, not the 44 px of the shared `FilterChip` (and its weight and border differ), so this one
// is drawn here. `hitSlop` brings the touch area back to 44 px.
function OptionChip({ label, selected, role, onPress }: OptionChipProps) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={role === 'radio' ? { selected } : { checked: selected }}
      hitSlop={{ top: 2, bottom: 2 }}
      onPress={onPress}
      style={[styles.chip, selected ? styles.chipSelected : styles.chipOff]}>
      <ThemedText themeColor={selected ? 'onPrimary' : 'text'} style={[styles.chipLabel, { fontWeight: selected ? 600 : 500 }]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

/** The apply button. It is mounted with `key` = the draft filter, so a new draft counts again from the start. */
function ApplyButton({ draft, onApply }: { draft: AuditFilter; onApply: () => void }) {
  const resource = useAdminResource(() => countAuditEvents(draft));
  const { state } = resource;

  // While counting the button is in its loading state. If counting fails the label has no number: "Xem sự kiện" is the
  // agent's wording (AD-53 draws no error), and applying still works.
  return (
    <Button
      shape="pill"
      label={state.kind === 'ready' ? `Xem ${formatInt(state.data)} sự kiện` : 'Xem sự kiện'}
      loading={state.kind === 'loading'}
      onPress={onApply}
    />
  );
}

/**
 * AD-53 "Bộ lọc": a sheet over AD-50 to change the time range, the actions and the roles. The shared filter changes only
 * when "Xem n sự kiện" is pressed; closing the sheet any other way leaves it as it was.
 */
function AdminLogsFilterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { filter, setFilter } = useAuditFilter();
  const [draft, setDraft] = useState<AuditFilter>(filter);

  function apply() {
    setFilter(draft);
    router.back();
  }

  return (
    <View style={styles.mask}>
      <Pressable accessibilityRole="button" accessibilityLabel="Đóng bộ lọc" onPress={() => router.back()} style={styles.backdrop} />
      <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: 12 + Math.max(insets.bottom, 16) }]}>
        <View style={styles.handle} />
        <View style={styles.head}>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Bộ lọc
          </ThemedText>
          {/* "Xoá lọc" clears the groups of this sheet; the search text lives on AD-50 and stays. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Xoá lọc"
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 0 }}
            onPress={() => setDraft({ ...CLEARED_AUDIT_FILTER, query: draft.query })}>
            <ThemedText themeColor="primary" style={styles.clear}>
              Xoá lọc
            </ThemedText>
          </Pressable>
        </View>

        <ThemedText themeColor="inkTertiary" style={styles.section}>
          THỜI GIAN
        </ThemedText>
        <View style={styles.chips}>
          {RANGES.map((range) => (
            <OptionChip
              key={range}
              role="radio"
              label={AUDIT_RANGE_LABELS[range]}
              selected={draft.range === range}
              onPress={() => setDraft({ ...draft, range })}
            />
          ))}
        </View>

        <ThemedText themeColor="inkTertiary" style={styles.section}>
          HÀNH ĐỘNG
        </ThemedText>
        <View style={styles.chips}>
          {AUDIT_ACTIONS.map((action) => (
            <OptionChip
              key={action}
              role="checkbox"
              label={action}
              selected={draft.actions.includes(action)}
              onPress={() => setDraft({ ...draft, actions: toggle(draft.actions, action) })}
            />
          ))}
        </View>

        <ThemedText themeColor="inkTertiary" style={styles.section}>
          VAI TRÒ
        </ThemedText>
        <View style={styles.chips}>
          {AUDIT_ROLES.map((role) => (
            <OptionChip
              key={role}
              role="checkbox"
              label={role}
              selected={draft.roles.includes(role)}
              onPress={() => setDraft({ ...draft, roles: toggle(draft.roles, role) })}
            />
          ))}
        </View>

        {/* ASSUMPTION: the SPEC lists no resources, so this field only shows the value; it opens no list. Ask the designer. */}
        <View accessible accessibilityLabel={`Tài nguyên: ${draft.resource}`} style={styles.resource}>
          <ThemedText themeColor="inkSecondary" style={styles.resourceLabel}>
            Tài nguyên
          </ThemedText>
          <View style={styles.resourceBox}>
            <ThemedText numberOfLines={1} style={styles.resourceValue}>
              {draft.resource}
            </ThemedText>
            <ThemedText themeColor="inkTertiary" style={styles.caret}>
              ▾
            </ThemedText>
          </View>
        </View>

        <ApplyButton key={JSON.stringify(draft)} draft={draft} onApply={apply} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: the screen behind is dimmed (rgba(20,20,50,.55)) and the sheet sits at the bottom.
  mask: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: Colors.worklistConflictMask,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  // Design: white, radius 28 28 0 0, padding 28 24 12, gap 14.
  sheet: {
    gap: 14,
    paddingTop: 28,
    paddingHorizontal: 24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Colors.background,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginTop: -14,
    borderRadius: 2,
    backgroundColor: Colors.tagDefaultBorder,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
  clear: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  section: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: {
    borderColor: 'transparent',
    backgroundColor: Colors.primary,
  },
  chipOff: {
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  chipLabel: {
    fontSize: 14,
    lineHeight: 22,
  },
  resource: {
    gap: 6,
  },
  resourceLabel: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 500,
  },
  resourceBox: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
  },
  resourceValue: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  caret: {
    fontSize: 14,
    lineHeight: 14,
    fontWeight: 400,
  },
});

export default mockOnlyScreen(AdminLogsFilterScreen, 'Lọc nhật ký');
