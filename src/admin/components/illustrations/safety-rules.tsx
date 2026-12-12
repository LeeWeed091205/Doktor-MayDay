/**
 * Converted by hand to react-native-svg from the design file uploads/safety-rules.svg (xmlns, data-dc-tpl and the c2pa
 * metadata removed, props reduced to size/style). The shapes are not edited.
 * Colors inside the shapes come from the design artwork, so they are the only hex values outside theme.ts.
 */
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

interface IllustrationProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function SafetyRulesIllustration({ size = 240, style }: IllustrationProps) {
  return (
    <Svg viewBox="0 0 240 240" width={size} height={size} style={style}>
      <Ellipse cx={120} cy={208} rx={64} ry={6} fill="#2B2A5E" opacity={0.1} />
      <Rect x={52} y={42} width={104} height={156} rx={10} fill="#FFFFFF" stroke="#E4E7FB" strokeWidth={2} />
      <Rect x={80} y={34} width={48} height={16} rx={5} fill="#2B2A5E" />
      <Circle cx={72} cy={78} r={7} fill="#3CC8D8" />
      <Path d="M68.5 78 l2.5 2.5 l5 -5" stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Rect x={86} y={75} width={52} height={5} rx={2.5} fill="#D7DAF5" />
      <Circle cx={72} cy={104} r={7} fill="#3CC8D8" />
      <Path d="M68.5 104 l2.5 2.5 l5 -5" stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Rect x={86} y={101} width={44} height={5} rx={2.5} fill="#D7DAF5" />
      <Circle cx={72} cy={130} r={7} fill="#3CC8D8" />
      <Path d="M68.5 130 l2.5 2.5 l5 -5" stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Rect x={86} y={127} width={50} height={5} rx={2.5} fill="#D7DAF5" />
      <Circle cx={72} cy={156} r={7} fill="#FFB26B" />
      <Rect x={71} y={152} width={2} height={5} rx={1} fill="#fff" />
      <Circle cx={72} cy={160} r={1.2} fill="#fff" />
      <Rect x={86} y={153} width={38} height={5} rx={2.5} fill="#D7DAF5" />
      <Path d="M170 104 L204 117 V146 Q204 176 170 192 Q136 176 136 146 V117Z" fill="#5B3FD9" stroke="#F4F5FF" strokeWidth={5} />
      <Path d="M170 106 L202 118 V146 Q202 174 170 189Z" fill="#4A33C0" />
      <Rect x={165} y={130} width={10} height={34} rx={2} fill="#FFFFFF" />
      <Rect x={153} y={142} width={34} height={10} rx={2} fill="#FFFFFF" />
    </Svg>
  );
}
