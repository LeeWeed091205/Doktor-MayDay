import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';

import { STICKERS, type StickerKind } from '@/shared/components/flat-records/stickers';
import { ThemedText } from '@/shared/components/themed-text';

type Look = { background: string; text: string; border: string; dashed?: boolean };

// Flat fills only; a finished record is the one solid tag and a cancelled one the one with a dashed edge, so the status is
// never told by colour alone (the label is always written).
const LIGHT: Record<StickerKind, Look> = {
  draft: { background: '#F3F2F6', text: '#4F4D63', border: '#E3E1EA' },
  pending: { background: '#FFF1EA', text: '#A63E15', border: '#FFD9C7' },
  doing: { background: '#EFECFF', text: '#3A2C99', border: '#DED8FF' },
  done: { background: '#4B3BB5', text: '#FFFFFF', border: '#4B3BB5' },
  cancel: { background: '#FFFFFF', text: '#5E5B73', border: '#BDB9CC', dashed: true },
};

// On the purple banner: a translucent white tag; a finished record turns white so it stands out on the purple.
const ON_DARK: Record<StickerKind, Look> = {
  draft: { background: 'rgba(255,255,255,0.14)', text: '#FFFFFF', border: 'rgba(255,255,255,0.28)' },
  pending: { background: 'rgba(255,255,255,0.14)', text: '#FFFFFF', border: 'rgba(255,255,255,0.28)' },
  doing: { background: 'rgba(255,255,255,0.14)', text: '#FFFFFF', border: 'rgba(255,255,255,0.28)' },
  done: { background: '#FFFFFF', text: '#3A2C99', border: '#FFFFFF' },
  cancel: { background: 'rgba(255,255,255,0.14)', text: '#E4E1F2', border: 'rgba(255,255,255,0.28)', dashed: true },
};

const SIZES = {
  sm: { fontSize: 13, lineHeight: 18, paddingVertical: 6, paddingRight: 10, paddingLeft: 28, radius: 8, sticker: 28, left: -6, top: -9, room: 10 },
  lg: { fontSize: 15, lineHeight: 20, paddingVertical: 9, paddingRight: 13, paddingLeft: 36, radius: 10, sticker: 34, left: -8, top: -11, room: 12 },
} as const;

export type StickerTagProps = {
  /** Which of the five looks and pictures. */
  kind: StickerKind;
  /** Always written: the picture only decorates. */
  label: string;
  /** 'sm' in the cards of a list, 'lg' at the head of a record. */
  size?: 'sm' | 'lg';
  /** On the purple banner. */
  onDark?: boolean;
};

/**
 * A status as a flat tag with a coloured picture pinned, tilted, to its upper left corner. The picture pokes out of the tag,
 * so the tag keeps `room` px free above it. Nothing moves. Every role maps its own status values onto the five kinds.
 */
export function StickerTag({ kind, label, size = 'sm', onDark = false }: StickerTagProps) {
  const look = (onDark ? ON_DARK : LIGHT)[kind];
  const dimension = SIZES[size];
  const Sticker = STICKERS[kind];

  return (
    <View style={{ alignSelf: 'flex-start', paddingTop: dimension.room }}>
      <View
        style={[
          styles.tag,
          {
            backgroundColor: look.background,
            borderColor: look.border,
            borderStyle: look.dashed ? 'dashed' : 'solid',
            borderRadius: dimension.radius,
            paddingVertical: dimension.paddingVertical,
            paddingRight: dimension.paddingRight,
            paddingLeft: dimension.paddingLeft,
          },
        ]}>
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            styles.sticker,
            {
              left: dimension.left,
              top: dimension.top,
              width: dimension.sticker,
              height: dimension.sticker,
            },
          ]}>
          <Svg width={dimension.sticker} height={dimension.sticker} viewBox="0 0 32 32">
            <Sticker />
          </Svg>
        </View>
        <ThemedText
          numberOfLines={1}
          style={{ flexShrink: 0, fontSize: dimension.fontSize, lineHeight: dimension.lineHeight, fontWeight: 600, color: look.text }}>
          {label}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  // Tilted about its left edge, with a hard 2 px shadow under it (no blur).
  sticker: {
    position: 'absolute',
    transformOrigin: 'left center',
    transform: [{ perspective: 120 }, { rotateY: '-24deg' }, { rotateZ: '-6deg' }],
    filter: [{ dropShadow: { offsetX: 0, offsetY: 2, standardDeviation: 0, color: 'rgba(43,42,94,0.18)' } }],
  },
});
