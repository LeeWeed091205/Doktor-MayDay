import { Pressable, StyleSheet, View } from 'react-native';

import { TEMPLATE_STATUS_LABEL, type TemplateListItem, type TemplateStatus } from '@/admin/api/templates';
import { MONO_FONT } from '@/admin/components/detail-field';
import { StatusTag, type StatusTagTone } from '@/admin/components/user-row';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';

// The Ant Design tags of AD-30 and AD-31. The label always says the status in words; the colour only backs it up.
const STATUS_TONE: Record<TemplateStatus, StatusTagTone> = {
  active: 'success',
  draft: 'gold',
  staging: 'processing',
  retired: 'default',
  replaced: 'default',
};

/** The status of a template version in words: "Đang dùng", "Bản nháp", "Staging", "Ngừng dùng" or "Đã thay thế". */
export function TemplateStatusBadge({ status }: { status: TemplateStatus }) {
  return <StatusTag label={TEMPLATE_STATUS_LABEL[status]} tone={STATUS_TONE[status]} />;
}

type AdminTemplateRowProps = {
  /** A row of the mock list, or a backend template mapped to these four fields (task 6.9). */
  item: Pick<TemplateListItem, 'name' | 'version' | 'status' | 'meta'>;
  onPress: () => void;
};

/**
 * A card of AD-30: name, version in mono type, status tag, and a grey line under them. The design draws no "›" on it.
 * There is no delete or edit action: a template with records is only retired or locked (SPEC AD-30).
 */
export function AdminTemplateRow({ item, onPress }: AdminTemplateRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.version}, ${TEMPLATE_STATUS_LABEL[item.status]}, ${item.meta}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.top}>
        <ThemedText numberOfLines={1} style={styles.name}>
          {item.name}
        </ThemedText>
        <ThemedText themeColor="primary" style={styles.version}>
          {item.version}
        </ThemedText>
        <TemplateStatusBadge status={item.status} />
      </View>
      <ThemedText themeColor="inkTertiary" style={styles.meta}>
        {item.meta}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Design: white, radius 16, 1 px light border, padding 12 14, gap 6, a faint shadow (0 4 16 black at 4 %).
  card: {
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    shadowColor: Colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 16,
  },
  pressed: {
    backgroundColor: Colors.fillQuaternary,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  version: {
    fontFamily: MONO_FONT,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: 600,
  },
  meta: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
});
