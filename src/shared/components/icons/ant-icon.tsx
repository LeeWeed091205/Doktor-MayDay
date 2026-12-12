import Svg, { Path } from 'react-native-svg';

import { ANT_ICON_PATHS, type AntIconName } from '@/shared/components/icons/ant-icon-paths';

import { Colors } from '@/shared/constants/theme';

interface AntIconProps {
  name: AntIconName;
  size?: number;
  color?: string;
}

/** Draws an Ant Design icon from its original paths (see ant-icon-paths.ts). Decorative: hidden from screen readers. */
export function AntIcon({ name, size = 16, color = Colors.text }: AntIconProps) {
  const icon = ANT_ICON_PATHS[name];
  return (
    <Svg
      width={size}
      height={size}
      viewBox={icon.viewBox}
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      {icon.paths.map((d) => (
        <Path key={d} d={d} fill={color} />
      ))}
    </Svg>
  );
}
