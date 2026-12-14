import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { Colors } from '@/shared/constants/theme';

export type BodySide = 'front' | 'back';

export const SIDE_LABELS: Record<BodySide, string> = { front: 'trước', back: 'sau' };

/** One tappable part: an SVG path in a 200 x 400 box and the point where its count badge sits. */
type Region = { label: string; d: string; cx: number; cy: number };

// Parts in a 200 x 400 box. Neighbouring parts share their edges exactly, so together they fill one human outline with no
// gaps; the outline is drawn once around the whole figure and the parts are told apart by thin lines, as on a body chart.
// Shapes on the viewer's left half are mirrored (x -> 200 - x) for the right half. Every pair in a path is "x y".
const NECK = 'M91 55 C95 57.5 105 57.5 109 55 L111 72 L89 72 Z';
const HEAD_TOP = 'M82 24 C84 14 91 8 100 8 C109 8 116 14 118 24 Z';
const HEAD_FACE = 'M82 24 L118 24 C119 27 120 30 120 32 C120 46 112 58 100 58 C88 58 80 46 80 32 C80 30 81 27 82 24 Z';
const CHEST_LEFT = 'M89 72 L100 72 L100 130 L69 130 C67 118 63 104 62 88 C66 78 76 74 89 72 Z';
const BELLY_UPPER = 'M69 130 L131 130 C132 140 134 150 135 158 L65 158 C66 150 68 140 69 130 Z';
const BELLY_LOWER = 'M65 158 L135 158 C137 168 139 178 141 188 L59 188 C61 178 63 168 65 158 Z';
const BUTTOCK_LEFT = 'M65 158 L100 158 L100 188 L59 188 C61 178 63 168 65 158 Z';
const UPPER_ARM_LEFT = 'M62 88 C52 90 47 98 46 110 L40 150 L53 152 L61 120 C63 110 62 98 62 88 Z';
const FOREARM_LEFT = 'M40 150 L53 152 L45 198 L33 196 Z';
const HAND_LEFT = 'M33 196 L45 198 C47 206 46 214 42 220 C38 224 32 222 30 216 C28 208 30 201 33 196 Z';
const THIGH_LEFT = 'M59 188 L99 188 L97 230 C96 244 95 258 94 272 L72 272 C68 258 63 240 61 222 C60 210 59 198 59 188 Z';
const SHIN_LEFT = 'M72 272 L94 272 C95 300 93 326 91 354 L80 354 C76 330 70 300 72 272 Z';
const FOOT_LEFT = 'M80 354 L91 354 L92 368 C92 374 88 378 82 378 L70 378 C64 378 64 372 70 368 L79 362 Z';
// Small parts inside the face and the trunk, drawn last so they get the tap. Arcs are not mirrored by `mirror`, so both
// eyelids are written out.
const EYELID_LEFT = 'M86 31 A6 3.5 0 1 0 98 31 A6 3.5 0 1 0 86 31 Z';
const EYELID_RIGHT = 'M102 31 A6 3.5 0 1 0 114 31 A6 3.5 0 1 0 102 31 Z';
const LIPS = 'M92 46 C96 43 104 43 108 46 C104 50 96 50 92 46 Z';
const GENITAL = 'M90 176 L110 176 C109 184 106 192 100 198 C94 192 91 184 90 176 Z';

function mirror(d: string): string {
  return d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x: string, y: string) => `${200 - Number(x)} ${y}`);
}

/**
 * Regions of one side. They follow the Lund–Browder body chart (head, neck, front and back of the trunk, buttocks,
 * genitals, upper arm, forearm, hand, thigh, leg, foot), with the trunk split further, and add the places of angioedema
 * that the chronic urticaria record of the project asks about (eyelids, lips). On the front the patient's right is on the
 * viewer's left; on the back it is the other way round, so the left/right labels swap.
 */
function regionsFor(side: BodySide): Region[] {
  const front = side === 'front';
  const viewerLeft = front ? 'phải' : 'trái';
  const viewerRight = front ? 'trái' : 'phải';
  // A part on the viewer's left and its mirror on the right, labelled with the patient's side.
  const pair = (name: string, d: string, cx: number, cy: number): Region[] => [
    { label: `${name} ${viewerLeft}`, d, cx, cy },
    { label: `${name} ${viewerRight}`, d: mirror(d), cx: 200 - cx, cy },
  ];
  return [
    { label: front ? 'Cổ' : 'Gáy', d: NECK, cx: 100, cy: 64 },
    { label: 'Đỉnh đầu', d: HEAD_TOP, cx: 100, cy: 17 },
    { label: front ? 'Mặt' : 'Sau đầu', d: HEAD_FACE, cx: 100, cy: front ? 39 : 40 },
    ...pair(front ? 'Ngực' : 'Lưng trên', CHEST_LEFT, 84, 102),
    { label: front ? 'Bụng trên' : 'Thắt lưng', d: BELLY_UPPER, cx: 100, cy: 144 },
    ...(front
      ? [{ label: 'Bụng dưới', d: BELLY_LOWER, cx: 100, cy: 166 }]
      : pair('Mông', BUTTOCK_LEFT, 82, 173)),
    ...pair('Cánh tay', UPPER_ARM_LEFT, 52, 118),
    ...pair('Cẳng tay', FOREARM_LEFT, 43, 174),
    ...pair(front ? 'Lòng bàn tay' : 'Mu bàn tay', HAND_LEFT, 38, 209),
    ...pair('Đùi', THIGH_LEFT, 79, 228),
    ...pair(front ? 'Cẳng chân' : 'Bắp chân', SHIN_LEFT, 83, 312),
    ...pair(front ? 'Mu bàn chân' : 'Gót chân', FOOT_LEFT, 80, 369),
    ...(front
      ? [
          { label: `Mí mắt ${viewerLeft}`, d: EYELID_LEFT, cx: 92, cy: 31 },
          { label: `Mí mắt ${viewerRight}`, d: EYELID_RIGHT, cx: 108, cy: 31 },
          { label: 'Môi', d: LIPS, cx: 100, cy: 46 },
          { label: 'Vùng sinh dục', d: GENITAL, cx: 100, cy: 186 },
        ]
      : []),
  ];
}

/** Region names of one side, for lists and tests. */
export function regionLabels(side: BodySide): string[] {
  return regionsFor(side).map((region) => region.label);
}

/** "Ngực phải (trước)": what the backend stores in `body_location`. */
export function bodyLocationName(label: string, side: BodySide): string {
  return `${label} (${SIDE_LABELS[side]})`;
}

/** Reads "Ngực phải (trước)" back into region and side; null when the text has another shape. */
export function parseBodyLocation(value: string): { label: string; side: BodySide } | null {
  const match = /^(.*) \((trước|sau)\)$/.exec(value);
  if (!match) return null;
  return { label: match[1], side: match[2] === 'trước' ? 'front' : 'back' };
}

type BodyMapProps = {
  side: BodySide;
  /** Region label to the number of locations already recorded there. */
  marked: Record<string, number>;
  onPressRegion: (regionLabel: string) => void;
  width?: number;
};

/**
 * Body chart: one outline of a person, split by thin lines into tappable parts; parts with locations are filled. Drawn in
 * two layers: every part with a thick stroke (only the outer edge stays visible), then every part filled with a thin stroke
 * (the fill covers the inner halves of the thick strokes, the thin stroke divides the parts). Only the second layer and the
 * count badges take taps.
 */
export function BodyMap({ side, marked, onPressRegion, width = 220 }: BodyMapProps) {
  const regions = useMemo(() => regionsFor(side), [side]);

  return (
    <View accessibilityLabel={`Hình cơ thể mặt ${SIDE_LABELS[side]}`} style={{ alignItems: 'center' }}>
      <Svg width={width} height={width * 2} viewBox="0 0 200 400">
        {regions.map((region) => (
          <Path key={region.label} d={region.d} fill={Colors.primarySoft} stroke={Colors.primary} strokeWidth={3} strokeLinejoin="round" />
        ))}
        {/* Nothing without a tap handler is drawn above this layer: react-native-svg lets a shape on top take the touch even
            with fill="none" or pointerEvents="none", which left the parts untappable. */}
        {regions.map((region) => (
          <Path
            key={region.label}
            d={region.d}
            fill={(marked[region.label] ?? 0) > 0 ? Colors.accent : Colors.primarySoft}
            stroke={Colors.primary}
            strokeOpacity={0.3}
            strokeWidth={0.8}
            strokeLinejoin="round"
            onPress={() => onPressRegion(region.label)}
          />
        ))}
        {regions.map((region) => {
          const count = marked[region.label] ?? 0;
          if (count === 0) return null;
          const press = () => onPressRegion(region.label);
          return (
            <G key={region.label}>
              <Circle cx={region.cx} cy={region.cy} r={7} fill={Colors.primary} onPress={press} />
              <SvgText
                x={region.cx}
                y={region.cy + 3.5}
                fontSize={9}
                fontWeight="bold"
                fill={Colors.onPrimary}
                textAnchor="middle"
                onPress={press}>
                {count}
              </SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}
