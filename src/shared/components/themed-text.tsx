import { Platform, StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { Colors, FontFamily, Fonts, ThemeColor } from '@/shared/constants/theme';
import { useTheme } from '@/shared/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const flat = StyleSheet.flatten([{ color: theme[themeColor ?? 'text'] }, styles[type], style]) as TextStyle | undefined;

  // Roboto has no 600 face: _layout.tsx registers the Bold file under 600 as well, but on Android a label set in 600 was measured
  // narrower than it is drawn, so its last word wrapped to a hidden second line ("Đang xử lý" showed as "Đang xử"). 700 is the
  // face that is registered for real, so body text asks for it directly. Playfair (headings) has a real 600 and keeps it.
  const asksSemiBold = flat?.fontFamily !== FontFamily.heading && Number(flat?.fontWeight) === 600;

  return <Text style={asksSemiBold ? [flat, BOLD] : flat} {...rest} />;
}

const BOLD: TextStyle = { fontWeight: 700 };

const styles = StyleSheet.create({
  small: {
    fontFamily: FontFamily.body,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  smallBold: {
    fontFamily: FontFamily.body,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 700,
  },
  default: {
    fontFamily: FontFamily.body,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 500,
  },
  title: {
    fontFamily: FontFamily.heading,
    fontSize: 48,
    fontWeight: 700,
    lineHeight: 52,
  },
  subtitle: {
    fontFamily: FontFamily.heading,
    fontSize: 32,
    lineHeight: 44,
    fontWeight: 600,
  },
  link: {
    fontFamily: FontFamily.body,
    lineHeight: 30,
    fontSize: 14,
  },
  linkPrimary: {
    fontFamily: FontFamily.body,
    lineHeight: 30,
    fontSize: 14,
    color: Colors.primary,
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 12,
  },
});
