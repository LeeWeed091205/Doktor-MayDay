import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { RP, useLoop } from '@/shared/components/flat-records/record-palette';
import { ThemedText } from '@/shared/components/themed-text';

export type TagIconName = 'bolt' | 'calendar' | 'pen' | 'hourglass' | 'pulse' | 'check' | 'doc' | 'person' | 'close' | 'hospital' | 'flask' | 'pill' | 'image' | 'camera' | 'info' | 'more';

/** The 16 px line icons of the tags: stroke 1.8, drawn in the colour of the label. */
export function TagIcon({ name, color, size = 16 }: { name: TagIconName; color: string; size?: number }) {
  const common = { stroke: color, strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'bolt' ? <Path {...common} d="M13 2 4 14h7l-1 8 9-12h-7z" /> : null}
      {name === 'calendar' ? (
        <>
          <Rect {...common} x={3} y={5} width={18} height={16} rx={2.5} />
          <Path {...common} d="M3 10h18M8 3v4M16 3v4" />
        </>
      ) : null}
      {name === 'pen' ? <Path {...common} d="M4 20l1-4L16 5a2.1 2.1 0 0 1 3 3L8 19z" /> : null}
      {name === 'hourglass' ? (
        <Path {...common} d="M6 3h12M6 21h12M7 3c0 5 3 6 5 9-2 3-5 4-5 9M17 3c0 5-3 6-5 9 2 3 5 4 5 9" />
      ) : null}
      {name === 'pulse' ? <Path {...common} d="M3 12h4l2-6 4 12 2-6h6" /> : null}
      {name === 'check' ? <Path {...common} d="M5 12.5l4.5 4.5L19 7.5" /> : null}
      {name === 'doc' ? <Path {...common} d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" /> : null}
      {name === 'person' ? (
        <>
          <Circle {...common} cx={12} cy={8} r={4} />
          <Path {...common} d="M4 21c0-4 4-6 8-6s8 2 8 6" />
        </>
      ) : null}
      {name === 'hospital' ? (
        <>
          <Path {...common} d="M5 21V5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v16M3 21h18" />
          <Path {...common} d="M12 8v6M9 11h6" />
        </>
      ) : null}
      {name === 'close' ? <Path {...common} d="M6 6l12 12M18 6L6 18" /> : null}
      {name === 'flask' ? <Path {...common} d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3M7.5 14h9" /> : null}
      {name === 'pill' ? <Path {...common} d="M10.5 20.5a4.95 4.95 0 0 1-7-7l10-10a4.95 4.95 0 0 1 7 7zM8.5 8.5l7 7" /> : null}
      {name === 'image' ? (
        <>
          <Rect {...common} x={3} y={4} width={18} height={16} rx={2.5} />
          <Circle {...common} cx={9} cy={10} r={1.6} />
          <Path {...common} d="M21 16l-5-5-8 9" />
        </>
      ) : null}
      {name === 'camera' ? (
        <>
          <Path {...common} d="M4 8h3l1.5-2h7L17 8h3v12H4z" />
          <Circle {...common} cx={12} cy={13} r={3.5} />
        </>
      ) : null}
      {name === 'info' ? (
        <>
          <Circle {...common} cx={12} cy={12} r={9} />
          <Path {...common} d="M12 11v5M12 7.6v.1" />
        </>
      ) : null}
      {name === 'more' ? (
        <>
          <Circle {...common} fill={color} cx={12} cy={5.5} r={1.5} />
          <Circle {...common} fill={color} cx={12} cy={12} r={1.5} />
          <Circle {...common} fill={color} cx={12} cy={18.5} r={1.5} />
        </>
      ) : null}
    </Svg>
  );
}

export type StatusTagTone = 'orange' | 'purple' | 'grey' | 'solid' | 'solidOrange' | 'solidGrey' | 'code' | 'outline' | 'plain';

const TONES: Record<StatusTagTone, { background: string; border: string; text: string }> = {
  orange: { background: RP.orangeSoft, border: RP.orangeBorder, text: RP.orangeText },
  purple: { background: RP.purpleSoft, border: RP.purpleBorder, text: RP.purpleDeep },
  grey: { background: RP.grey, border: RP.greyBorder, text: RP.greyText },
  solid: { background: RP.purple, border: RP.purple, text: '#FFFFFF' },
  solidOrange: { background: RP.orangeShade, border: RP.orangeShade, text: '#FFFFFF' },
  solidGrey: { background: RP.greyText, border: RP.greyText, text: '#FFFFFF' },
  outline: { background: '#FFFFFF', border: RP.chipBorder, text: RP.purpleDeep },
  code: { background: RP.codeFill, border: RP.codeFill, text: RP.purpleDeep },
  plain: { background: 'transparent', border: 'transparent', text: RP.patientCode },
};

type StatusTagProps = {
  label: string;
  tone: StatusTagTone;
  icon: TagIconName;
  /** Tags start their float at different moments so the icons never bob in step: `phase` × 430 ms. */
  phase?: number;
  /** 14 on the cards; the tags under the header of a record use 13. */
  fontSize?: number;
  /** The size of the status tag at the head of a record (padding 9 × 13, 10 px corners), so tags beside it line up. */
  large?: boolean;
};

/** A tag of the record card: a flat 8 px chip with a floating line icon (3 px up and down, 2.6 s). */
export function StatusTag({ label, tone, icon, phase = 0, fontSize = 14, large = false }: StatusTagProps) {
  const look = TONES[tone];
  const loop = useLoop(2600, phase * 430);
  const float = useAnimatedStyle(() => ({ transform: [{ translateY: -3 * loop.value }] }));
  return (
    <View style={[styles.tag, large && styles.tagLarge, { backgroundColor: look.background, borderColor: look.border }]}>
      <Animated.View style={float}>
        <TagIcon name={icon} color={look.text} />
      </Animated.View>
      <ThemedText numberOfLines={1} style={[styles.text, { color: look.text, fontSize }]}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    // 5 + a 20 px line + the 1 px edges = 32 px, the height of the small status tag beside it.
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 8,
    borderWidth: 1,
  },
  tagLarge: {
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 10,
  },
  // Never narrower than its own label: on Android a label measured a little short lost its last word.
  text: {
    flexShrink: 0,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
});
