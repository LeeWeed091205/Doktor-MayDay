/**
 * Design tokens for the DR MAYDAY doctor app. This is the only file that may contain raw color values.
 * The app is light-only. Brand and status colors come from the doctor HTML design (Medica, Ant Design tokens)
 * as listed in the 2026-12-02 brief.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  // Brand
  primary: '#4b4ba3',
  primaryHover: '#6666c2',
  primaryActive: '#38388a',
  primarySoft: '#efeffa',
  primarySoftHover: '#e3e3f6',
  primaryBorder: '#c9c9ec',
  layoutBackground: '#f4f4fa',
  accent: '#ff8a5c',
  onPrimary: '#ffffff',

  // Status
  error: '#cf1322',
  warning: '#d46b08',
  success: '#389e0d',
  info: '#0958d9',

  // Soft status backgrounds and borders, as used in the doctor HTML design (no soft success/info colors exist there).
  warningSoft: '#fff7e6',
  warningBorder: '#ffe7ba',
  errorSoft: '#fff1f0',
  errorBorder: '#ffccc7',
  errorBorderStrong: '#ffa39e',
  surface: '#f1f1f7',

  // Neutral. ASSUMPTION: the brief defines no neutral text colors, so these keep the starter template values.
  text: '#000000',
  textSecondary: '#60646C',
  background: '#ffffff',
  backgroundElement: '#F0F0F3',
  backgroundSelected: '#E0E1E6',

  // Auth screens (doctor-auth). ASSUMPTION [Unverified]: fill*, borderSecondary, mask, successSoft and errorFieldSoft are
  // Ant Design v5 defaults; the design file does not define them. inkSecondary (.65) and inkTertiary (.45) come from the
  // style guide. inkTertiary on white is below 4.5:1 contrast: kept as designed, flagged for the designer.
  fillQuaternary: 'rgba(0,0,0,0.02)',
  fillTertiary: 'rgba(0,0,0,0.04)',
  fill: 'rgba(0,0,0,0.15)',
  borderSecondary: '#f0f0f0',
  inkSecondary: 'rgba(0,0,0,0.65)',
  inkTertiary: 'rgba(0,0,0,0.45)',
  mask: 'rgba(0,0,0,0.45)',
  successSoft: '#f6ffed',
  errorFieldSoft: '#fff2f0',
  heroCoralDot: '#ffd2bf',

  // Worklist (doctor-worklist, BS-10..13). Values copied from the doctor HTML design. ASSUMPTION [Unverified]: tag and
  // segmented-control colors that the design takes from Ant Design tokens (gold, processing) are the Ant v5 defaults.
  worklistHeroStart: '#5b5bc0',
  worklistHeroEnd: '#2f2f78',
  worklistHeroRing: 'rgba(255,255,255,0.18)',
  worklistHeroRingFaint: 'rgba(255,255,255,0.12)',
  worklistHeroPill: 'rgba(255,255,255,0.16)',
  worklistHeroStatFill: 'rgba(255,255,255,0.12)',
  worklistHeroStatBorder: 'rgba(255,255,255,0.22)',
  worklistHeroTrack: 'rgba(255,255,255,0.18)',
  worklistHeroPendingBar: '#ffb38f',
  worklistHeroProgressBar: '#5cdbd3',
  worklistHeroPendingText: '#ffd8c7',
  worklistHeroProgressText: '#b5f5ec',
  worklistHeroPendingGlow: 'rgba(255,138,92,0.3)',
  worklistHeroProgressDot: '#36cfc9',
  worklistHeroProgressGlow: 'rgba(54,207,201,0.3)',
  worklistShadowInk: '#14143c',
  worklistPendingDot: '#fa8c16',
  worklistProgressDot: '#13c2c2',
  fillSecondary: 'rgba(0,0,0,0.06)',
  tagGoldBg: '#fffbe6',
  tagGoldBorder: '#ffe58f',
  tagGoldText: '#d48806',
  tagProcessingBg: '#e6f4ff',
  tagProcessingBorder: '#91caff',
  tagSuccessBorder: '#b7eb8f',
  tagPurpleBg: '#f9f0ff',
  tagPurpleBorder: '#d3adf7',
  tagPurpleText: '#531dab',
  // BS-13 dims the screen more than the standard mask.
  worklistConflictMask: 'rgba(20,20,50,0.55)',

  // Patient profile (doctor-patients, BS-23..25). Values copied from the doctor HTML design. The chart colours are the
  // Ant Design "gold-6", "red-5" and "green-6" the design writes as raw hex.
  onPrimarySoft: 'rgba(255,255,255,0.85)',
  heroDotFaint: 'rgba(255,255,255,0.08)',
  chartAmber: '#faad14',
  chartRed: '#ff4d4f',
  chartGreen: '#52c41a',

  // Medical record (doctor-medical-record, BS-30..43). Values copied from the doctor HTML design. The cyan tag is the
  // Ant Design v5 default [Unverified]: the design file does not define it.
  tagCyanBg: '#e6fffb',
  tagCyanBorder: '#87e8de',
  tagCyanText: '#08979c',
  tagOrangeBorder: '#ffd591',
  // Icon of the accordion cards: the design draws the tile in purple-1 and the glyph in purple-7.
  iconPurple: '#722ed1',

  // Notifications (doctor-notifications, BS-50, BS-51). deadlineAmber is the design's "Còn 3 giờ" colour. ASSUMPTION
  // [Unverified]: tagRedBorder (red-3) and tagDefaultBorder are the Ant Design v5 preset-tag defaults; the design file
  // does not define them.
  deadlineAmber: '#ad6800',
  tagRedBorder: '#ffa39e',
  tagDefaultBorder: '#d9d9d9',

  // Profile (doctor-profile, BS-60..64). avatarRing is the 6 px ring around the avatar in BS-60 (`0 0 0 6px #f7f7fd`).
  avatarRing: '#f7f7fd',

  // Record photos (doctor-record-attachments, BS-39). onPrimaryTrack is the empty part of the upload progress bar, white at
  // 30 % over the dimmed photo (the design writes `rgba(255,255,255,0.3)`).
  onPrimaryTrack: 'rgba(255,255,255,0.3)',

  // Patient entry (patient-entry, BN-00..04). Values copied from the patient HTML design. dangerDeep is the call screen of
  // BN-03; onDangerFaint and onDangerGlow are the white washes on red; dangerShadow is the shadow of the red buttons.
  dangerDeep: '#a8071a',
  onDangerFaint: 'rgba(255,255,255,0.12)',
  onDangerGlow: 'rgba(255,255,255,0.06)',
  dangerShadow: 'rgba(207,19,34,0.5)',
  // BN-00 repeats the sign-in hero of BS-01 (soft circle, ring, sheet shadow); illustrationShadow is the drop shadow
  // of the picture in the BN-01 header.
  heroSoftCircle: 'rgba(255,255,255,0.14)',
  heroRingStroke: 'rgba(255,255,255,0.16)',
  sheetShadowInk: 'rgba(30,30,90,1)',
  illustrationShadow: '#2b2a5e',

  // Patient intake (patient-entry, BN-10..BN-19). Values copied from the patient HTML design. The design fills photo
  // placeholders with a diagonal stripe (#f1f1f8 / #e7e7f3); placeholderFill is their average (React Native has no repeating
  // gradient). peachSoft and peachInk are the library button and the tip card of BN-14.
  placeholderFill: '#ececf5',
  placeholderInk: '#6b6b9a',
  peachSoft: '#fff1ea',
  peachInk: '#d4572a',
  // Admin template preview (AD-32): the near-black bezel of the phone frame that shows the patient question.
  previewFrame: '#262626',
  // The orange "MỚI" tag of BN-16 (Ant Design volcano preset).
  tagNewBg: '#fff2e8',
  tagNewBorder: '#ffbb96',
  tagNewText: '#d4380d',
  // Patient diary (patient-home, BN-60..63): the dashed border of a day that was missed (BN-62) and the soft shadow tint
  // of the amber notice cards. The cell fill and ink reuse warningSoft and warning.
  warningDashed: '#ffc069',
  warningCardShadow: 'rgba(250,140,22,0.18)',
  // Patient record (patient-record, BN-A00, BN-B00): the dark card of the chronic-record map and the empty part of the
  // progress bar on the purple card, white at 25 % (the design writes `rgba(255,255,255,.25)`).
  recordHeroDark: '#262626',
  recordHeroTrack: 'rgba(255,255,255,0.25)',
  // The teal card of the acute screening result (BN-A0), `#08979c` in the design.
  recordResultTeal: '#08979c',
} as const;

/** Page background of the design (`--scr-bg`): a stronger coral wash fading to a light purple at the foot, over white. */
export const Gradients = {
  screen: {
    colors: [
      'rgba(255,138,92,0.42)',
      'rgba(255,138,92,0.26)',
      'rgba(255,138,92,0.12)',
      'rgba(75,75,163,0.14)',
    ],
    locations: [0, 0.35, 0.7, 1],
  },
} as const;

export type ThemeColor = keyof typeof Colors;

/**
 * Font families loaded in src/app/_layout.tsx. Pick a face with the `fontWeight` style prop.
 * heading: Playfair Display 600/700 (large titles, as in the design). body: Roboto 400/500/700, the face the design file
 * renders its body text in (the Ant Design default stack); it has no 600, so 600 maps to Bold as the browser does.
 * This replaces Be Vietnam Pro, which RULES-FE.md suggested but the design never uses.
 */
export const FontFamily = {
  heading: 'PlayfairDisplay',
  body: 'Roboto',
} as const;

/**
 * Corner radii. tag/iconTile/media/card/sheet come from the style guide ("Bo góc": 32 sheet, 16 card and alert,
 * 12 media, 10 icon tile, 4 tag). control (buttons, inputs, chips) is an ASSUMPTION: the design uses 12 on the
 * 56 px primary button and 14 on the 52 px one, and the style guide states 12 for the dashed add button.
 */
export const Radius = {
  tag: 4,
  iconTile: 10,
  control: 12,
  media: 12,
  card: 16,
  sheet: 32,
} as const;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
