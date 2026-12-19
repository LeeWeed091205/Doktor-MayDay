import type { ReactElement } from 'react';
import { Circle, G, Path, Rect } from 'react-native-svg';

export type StickerKind = 'draft' | 'pending' | 'doing' | 'done' | 'cancel';

/**
 * The coloured pictures pinned, tilted, to the corner of the status tags (viewBox 0 0 32 32): a draft sheet with a pencil,
 * an hourglass, a pulse in a purple disc, a tick with a spark and a cancelled sheet with a red cross. Only the shapes: the
 * tag draws the `Svg` around them. Their colours are the picture's own and do not change with the tag.
 */
export const STICKERS: Record<StickerKind, () => ReactElement> = {
  draft: () => (
    <>
      <Rect x={5} y={3} width={18} height={24} rx={3} fill="#fff" stroke="#C9C0EE" strokeWidth={1.5} />
      <Rect x={9} y={9} width={10} height={2} rx={1} fill="#C9C0EE" />
      <Rect x={9} y={14} width={8} height={2} rx={1} fill="#C9C0EE" />
      <G rotation={40} origin="21, 20">
        <Rect x={18} y={8} width={6} height={17} rx={1.5} fill="#F26B3A" />
        <Rect x={18} y={8} width={6} height={4} rx={1.5} fill="#2B2A5E" />
        <Path d="M18 25 L21 30 L24 25Z" fill="#F5D7C4" />
      </G>
    </>
  ),
  pending: () => (
    <>
      <Path d="M9 7h14c0 6-5 7-5 9s5 3 5 9H9c0-6 5-7 5-9s-5-3-5-9Z" fill="#FFF1EA" stroke="#2B2A5E" strokeWidth={1.5} />
      <Path d="M11.5 9h9c-.6 3-4.5 4.2-4.5 5.6C16 13.2 12.1 12 11.5 9Z" fill="#F26B3A" />
      <Rect x={15.3} y={15} width={1.4} height={5.5} fill="#F26B3A" />
      <Path d="M11 25c.6-3 3-4 5-4s4.4 1 5 4Z" fill="#F26B3A" />
      <Rect x={7} y={3} width={18} height={4.5} rx={2} fill="#2B2A5E" />
      <Rect x={7} y={24.5} width={18} height={4.5} rx={2} fill="#2B2A5E" />
    </>
  ),
  doing: () => (
    <>
      <Circle cx={16} cy={16} r={14} fill="#4B3BB5" />
      <Path d="M16 5 A11 11 0 0 1 27 16" stroke="#F26B3A" strokeWidth={3.2} fill="none" strokeLinecap="round" />
      <Path
        d="M7 17h4l2-5 3 9 2-6 1.5 2H25"
        stroke="#fff"
        strokeWidth={2.2}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  done: () => (
    <>
      <Circle cx={14} cy={17} r={13} fill="#4B3BB5" />
      <Path d="M8 17.5l4 4 8-8.5" stroke="#fff" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M26 1.5l1.3 3.2 3.2 1.3-3.2 1.3L26 10.5l-1.3-3.2-3.2-1.3 3.2-1.3Z" fill="#F26B3A" />
    </>
  ),
  cancel: () => (
    <>
      <Rect x={4} y={4} width={18} height={23} rx={3} fill="#F3F2F6" stroke="#BDB9CC" strokeWidth={1.5} />
      <Rect x={8} y={10} width={10} height={2} rx={1} fill="#BDB9CC" />
      <Rect x={8} y={15} width={7} height={2} rx={1} fill="#BDB9CC" />
      <Circle cx={22} cy={21} r={8} fill="#FF5A5F" stroke="#fff" strokeWidth={2} />
      <Path d="M19 18l6 6M25 18l-6 6" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" />
    </>
  ),
};
