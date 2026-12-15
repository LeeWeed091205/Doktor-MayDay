import { StyleSheet, View } from 'react-native';

import type { RecordTemplateStatus, RecordTemplateSummary } from '@/doctor/api/profile';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type TagStyle = { label: string; background: string; border: string; text: string };

/** Ant Design preset tags the design uses: green for "Đã phát hành", gold for "Nháp", default for "Ngừng dùng". */
const TAGS: Record<RecordTemplateStatus, TagStyle> = {
  published: { label: 'Đã phát hành', background: Colors.successSoft, border: Colors.tagSuccessBorder, text: Colors.success },
  draft: { label: 'Nháp', background: Colors.tagGoldBg, border: Colors.tagGoldBorder, text: Colors.tagGoldText },
  retired: { label: 'Ngừng dùng', background: Colors.fillQuaternary, border: Colors.tagDefaultBorder, text: Colors.text },
};

/**
 * Card of one record template on BS-64. The text button at the bottom is display only: the doctor cannot create or
 * edit templates from the app yet.
 */
export function TemplateRow({ template }: { template: RecordTemplateSummary }) {
  const tag = TAGS[template.status];

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.icon}>
          <AntIcon name="FileTextOutlined" size={20} color={Colors.primary} />
        </View>
        <View style={styles.text}>
          <ThemedText style={styles.name}>{template.name}</ThemedText>
          <ThemedText themeColor="inkSecondary" style={styles.meta}>
            {template.version} · {template.meta}
          </ThemedText>
        </View>
      </View>
      <View style={styles.bottom}>
        <View style={[styles.tag, { backgroundColor: tag.background, borderColor: tag.border }]}>
          <ThemedText style={[styles.tagText, { color: tag.text }]}>{tag.label}</ThemedText>
        </View>
        {template.actionLabel ? (
          <View accessible accessibilityRole="button" accessibilityLabel={template.actionLabel} style={styles.action}>
            <ThemedText themeColor="primary" style={styles.actionText}>
              {template.actionLabel}
            </ThemedText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // The design's shadow is `0 4px 16px rgba(0,0,0,.06)`: iOS shadow props and a light Android elevation approximate it.
  card: {
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    shadowColor: Colors.text,
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  meta: {
    fontSize: 13,
    lineHeight: 20,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSecondary,
  },
  tag: {
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 4,
    borderWidth: 1,
    justifyContent: 'center',
  },
  tagText: {
    fontSize: 12,
    lineHeight: 20,
  },
  action: {
    minHeight: 32,
    justifyContent: 'center',
  },
  actionText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
});
