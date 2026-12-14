import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type Tone = 'purple' | 'primary' | 'cyan' | 'warning' | 'success';

const TONES: Record<Tone, { tile: string; glyph: string }> = {
  purple: { tile: Colors.tagPurpleBg, glyph: Colors.iconPurple },
  primary: { tile: Colors.primarySoft, glyph: Colors.primary },
  cyan: { tile: Colors.tagCyanBg, glyph: Colors.tagCyanText },
  warning: { tile: Colors.warningSoft, glyph: Colors.warning },
  success: { tile: Colors.successSoft, glyph: Colors.success },
};

type AccordionCardProps = {
  title: string;
  /** Field counter ("4/8 trường") or a short note ("Chờ chốt phạm vi") before the chevron. */
  meta?: string;
  icon: AntIconName;
  tone?: Tone;
  expanded?: boolean;
  onToggle?: () => void;
  /** A card the design draws closed and without content: it shows its header only and cannot be opened. */
  disabled?: boolean;
  children?: ReactNode;
};

/** Card of a group of fields: icon tile, title, counter and a chevron; the fields show while it is open. */
export function AccordionCard({ title, meta, icon, tone = 'purple', expanded = false, onToggle, disabled = false, children }: AccordionCardProps) {
  const open = expanded && !disabled;
  const look = TONES[tone];

  return (
    <View style={[styles.card, open ? styles.cardOpen : styles.cardClosed]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={meta ? `${title}, ${meta}` : title}
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled || !onToggle}
        onPress={onToggle}
        style={styles.header}>
        <View style={[styles.tile, { backgroundColor: look.tile }]}>
          <AntIcon name={icon} size={16} color={look.glyph} />
        </View>
        <ThemedText style={styles.title}>{title}</ThemedText>
        {meta ? (
          <ThemedText themeColor="inkTertiary" style={styles.meta}>
            {meta}
          </ThemedText>
        ) : null}
        <AntIcon name={open ? 'UpOutlined' : 'DownOutlined'} size={14} color={Colors.inkTertiary} />
      </Pressable>
      {open ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  cardOpen: {
    gap: 16,
    paddingHorizontal: 16,
    paddingBottom: 18,
    borderRadius: 20,
  },
  cardClosed: {
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  header: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tile: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  title: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
  },
  meta: {
    fontSize: 13,
    lineHeight: 20,
  },
  body: {
    gap: 16,
  },
});
