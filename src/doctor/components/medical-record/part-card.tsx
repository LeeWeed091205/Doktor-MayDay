import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type PartTone = 'purple' | 'primary' | 'cyan' | 'warning' | 'success';

const TONES: Record<PartTone, { tile: string; glyph: string }> = {
  purple: { tile: Colors.tagPurpleBg, glyph: Colors.iconPurple },
  primary: { tile: Colors.primarySoft, glyph: Colors.primary },
  cyan: { tile: Colors.tagCyanBg, glyph: Colors.tagCyanText },
  warning: { tile: Colors.warningSoft, glyph: Colors.warning },
  success: { tile: Colors.successSoft, glyph: Colors.success },
};

type PartCardProps = {
  title: string;
  icon: AntIconName;
  tone?: PartTone;
  /** Short note at the right of the title ("3 lần đo"). */
  meta?: string;
  children: ReactNode;
};

/**
 * A card of the exam screens (D5, D6a–D6g): the colour tile and the title of the group, then its content, always open.
 * The same white rounded card with a soft shadow as the cards of D3, so the form of an exam reads as groups, not as a
 * long run of fields.
 */
export function PartCard({ title, icon, tone = 'purple', meta, children }: PartCardProps) {
  const look = TONES[tone];
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={[styles.tile, { backgroundColor: look.tile }]}>
          <AntIcon name={icon} size={16} color={look.glyph} />
        </View>
        <ThemedText accessibilityRole="header" style={styles.title}>
          {title}
        </ThemedText>
        {meta ? (
          <ThemedText themeColor="inkTertiary" style={styles.meta}>
            {meta}
          </ThemedText>
        ) : null}
      </View>
      <View style={styles.body}>{children}</View>
    </View>
  );
}

/** One soft row inside a card: the title, a line of details and, at the right, an optional element. */
export function PartRow({ title, meta, children }: { title: string; meta?: string; children?: ReactNode }) {
  return (
    <View style={styles.row}>
      <ThemedText style={styles.rowTitle}>{title}</ThemedText>
      {meta ? (
        <ThemedText themeColor="inkSecondary" style={styles.rowMeta}>
          {meta}
        </ThemedText>
      ) : null}
      {children}
    </View>
  );
}

/** A grey note under the intro of a screen, with an info icon. */
export function PartHint({ children }: { children: ReactNode }) {
  return (
    <View style={styles.hint}>
      <AntIcon name="InfoCircleOutlined" size={16} color={Colors.primary} />
      <ThemedText themeColor="inkSecondary" style={styles.hintText}>
        {children}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  head: {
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
    gap: 14,
  },
  row: {
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  rowTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  rowMeta: {
    fontSize: 13,
    lineHeight: 20,
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  hintText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
});
