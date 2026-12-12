import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius, Spacing, type ThemeColor } from '@/shared/constants/theme';

/** Style guide ("3 cấp"): 1 = orange warning (status, never blocks), 2 = soft-red error (user must act), 3 = urgent strip. */
export type AlertLevel = 1 | 2 | 3;

export type AlertBannerProps = {
  level: AlertLevel;
  title: string;
  message?: string;
  /** Level 3 always needs one ("Xem"); levels 1 and 2 may carry e.g. "Thử lại". */
  actionLabel?: string;
  onAction?: () => void;
};

type Palette = {
  background: ThemeColor;
  border: ThemeColor;
  title: ThemeColor;
  message: ThemeColor;
  action: ThemeColor;
};

// Level 1 title uses `text`: the design's orange on its soft background is only 3.34:1 (needs 4.5:1).
const PALETTES: Record<AlertLevel, Palette> = {
  1: { background: 'warningSoft', border: 'warningBorder', title: 'text', message: 'textSecondary', action: 'primary' },
  2: { background: 'errorSoft', border: 'errorBorder', title: 'error', message: 'textSecondary', action: 'primary' },
  3: { background: 'error', border: 'error', title: 'onPrimary', message: 'onPrimary', action: 'onPrimary' },
};

export function AlertBanner({ level, title, message, actionLabel, onAction }: AlertBannerProps) {
  const palette = PALETTES[level];
  const isStrip = level === 3;

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.container,
        isStrip ? styles.strip : styles.card,
        { backgroundColor: Colors[palette.background], borderColor: Colors[palette.border] },
      ]}>
      <View style={styles.text}>
        <ThemedText themeColor={palette.title} style={styles.title}>
          {title}
        </ThemedText>
        {message ? (
          <ThemedText themeColor={palette.message} style={styles.message}>
            {message}
          </ThemedText>
        ) : null}
      </View>
      {actionLabel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={styles.action}>
          <ThemedText themeColor={palette.action} style={styles.actionLabel}>
            {actionLabel}
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  card: {
    borderWidth: 1,
    borderRadius: Radius.card,
  },
  strip: {
    width: '100%',
    borderRadius: 0,
  },
  text: {
    flex: 1,
    gap: Spacing.half,
  },
  title: {
    fontWeight: 600,
  },
  message: {
    fontSize: 13,
    lineHeight: 18,
  },
  action: {
    // Touch target: at least 44 x 44.
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontWeight: 600,
    textDecorationLine: 'underline',
  },
});
