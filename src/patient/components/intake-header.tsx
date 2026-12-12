import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type IntakeHeaderProps = {
  /** "BƯỚC 1/4 · ĐỊNH DANH" */
  step: string;
  /** Share of the bar that is filled, 0 to 1. */
  progress: number;
  /** Shows "Đã lưu" at the right of the step line. */
  saved?: boolean;
  /** The picture hanging off the right edge. */
  illustration?: ReactNode;
};

/** Top bar of the intake screens: back arrow, step line (with the save state), progress bar and a tilted picture. */
export function IntakeHeader({ step, progress, saved = false, illustration }: IntakeHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { marginTop: insets.top }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.back()} style={styles.back}>
        <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
      </Pressable>
      <View style={styles.center}>
        <View style={styles.stepRow}>
          <ThemedText numberOfLines={1} themeColor="primary" style={styles.step}>
            {step}
          </ThemedText>
          {saved ? (
            <View style={styles.saved}>
              <AntIcon name="CheckCircleFilled" size={12} color={Colors.success} />
              <ThemedText themeColor="success" style={styles.savedText}>
                Đã lưu
              </ThemedText>
            </View>
          ) : null}
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
          style={styles.track}>
          <LinearGradient
            colors={[Colors.primary, Colors.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]}
          />
        </View>
      </View>
      {illustration ? <View style={styles.picture}>{illustration}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 8,
    paddingRight: 16,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    minWidth: 0,
    gap: 7,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  step: {
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  saved: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  savedText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
  track: {
    height: 6,
    overflow: 'hidden',
    borderRadius: 3,
    backgroundColor: Colors.fillTertiary,
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  // Design: 66 px picture turned 10 degrees, hanging 8 px out of the bar, with a soft purple shadow.
  picture: {
    margin: -8,
    marginLeft: 0,
    transform: [{ rotate: '10deg' }],
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
