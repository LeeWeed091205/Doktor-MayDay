import { StyleSheet, View } from 'react-native';

import type { DiffChange, DiffKind } from '@/admin/api/templates';
import { MONO_FONT } from '@/admin/components/detail-field';
import { StatusTag, type StatusTagTone } from '@/admin/components/user-row';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';

export const DIFF_KIND_LABEL: Record<DiffKind, string> = { add: 'Thêm', edit: 'Sửa', remove: 'Xoá' };

const DIFF_KIND_TONE: Record<DiffKind, StatusTagTone> = { add: 'success', edit: 'gold', remove: 'error' };

type DiffRowProps = {
  change: DiffChange;
  /** "v2.1". */
  fromLabel: string;
  /** "v2.2". */
  toLabel: string;
};

/**
 * One changed field of AD-35: the kind in words, the field name in mono type, "Breaking" when it is one, and the old and the new
 * value side by side ("—" when there is none). The kind and "Breaking" are words with a tag; the red and green of the two
 * boxes only back up the labels `v2.1` and `v2.2`.
 */
export function DiffRow({ change, fromLabel, toLabel }: DiffRowProps) {
  const before = change.before ?? '—';
  const after = change.after ?? '—';

  return (
    <View
      accessible
      accessibilityLabel={`${DIFF_KIND_LABEL[change.kind]} ${change.field}${change.breaking ? ', breaking' : ''}. ${fromLabel}: ${before}. ${toLabel}: ${after}`}
      style={styles.card}>
      <View style={styles.head}>
        <StatusTag label={DIFF_KIND_LABEL[change.kind]} tone={DIFF_KIND_TONE[change.kind]} />
        <ThemedText numberOfLines={1} style={styles.field}>
          {change.field}
        </ThemedText>
        {change.breaking ? (
          <View style={styles.breaking}>
            <AntIcon name="WarningFilled" size={12} color={Colors.error} />
            <ThemedText themeColor="error" style={styles.breakingLabel}>
              Breaking
            </ThemedText>
          </View>
        ) : null}
      </View>
      <View style={styles.pair}>
        <View style={[styles.value, styles.before]}>
          <ThemedText themeColor="error" style={styles.version}>
            {fromLabel}
          </ThemedText>
          <ThemedText style={styles.text}>{before}</ThemedText>
        </View>
        <View style={[styles.value, styles.after]}>
          <ThemedText themeColor="success" style={styles.version}>
            {toLabel}
          </ThemedText>
          <ThemedText style={styles.text}>{after}</ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: white, radius 16, 1 px light border, padding 12, gap 10.
  card: {
    gap: 10,
    padding: 12,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  field: {
    flex: 1,
    fontFamily: MONO_FONT,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  // Design: the red tag "Breaking" (22 px, radius 4, red border); the icon is added so it is not colour only.
  breaking: {
    height: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.tagRedBorder,
    backgroundColor: Colors.errorSoft,
  },
  breakingLabel: {
    fontSize: 12,
    lineHeight: 20,
  },
  // Design: two equal columns with a gap of 8.
  pair: {
    flexDirection: 'row',
    gap: 8,
  },
  // Design: radius 10, padding 8 10, gap 2.
  value: {
    flex: 1,
    gap: 2,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  before: {
    backgroundColor: Colors.errorSoft,
  },
  after: {
    backgroundColor: Colors.successSoft,
  },
  version: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: 600,
  },
  text: {
    fontSize: 13,
    lineHeight: 18,
  },
});
