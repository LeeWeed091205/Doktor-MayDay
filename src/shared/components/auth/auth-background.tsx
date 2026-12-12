import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, Gradients } from '@/shared/constants/theme';

type AuthBackgroundProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Page background of the design (`--scr-bg`) over white. Screens handle safe areas themselves. */
export function AuthBackground({ children, style }: AuthBackgroundProps) {
  return (
    <LinearGradient
      colors={[...Gradients.screen.colors] as [string, string, ...string[]]}
      locations={[...Gradients.screen.locations] as [number, number, ...number[]]}
      style={[styles.fill, style]}>
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
