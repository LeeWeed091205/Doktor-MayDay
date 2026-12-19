import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { ThemedText } from '@/shared/components/themed-text';
import { DoctorChatIllustration } from '@/shared/components/worklist/illustrations/doctor-chat';
import { RedAlertBar } from '@/doctor/components/worklist/red-alert-bar';
import { todayLabel } from '@/doctor/components/worklist/format';
import { Colors } from '@/shared/constants/theme';

type WorklistSummaryProps = {
  now: Date;
  pending: number;
  inProgress: number;
  /** Label of the first counter. The old worklist said "Chờ nhận" (records to accept); the record list says "Chờ xử lý". */
  pendingLabel?: string;
  /** The "1 cảnh báo đỏ chưa xem" bar is the design's sample value and the backend has no red alerts to list: off by default. */
  showRedAlert?: boolean;
};

type GlowProps = {
  size: number;
  color: string;
  /** Opacity at the centre; it fades to 0 at the edge. */
  opacity: number;
  id: string;
};

/**
 * CSS `radial-gradient(circle, color 0%, transparent 70%)` on a square: full colour at the centre, transparent at the
 * edge. Opacity goes through `stopOpacity`: react-native-svg ignores the alpha of an `rgba()` stop color.
 */
function Glow({ size, color, opacity, id }: GlowProps) {
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={opacity} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
    </Svg>
  );
}

/** Purple summary card of BS-10: date, count of records to handle, split bar, two counters, red alert bar. */
export function WorklistSummary({
  now,
  pending,
  inProgress,
  pendingLabel = 'Chờ nhận',
  showRedAlert = false,
}: WorklistSummaryProps) {
  const total = pending + inProgress;
  const pendingShare = total === 0 ? 0 : (pending / total) * 100;

  return (
    // The doctor is a sibling of the card, not its child: it must be drawn after (above) the card and the rows around it,
    // and on Android only a higher `elevation` puts a view above another that has one.
    <View style={styles.wrap}>
    <LinearGradient
      colors={[Colors.worklistHeroStart, Colors.primary, Colors.worklistHeroEnd]}
      locations={[0, 0.45, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}>
      <View pointerEvents="none" style={styles.decor}>
        <View style={styles.coralGlow}>
          <Glow id="coralGlow" size={220} color={Colors.accent} opacity={0.75} />
        </View>
        <View style={styles.tealGlow}>
          <Glow id="tealGlow" size={160} color={Colors.worklistProgressDot} opacity={0.45} />
        </View>
        <View style={styles.ringLarge} />
        <View style={styles.ringSmall} />
      </View>

      <View style={styles.headline}>
        <View style={styles.datePill}>
          <View style={styles.dateDot} />
          <ThemedText themeColor="onPrimary" style={styles.dateText}>
            {todayLabel(now)}
          </ThemedText>
        </View>
        <View style={styles.countRow} accessible accessibilityLabel={`${total} hồ sơ cần xử lý`}>
          <ThemedText themeColor="onPrimary" style={styles.count}>
            {total}
          </ThemedText>
          <ThemedText themeColor="onPrimary" style={styles.countLabel}>
            hồ sơ cần xử lý
          </ThemedText>
        </View>
        <View style={styles.track}>
          <View style={{ width: `${pendingShare}%`, backgroundColor: Colors.worklistHeroPendingBar }} />
          <View style={{ flex: 1, backgroundColor: Colors.worklistHeroProgressBar }} />
        </View>
      </View>

      <View style={styles.stats}>
        <View style={styles.stat}>
          <View style={styles.statLabelRow}>
            <View style={[styles.glowDot, { backgroundColor: Colors.worklistHeroPendingGlow }]}>
              <View style={[styles.dot, { backgroundColor: Colors.accent }]} />
            </View>
            <ThemedText numberOfLines={1} ellipsizeMode="clip" style={[styles.statLabel, { color: Colors.worklistHeroPendingText }]}>{pendingLabel}</ThemedText>
          </View>
          <ThemedText themeColor="onPrimary" style={styles.statValue}>
            {pending}
          </ThemedText>
        </View>
        <View style={styles.stat}>
          <View style={styles.statLabelRow}>
            <View style={[styles.glowDot, { backgroundColor: Colors.worklistHeroProgressGlow }]}>
              <View style={[styles.dot, { backgroundColor: Colors.worklistHeroProgressDot }]} />
            </View>
            <ThemedText style={[styles.statLabel, { color: Colors.worklistHeroProgressText }]}>Đang xử lý</ThemedText>
          </View>
          <ThemedText themeColor="onPrimary" style={styles.statValue}>
            {inProgress}
          </ThemedText>
        </View>
      </View>

      {showRedAlert ? <RedAlertBar /> : null}
    </LinearGradient>
    <DoctorChatIllustration size={140} style={styles.illustration} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 14,
    // Above the rows before and after it, so the doctor that leaves the card is never hidden by them.
    zIndex: 5,
  },
  card: {
    gap: 16,
    padding: 20,
    borderRadius: 24,
    // Design: 0 20px 32px -14px rgba(47,47,120,.7), 0 6px 12px -6px rgba(255,138,92,.35).
    shadowColor: Colors.worklistHeroEnd,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.7,
    shadowRadius: 16,
    elevation: 10,
  },
  decor: {
    ...StyleSheet.absoluteFill,
    borderRadius: 24,
    overflow: 'hidden',
  },
  coralGlow: {
    position: 'absolute',
    right: -70,
    top: -90,
  },
  tealGlow: {
    position: 'absolute',
    left: -60,
    bottom: -70,
  },
  ringLarge: {
    position: 'absolute',
    right: 28,
    top: -34,
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 1.5,
    borderColor: Colors.worklistHeroRing,
  },
  ringSmall: {
    position: 'absolute',
    right: 110,
    top: 46,
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    borderColor: Colors.worklistHeroRingFaint,
  },
  // Where the design puts it: past the top-right corner of the card, rotated, and above it.
  illustration: {
    position: 'absolute',
    right: -34,
    top: -38,
    zIndex: 6,
    elevation: 20,
    transform: [{ rotate: '8deg' }],
  },
  headline: {
    gap: 6,
    paddingRight: 110,
  },
  datePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 24,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: Colors.worklistHeroPill,
  },
  dateDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accent,
  },
  dateText: {
    fontSize: 12,
    lineHeight: 20,
    fontWeight: 600,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  count: {
    fontSize: 44,
    lineHeight: 48,
    fontWeight: 700,
    letterSpacing: -1,
  },
  countLabel: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 600,
  },
  track: {
    flexDirection: 'row',
    height: 6,
    marginTop: 2,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: Colors.worklistHeroTrack,
  },
  stats: {
    flexDirection: 'row',
    gap: 10,
  },
  stat: {
    flex: 1,
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.worklistHeroStatBorder,
    backgroundColor: Colors.worklistHeroStatFill,
  },
  statLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  // The design draws a 3 px halo around the 8 px dot (box-shadow 0 0 0 3px); a 14 px disc behind it gives the same look.
  glowDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statLabel: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  statValue: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: 700,
  },
});
