import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import { DAY_KEYS, dayPoints, dayState, type DayKey, type DiaryEntry } from '@/patient/logic/uas7';

type DayStripProps = {
  entries: Partial<Record<(typeof DAY_KEYS)[number], DiaryEntry>>;
  todayIndex: number;
  /** The day being filled; defaults to today. A missed day picked for a late entry looks like today. */
  selectedIndex?: number;
  /** When given, the cells of days that have come (today included) can be pressed to open that day. A day to come cannot. */
  onSelectDay?: (key: DayKey) => void;
};

/**
 * The seven day cells of the UAS7 diary (BN-60, BN-61, BN-62): a day with an entry shows its points on purple, the selected day
 * is outlined, a missed day is dashed amber, a day to come is grey. The label above the selected day turns purple.
 */
export function DayStrip({ entries, todayIndex, selectedIndex = todayIndex, onSelectDay }: DayStripProps) {
  return (
    <View style={styles.row}>
      {DAY_KEYS.map((key, index) => {
        const entry = entries[key];
        const state = dayState(entry, index, todayIndex);
        const selected = index === selectedIndex;
        const outlined = selected && state !== 'done';
        const cellStyle = [
          styles.cell,
          state === 'done' && styles.cellDone,
          outlined && styles.cellSelected,
          !outlined && state === 'missed' && styles.cellMissed,
          !outlined && (state === 'future' || state === 'today') && styles.cellIdle,
        ];
        const cellText = state === 'done' && entry ? String(dayPoints(entry)) : '·';
        const pressable = onSelectDay !== undefined && state !== 'future';
        return (
          <View key={key} style={styles.column}>
            <ThemedText
              themeColor={selected ? 'primary' : 'inkTertiary'}
              style={[styles.label, selected && styles.labelSelected]}>
              {key}
            </ThemedText>
            <Pressable
              accessible
              accessibilityRole={pressable ? 'button' : undefined}
              accessibilityLabel={`${key}: ${
                state === 'done' ? `${cellText} điểm` : state === 'missed' ? 'chưa điền' : state === 'today' ? 'hôm nay' : 'chưa tới'
              }${pressable ? (state === 'done' ? ', bấm để sửa' : ', bấm để điền') : ''}`}
              disabled={!pressable}
              onPress={pressable ? () => onSelectDay?.(key) : undefined}
              style={({ pressed }) => [cellStyle, pressable && pressed && styles.cellPressed]}>
              <ThemedText
                style={[
                  styles.cellText,
                  state === 'done' && styles.cellTextDone,
                  outlined && styles.cellTextSelected,
                  !outlined && state === 'missed' && styles.cellTextMissed,
                  !outlined && (state === 'future' || state === 'today') && styles.cellTextIdle,
                ]}>
                {cellText}
              </ThemedText>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 4,
  },
  column: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  label: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  labelSelected: {
    fontWeight: 600,
  },
  cell: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellPressed: {
    opacity: 0.8,
  },
  cellDone: {
    backgroundColor: Colors.primary,
  },
  cellSelected: {
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.background,
  },
  cellMissed: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.warningDashed,
    backgroundColor: Colors.warningSoft,
  },
  cellIdle: {
    backgroundColor: Colors.fillTertiary,
  },
  cellText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 700,
  },
  cellTextDone: {
    color: Colors.onPrimary,
  },
  cellTextSelected: {
    color: Colors.primary,
  },
  cellTextMissed: {
    color: Colors.warning,
  },
  cellTextIdle: {
    color: Colors.inkTertiary,
  },
});
