import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type AuthNoticeCardProps = {
  tone: 'error' | 'warning';
  title?: string;
  message?: string;
  icon: AntIconName;
};

const TONES = {
  error: { border: Colors.errorBorder, soft: Colors.errorSoft, ink: Colors.error },
  warning: { border: Colors.warningBorder, soft: Colors.warningSoft, ink: Colors.warning },
} as const;

/** Notice card of the BS-01b design: white card, tinted 34x34 icon tile, optional bold title. */
export function AuthNoticeCard({ tone, title, message, icon }: AuthNoticeCardProps) {
  const palette = TONES[tone];
  const hasTitle = title !== undefined;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        styles.card,
        { borderColor: palette.border },
        hasTitle ? styles.cardTop : styles.cardCenter,
      ]}>
      <View style={[styles.tile, { backgroundColor: palette.soft, borderColor: palette.border }]}>
        <AntIcon name={icon} size={16} color={palette.ink} />
      </View>
      <View style={styles.body}>
        {hasTitle ? <ThemedText style={styles.title}>{title}</ThemedText> : null}
        {message ? (
          <ThemedText themeColor={hasTitle ? 'inkSecondary' : 'text'} style={hasTitle ? styles.message : styles.messageWarn}>
            {message}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: Colors.background,
    shadowColor: Colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  cardTop: {
    alignItems: 'flex-start',
    padding: 14,
  },
  cardCenter: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  tile: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  message: {
    fontSize: 13,
    lineHeight: 19,
  },
  messageWarn: {
    fontSize: 13,
    lineHeight: 20,
  },
});
