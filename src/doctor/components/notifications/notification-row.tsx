import { Pressable, StyleSheet, View } from 'react-native';

import type { NotificationItem, NotificationLevel } from '@/doctor/api/notifications';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ANT_ICON_PATHS, type AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { NotificationStatusTag, statusLabel } from '@/doctor/components/notifications/status-tag';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type LevelStyle = {
  label: string;
  /** Colour of the icon glyph and of the level word. */
  ink: string;
  /** Fill of the round icon tile. */
  tile: string;
  /** Colour of the deadline at the right ("Còn 8 phút"). */
  deadline: string;
  /** Fill of the whole row: only the urgent row is tinted. */
  row: string;
};

const LEVELS: Record<NotificationLevel, LevelStyle> = {
  urgent: { label: 'Khẩn', ink: Colors.error, tile: Colors.errorSoft, deadline: Colors.error, row: Colors.errorSoft },
  review: {
    label: 'Cần xem',
    ink: Colors.tagGoldText,
    tile: Colors.warningSoft,
    deadline: Colors.deadlineAmber,
    row: Colors.background,
  },
  info: {
    label: 'Thông tin',
    ink: Colors.primary,
    tile: Colors.primarySoft,
    deadline: Colors.deadlineAmber,
    row: Colors.background,
  },
};

function isAntIconName(name: string): name is AntIconName {
  return name in ANT_ICON_PATHS;
}

type NotificationRowProps = {
  item: NotificationItem;
  /** Only the urgent row opens BS-51; the other rows are display only because the design has no detail screen for them. */
  onPress?: () => void;
};

/** One row of the BS-50 inbox: round icon, level and deadline, title, patient, source and status tag. */
export function NotificationRow({ item, onPress }: NotificationRowProps) {
  const level = LEVELS[item.level];
  const status = statusLabel(item.status, item.level);
  const icon: AntIconName = isAntIconName(item.iconName) ? item.iconName : 'BellOutlined';

  const content = (
    <>
      <View style={[styles.tile, { backgroundColor: level.tile }]}>
        <AntIcon name={icon} size={20} color={level.ink} />
      </View>
      <View style={styles.body}>
        <View style={styles.levelRow}>
          <ThemedText style={[styles.level, { color: level.ink }]}>{level.label}</ThemedText>
          <View style={styles.spacer} />
          {item.dueLabel ? <ThemedText style={[styles.level, { color: level.deadline }]}>{item.dueLabel}</ThemedText> : null}
        </View>
        <ThemedText style={styles.title}>{item.title}</ThemedText>
        <ThemedText themeColor="inkSecondary" style={styles.who}>
          {[item.patientName, item.patientCode].filter(Boolean).join(' · ') || item.body}
        </ThemedText>
        <View style={styles.sourceRow}>
          <ThemedText themeColor="inkTertiary" style={styles.source}>
            {item.source} · {item.sourceTime}
          </ThemedText>
          <NotificationStatusTag status={item.status} level={item.level} />
        </View>
      </View>
    </>
  );

  const rowStyle = [styles.row, { backgroundColor: level.row }];

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={`${level.label}: ${item.title}, ${item.patientName}, ${status}`} style={rowStyle}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${level.label}: ${item.title}, ${item.patientName}, ${status}`}
      onPress={onPress}
      style={rowStyle}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
  },
  tile: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  spacer: {
    flex: 1,
  },
  level: {
    fontSize: 12,
    lineHeight: 20,
    fontWeight: 600,
  },
  title: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  who: {
    fontSize: 13,
    lineHeight: 20,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 2,
  },
  source: {
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 20,
  },
});
