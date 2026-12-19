/**
 * Converted by hand from the design file notification-empty.svg (xmlns and data-dc-tpl attributes removed, props
 * reduced to size/style). The paths are not edited. Colours inside the paths come from the design artwork, so they are
 * the only hex values outside theme.ts. Shown when a notification inbox has nothing to list.
 */
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

interface IllustrationProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function NotificationEmptyIllustration({ size = 200, style }: IllustrationProps) {
  return (
    <Svg viewBox="0 0 240 240" width={size} height={size} style={style}>
      <Circle cx={120} cy={120} r={88} fill="#868DEB" />
      <Ellipse cx={120} cy={204} rx={76} ry={6} fill="#2B2A5E" opacity={0.18} />
      <Path d="M56 130 L76 86 Q78 82 84 82 H156 Q162 82 164 86 L184 130Z" fill="#E4E7FB" />
      <Path d="M98 108 h44" stroke="#C9CEF0" strokeWidth={4} strokeDasharray="6 7" strokeLinecap="round" />
      <Path
        d="M50 130 L72 82 Q74 76 82 76 H158 Q166 76 168 82 L190 130"
        stroke="#FFFFFF"
        strokeWidth={6}
        fill="none"
        strokeLinejoin="round"
      />
      <Path d="M50 130 H94 Q98 150 120 150 Q142 150 146 130 H190 V184 Q190 196 178 196 H62 Q50 196 50 184Z" fill="#FFFFFF" />
      <Path d="M146 130 H190 V184 Q190 196 178 196 H120 V150 Q142 150 146 130Z" fill="#F4F5FF" />
      <Rect x={66} y={172} width={108} height={6} rx={3} fill="#E4E7FB" />
      <Circle cx={176} cy={64} r={28} fill="#5B3FD9" stroke="#868DEB" strokeWidth={5} />
      <Circle cx={176} cy={45} r={3} fill="#FFFFFF" />
      <Path d="M162 76 h28 l-5 -7 v-11 q0 -12 -9 -14 q-9 2 -9 14 v11Z" fill="#FFFFFF" />
      <Circle cx={176} cy={80} r={4} fill="#FFFFFF" />
      <Path d="M60 52 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3Z" fill="#FFFFFF" opacity={0.85} />
      <Circle cx={86} cy={48} r={3} fill="#FFFFFF" opacity={0.6} />
      <Circle cx={204} cy={116} r={3.5} fill="#FFFFFF" opacity={0.6} />
    </Svg>
  );
}
