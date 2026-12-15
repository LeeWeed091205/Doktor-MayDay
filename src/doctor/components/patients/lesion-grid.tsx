import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, Pattern, Rect } from 'react-native-svg';

import type { LesionMilestone } from '@/doctor/api/patients';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { formatDate } from '@/doctor/components/worklist/format';
import { Colors } from '@/shared/constants/theme';

const COLUMNS = 3;

const TONE_COLOR: Record<LesionMilestone['tone'], string> = {
  warning: Colors.chartAmber,
  error: Colors.chartRed,
  success: Colors.chartGreen,
};

/**
 * Placeholder for a milestone photo, as the design draws it: diagonal stripes between two light fills and a picture
 * icon. The photo itself is out of scope (no photo source yet).
 */
function PhotoPlaceholder() {
  return (
    <View style={styles.photo}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <Pattern id="stripes" width={16} height={16} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <Rect width={8} height={16} fill={Colors.text} fillOpacity={0.02} />
            <Rect x={8} width={8} height={16} fill={Colors.text} fillOpacity={0.04} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#stripes)" />
      </Svg>
      <AntIcon name="PictureOutlined" size={24} color={Colors.inkTertiary} />
    </View>
  );
}

/** The milestone's photo; the placeholder stays when there is no link or the picture cannot be loaded. */
function MilestonePhoto({ url }: { url?: string }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) return <PhotoPlaceholder />;
  return (
    <View style={styles.photo}>
      <Image source={{ uri: url }} contentFit="cover" onError={() => setFailed(true)} style={StyleSheet.absoluteFill} />
    </View>
  );
}

type LesionGridProps = {
  milestones: LesionMilestone[];
  /** A milestone with a photo was pressed: open it larger. */
  onOpen?: (milestone: LesionMilestone) => void;
};

/** Three-column grid of progress milestones: the photo (a placeholder without one), coloured dot and label, "date · score". */
export function LesionGrid({ milestones, onOpen }: LesionGridProps) {
  const rows: LesionMilestone[][] = [];
  for (let index = 0; index < milestones.length; index += COLUMNS) {
    rows.push(milestones.slice(index, index + COLUMNS));
  }

  return (
    <View style={styles.grid}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((milestone, cellIndex) => (
            <Pressable
              key={`${milestone.label}-${milestone.date}-${cellIndex}`}
              accessible
              accessibilityRole={milestone.imageUrl ? 'button' : undefined}
              accessibilityLabel={`${milestone.label}, ${formatDate(milestone.date)}${
                milestone.score !== undefined ? `, điểm ${milestone.score} trên 10` : ''
              }`}
              disabled={!milestone.imageUrl || !onOpen}
              onPress={() => onOpen?.(milestone)}
              style={styles.cell}>
              <MilestonePhoto url={milestone.imageUrl} />
              <View style={styles.labelRow}>
                <View style={[styles.dot, { backgroundColor: TONE_COLOR[milestone.tone] }]} />
                <ThemedText style={styles.label}>{milestone.label}</ThemedText>
              </View>
              <ThemedText themeColor="inkSecondary" style={styles.detail}>
                {formatDate(milestone.date)}
                {milestone.score !== undefined ? ` · ${milestone.score} / 10` : ''}
              </ThemedText>
            </Pressable>
          ))}
          {/* Keep the cells of a short last row the same width as the others. */}
          {Array.from({ length: COLUMNS - row.length }, (_, fill) => (
            <View key={`fill-${fill}`} style={styles.cell} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  cell: {
    flex: 1,
    gap: 6,
  },
  photo: {
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: Colors.fillQuaternary,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    flexShrink: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  detail: {
    fontSize: 12,
    lineHeight: 18,
  },
});
