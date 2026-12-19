import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type NotificationStickerKind = 'cal' | 'lab' | 'photo' | 'chart' | 'done' | 'lock';

/** The six pictures (viewBox 0 0 32 32), drawn as in the design. */
export const STICKERS: Record<NotificationStickerKind, () => ReactElement> = {
  cal: () => (
    <>
      <Rect x={3} y={6} width={26} height={23} rx={4} fill="#fff" stroke="#4B3BB5" strokeWidth={2} />
      <Path d="M3 10a4 4 0 0 1 4-4h18a4 4 0 0 1 4 4v3H3Z" fill="#4B3BB5" />
      <Rect x={9} y={2.5} width={3.5} height={7} rx={1.75} fill="#F26B3A" />
      <Rect x={19.5} y={2.5} width={3.5} height={7} rx={1.75} fill="#F26B3A" />
      <Rect x={8} y={17} width={5} height={4} rx={1} fill="#DED8FF" />
      <Rect x={14.5} y={17} width={5} height={4} rx={1} fill="#F26B3A" />
      <Rect x={21} y={17} width={4} height={4} rx={1} fill="#DED8FF" />
      <Rect x={8} y={23} width={5} height={3} rx={1} fill="#DED8FF" />
    </>
  ),
  lab: () => (
    <>
      <Path
        d="M12 3h8v9l7.5 13a3 3 0 0 1-2.6 4.5H7.1A3 3 0 0 1 4.5 25L12 12Z"
        fill="#fff"
        stroke="#2B2A5E"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path d="M8.6 19h14.8l3 5.4a2 2 0 0 1-1.7 3H7.3a2 2 0 0 1-1.7-3Z" fill="#F26B3A" />
      <Circle cx={13} cy={23} r={1.6} fill="#fff" opacity={0.8} />
      <Circle cx={18.5} cy={21.5} r={1.1} fill="#fff" opacity={0.8} />
      <Rect x={10.5} y={1.5} width={11} height={3.5} rx={1.75} fill="#4B3BB5" />
    </>
  ),
  photo: () => (
    <>
      <Rect x={2.5} y={5.5} width={25} height={21} rx={4} fill="#FFF1EA" stroke="#B4441A" strokeWidth={2} />
      <Path d="M3.5 24l7-8 6 6 4-4 6 6v1.5a2 2 0 0 1-2 2h-19a2 2 0 0 1-2-2Z" fill="#F26B3A" />
      <Circle cx={20.5} cy={12} r={3} fill="#4B3BB5" />
      <Circle cx={26} cy={25} r={5.5} fill="#4B3BB5" stroke="#fff" strokeWidth={1.8} />
      <Path d="M26 22.3v5.4M23.3 25h5.4" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" />
    </>
  ),
  chart: () => (
    <>
      <Rect x={3} y={3} width={26} height={26} rx={6} fill="#4B3BB5" />
      <Rect x={8} y={17} width={4} height={7} rx={1} fill="#C9C0FF" />
      <Rect x={14} y={12} width={4} height={12} rx={1} fill="#F26B3A" />
      <Rect x={20} y={8} width={4} height={16} rx={1} fill="#fff" />
      <Path d="M6.5 25.5h19" stroke="#C9C0FF" strokeWidth={1.5} strokeLinecap="round" />
    </>
  ),
  done: () => (
    <>
      <Rect x={4} y={5} width={20} height={24} rx={3} fill="#fff" stroke="#4B3BB5" strokeWidth={2} />
      <Rect x={8} y={11} width={12} height={2} rx={1} fill="#C9C0EE" />
      <Rect x={8} y={16} width={9} height={2} rx={1} fill="#C9C0EE" />
      <Circle cx={23} cy={22} r={7} fill="#4B3BB5" stroke="#fff" strokeWidth={1.8} />
      <Path
        d="M19.8 22.2l2.2 2.2 4.2-4.4"
        stroke="#fff"
        strokeWidth={2.2}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M27 2l.9 2.2 2.2.9-2.2.9L27 8.2l-.9-2.2-2.2-.9 2.2-.9Z" fill="#F26B3A" />
    </>
  ),
  lock: () => (
    <>
      <Path d="M10 14v-4a6 6 0 0 1 12 0v4" stroke="#2B2A5E" strokeWidth={3} fill="none" />
      <Rect x={5} y={13} width={22} height={16} rx={4} fill="#F26B3A" />
      <Rect x={5} y={13} width={22} height={4} rx={2} fill="#FF9A73" />
      <Circle cx={16} cy={21} r={2.5} fill="#2B2A5E" />
      <Rect x={15} y={22} width={2} height={4} rx={1} fill="#2B2A5E" />
    </>
  ),
};

/**
 * The backend sends three types (`appointment | lab_result | general`); the other four pictures are ready for types it
 * may add. A type that is not listed falls back to the calendar.
 */
const KIND_OF_TYPE: Record<string, NotificationStickerKind> = {
  appointment: 'cal',
  lab_result: 'lab',
};

export function stickerKind(type: string | null | undefined): NotificationStickerKind {
  return KIND_OF_TYPE[type ?? ''] ?? 'cal';
}

/**
 * A 40 px tile with the picture of the notification type, tilted like the status stickers of the record list. Read
 * notifications are drawn paler.
 */
export function NotificationSticker({ kind, read = false }: { kind: NotificationStickerKind; read?: boolean }) {
  const Picture = STICKERS[kind];
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.tile, read && styles.read]}>
      <Svg viewBox="0 0 32 32" width={40} height={40}>
        <Picture />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: 40,
    height: 40,
    transformOrigin: 'left center',
    transform: [{ perspective: 140 }, { rotateY: '-22deg' }, { rotateZ: '-5deg' }],
    filter: [{ dropShadow: { offsetX: 0, offsetY: 2, standardDeviation: 0, color: 'rgba(43,42,94,0.18)' } }],
  },
  // `saturate(.75)` of the design, with the drop shadow kept.
  read: {
    filter: [
      { saturate: 0.75 },
      { dropShadow: { offsetX: 0, offsetY: 2, standardDeviation: 0, color: 'rgba(43,42,94,0.18)' } },
    ],
  },
});
