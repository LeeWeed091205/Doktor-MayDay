import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { WorklistItem, WorklistStatus } from '@/doctor/api/worklist';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { initials, recordMeta, recordTimeLabel } from '@/doctor/components/worklist/format';
import { Colors, Radius } from '@/shared/constants/theme';

type StatusStyle = {
  label: string;
  tagBackground: string;
  tagBorder: string;
  tagText: string;
  avatarBackground: string;
  avatarText: string;
};

// Tag colors follow the design's Ant tags: gold for "Chờ nhận", processing for "Đang xử lý".
const STATUS: Record<WorklistStatus, StatusStyle> = {
  pending: {
    label: 'Chờ nhận',
    tagBackground: Colors.tagGoldBg,
    tagBorder: Colors.tagGoldBorder,
    tagText: Colors.tagGoldText,
    avatarBackground: Colors.warningSoft,
    avatarText: Colors.warning,
  },
  in_progress: {
    label: 'Đang xử lý',
    tagBackground: Colors.tagProcessingBg,
    tagBorder: Colors.tagProcessingBorder,
    tagText: Colors.info,
    avatarBackground: Colors.primarySoft,
    avatarText: Colors.primary,
  },
  completed: {
    label: 'Hoàn tất',
    tagBackground: Colors.successSoft,
    tagBorder: Colors.tagSuccessBorder,
    tagText: Colors.success,
    avatarBackground: Colors.successSoft,
    avatarText: Colors.success,
  },
};

export function statusLabel(status: WorklistStatus): string {
  return STATUS[status].label;
}

/** Ant-style status tag ("Chờ nhận", "Đang xử lý", "Hoàn tất"), shared by the list card and BS-11. */
export function StatusTag({ status }: { status: WorklistStatus }) {
  const style = STATUS[status];
  return (
    <View style={[styles.tag, { backgroundColor: style.tagBackground, borderColor: style.tagBorder }]}>
      <ThemedText numberOfLines={1} style={[styles.tagText, { color: style.tagText }]}>
        {style.label}
      </ThemedText>
    </View>
  );
}

/** Avatar colours of a record: amber while pending, purple tint otherwise (as in the design). */
export function avatarColors(status: WorklistStatus): { background: string; text: string } {
  return { background: STATUS[status].avatarBackground, text: STATUS[status].avatarText };
}

type RecordCardProps = {
  item: WorklistItem;
  now: Date;
  onPress?: () => void;
  /** The tags of a backend record (type and status): shown under the name instead of the meta line and the single status tag. */
  tags?: ReactNode;
  /** The end of the footer, instead of the time label (for example "Mã BN 6"). */
  footerEnd?: string;
  /** Colour of the bar at the left edge (a record of the backend: its type). */
  accent?: string;
  /** Colours of the avatar, instead of those of the status. */
  avatar?: { background: string; text: string };
};

/** One record of the worklist (BS-10): avatar, name, meta, status tag, then record ID and time. */
export function RecordCard({ item, now, onPress, tags, footerEnd, accent, avatar }: RecordCardProps) {
  const status = STATUS[item.status];
  const meta = recordMeta(item, now);
  const timeLabel = recordTimeLabel(item, now);
  const idLine = [item.recordId, item.source].filter(Boolean).join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.patientName}, ${status.label}, ${item.recordId}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        // The border takes a faint tint of the record's colour, so a card reads as acute or chronic before it is read.
        accent ? { borderColor: `${accent}33` } : null,
        pressed && styles.cardPressed,
      ]}>
      {accent ? <View pointerEvents="none" style={[styles.accent, { backgroundColor: accent }]} /> : null}
      <View style={styles.top}>
        <View style={[styles.avatar, { backgroundColor: avatar?.background ?? status.avatarBackground }]}>
          <ThemedText style={[styles.avatarText, { color: avatar?.text ?? status.avatarText }]}>
            {initials(item.patientName)}
          </ThemedText>
        </View>
        <View style={styles.identity}>
          <ThemedText numberOfLines={1} style={styles.name}>
            {item.patientName}
          </ThemedText>
          {tags ? (
            <View style={styles.tags}>{tags}</View>
          ) : meta ? (
            <ThemedText themeColor="inkSecondary" style={styles.meta}>
              {meta}
            </ThemedText>
          ) : null}
        </View>
        {tags ? null : <StatusTag status={item.status} />}
        {onPress ? (
          <View style={styles.chevron}>
            <AntIcon name="RightOutlined" size={12} color={Colors.primary} />
          </View>
        ) : null}
      </View>
      <View style={styles.footer}>
        <View style={styles.idPill}>
          <AntIcon name="FileTextOutlined" size={13} color={Colors.primary} />
          <ThemedText themeColor="primary" numberOfLines={1} style={styles.idText}>
            {idLine}
          </ThemedText>
        </View>
        <View style={styles.footerEnd}>
          {footerEnd ? <AntIcon name="UserOutlined" size={13} color={Colors.inkSecondary} /> : null}
          <ThemedText themeColor="inkSecondary" style={styles.footerText}>
            {footerEnd ?? timeLabel}
          </ThemedText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    paddingVertical: 16,
    paddingLeft: 22,
    paddingRight: 16,
    overflow: 'hidden',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 3,
  },
  cardPressed: {
    opacity: 0.85,
  },
  // A rounded bar of the record's colour, inset from the left edge.
  accent: {
    position: 'absolute',
    left: 8,
    top: 18,
    bottom: 18,
    width: 4,
    borderRadius: 2,
  },
  chevron: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  idPill: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: Colors.primarySoft,
  },
  footerEnd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  idText: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 700,
  },
  identity: {
    flex: 1,
    minWidth: 0,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  name: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 700,
  },
  meta: {
    fontSize: 13,
    lineHeight: 20,
  },
  // The tag keeps the width of its label: a long neighbour (patient name) must not squeeze it into clipping "Đang xử lý".
  tag: {
    flexShrink: 0,
    paddingHorizontal: 7,
    borderRadius: Radius.tag,
    borderWidth: 1,
  },
  tagText: {
    flexShrink: 0,
    fontSize: 12,
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSecondary,
  },
  footerText: {
    fontSize: 13,
    lineHeight: 20,
  },
  footerId: {
    flex: 1,
    minWidth: 0,
  },
});
