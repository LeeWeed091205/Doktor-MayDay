import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ACCOUNT_STATUS_LABEL, type AccountStatus } from '@/admin/api/users';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type StatusTagTone = 'success' | 'error' | 'gold' | 'default' | 'cyan' | 'primary' | 'processing';

// The Ant Design tags of AD-20, AD-25 and AD-26. The label always says the status in words; the colour only backs it up.
const TAG_COLORS: Record<StatusTagTone, { background: string; border: string; text: string }> = {
  success: { background: Colors.successSoft, border: Colors.tagSuccessBorder, text: Colors.success },
  error: { background: Colors.errorSoft, border: Colors.tagRedBorder, text: Colors.error },
  gold: { background: Colors.tagGoldBg, border: Colors.tagGoldBorder, text: Colors.tagGoldText },
  // ASSUMPTION: the design's text is black at 88 %; the theme has no such token, so it is the plain text colour.
  default: { background: Colors.fillQuaternary, border: Colors.tagDefaultBorder, text: Colors.text },
  cyan: { background: Colors.tagCyanBg, border: Colors.tagCyanBorder, text: Colors.tagCyanText },
  primary: { background: Colors.primarySoft, border: Colors.primaryBorder, text: Colors.primaryActive },
  // The blue "Staging" tag of AD-30 (Ant Design "processing": #e6f4ff, #91caff, #0958d9).
  processing: { background: Colors.tagProcessingBg, border: Colors.tagProcessingBorder, text: Colors.info },
};

/** A 22 px tag (radius 4, 12 px text) as the admin lists draw a status or a permission. */
export function StatusTag({ label, tone }: { label: string; tone: StatusTagTone }) {
  const palette = TAG_COLORS[tone];

  return (
    <View style={[styles.tag, { backgroundColor: palette.background, borderColor: palette.border }]}>
      <ThemedText style={[styles.tagLabel, { color: palette.text }]}>{label}</ThemedText>
    </View>
  );
}

const ACCOUNT_TONE: Record<AccountStatus, StatusTagTone> = {
  active: 'success',
  locked: 'error',
  'no-2fa': 'gold',
};

/** The status of a doctor account in words: "Hoạt động", "Đã khoá" or "Chưa bật 2FA" (AD-20). */
export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  return <StatusTag label={ACCOUNT_STATUS_LABEL[status]} tone={ACCOUNT_TONE[status]} />;
}

export type AvatarTone = 'primary' | 'peach' | 'grey' | 'cyan' | 'purple';

const AVATAR_COLORS: Record<AvatarTone, { background: string; ink: string }> = {
  primary: { background: Colors.primarySoft, ink: Colors.primary },
  peach: { background: Colors.peachSoft, ink: Colors.peachInk },
  // The design's #f5f5f5 and #8c8c8c are black at 4 % and 45 % over white.
  grey: { background: Colors.fillTertiary, ink: Colors.inkTertiary },
  cyan: { background: Colors.tagCyanBg, ink: Colors.tagCyanText },
  purple: { background: Colors.tagPurpleBg, ink: Colors.tagPurpleText },
};

type InitialsAvatarProps = {
  initials: string;
  tone?: AvatarTone;
  size?: number;
};

/** A round avatar with the initials ("AN"). The design colours it per person; the screen picks the tone. */
export function InitialsAvatar({ initials, tone = 'primary', size = 44 }: InitialsAvatarProps) {
  const palette = AVATAR_COLORS[tone];

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: palette.background, alignItems: 'center', justifyContent: 'center' }}>
      <ThemedText style={[styles.initials, { color: palette.ink }]}>{initials}</ThemedText>
    </View>
  );
}

type UserRowProps = {
  avatarInitials: string;
  avatarTone?: AvatarTone;
  title: string;
  subtitle: string;
  trailing?: ReactNode;
  /** AD-20 rows are 64 px high, AD-26 rows 68. */
  minHeight?: number;
  onPress?: () => void;
};

/**
 * A row of the user lists: avatar, name, a grey line under it and a status tag on the right (AD-20, AD-26).
 * ASSUMPTION: the design draws no "›" on these rows, so none is drawn; a row that opens something is a button.
 */
export function UserRow({ avatarInitials, avatarTone, title, subtitle, trailing, minHeight = 64, onPress }: UserRowProps) {
  const content = (
    <>
      <InitialsAvatar initials={avatarInitials} tone={avatarTone} />
      <View style={styles.text}>
        <ThemedText numberOfLines={1} style={styles.title}>
          {title}
        </ThemedText>
        <ThemedText numberOfLines={1} themeColor="inkTertiary" style={styles.subtitle}>
          {subtitle}
        </ThemedText>
      </View>
      {trailing}
    </>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={`${title}, ${subtitle}`} style={[styles.row, { minHeight }]}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { minHeight }, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Design: height 22, padding 0 7, radius 4, 12 px text with a 20 px line.
  tag: {
    alignSelf: 'center',
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 4,
    borderWidth: 1,
    justifyContent: 'center',
  },
  tagLabel: {
    fontSize: 12,
    lineHeight: 20,
    fontWeight: 400,
  },
  initials: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  // Design: gap 12, a light line under each row.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  pressed: {
    backgroundColor: Colors.fillQuaternary,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
});
