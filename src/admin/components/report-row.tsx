import { StyleSheet, View } from 'react-native';

import type { ComplianceReport } from '@/admin/api/export';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { StatusBadge, type StatusTone } from '@/shared/components/ui/status-badge';
import { Colors } from '@/shared/constants/theme';

const TONE: Record<ComplianceReport['status'], StatusTone> = { sent: 'success', draft: 'info', locked: 'neutral' };

/** One report card of AD-66: a PDF tile, the title, a grey line and a status badge. Not pressable: the SPEC has no report viewer. */
export function ReportRow({ item }: { item: ComplianceReport }) {
  return (
    <View accessible accessibilityLabel={`${item.title}. ${item.meta}. ${item.statusLabel}`} style={styles.card}>
      <View style={styles.tile}>
        <AntIcon name="FilePdfOutlined" size={20} color={Colors.primary} />
      </View>
      <View style={styles.text}>
        <ThemedText style={styles.title}>{item.title}</ThemedText>
        <ThemedText themeColor="inkSecondary" style={styles.meta}>
          {item.meta}
        </ThemedText>
      </View>
      <StatusBadge label={item.statusLabel} tone={TONE[item.status]} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: white card, 1 px border, radius 16, padding 14, gap 12; a 44 px tile with radius 14.
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  tile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  meta: {
    fontSize: 13,
    lineHeight: 19,
  },
});
