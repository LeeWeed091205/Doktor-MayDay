import { PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display/600SemiBold';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { Roboto_400Regular } from '@expo-google-fonts/roboto/400Regular';
import { Roboto_500Medium } from '@expo-google-fonts/roboto/500Medium';
import { Roboto_700Bold } from '@expo-google-fonts/roboto/700Bold';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { FontFamily } from '@/shared/constants/theme';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  // All faces of a family must be declared in one useFonts call.
  const [fontsLoaded, fontError] = useFonts([
    {
      fontFamily: FontFamily.heading,
      fontDefinitions: [
        { path: PlayfairDisplay_600SemiBold, weight: 600 },
        { path: PlayfairDisplay_700Bold, weight: 700 },
      ],
    },
    {
      fontFamily: FontFamily.body,
      fontDefinitions: [
        { path: Roboto_400Regular, weight: 400 },
        { path: Roboto_500Medium, weight: 500 },
        // Roboto has no 600: the design's 600 text renders in the Bold face, so the same file serves both weights.
        { path: Roboto_700Bold, weight: 600 },
        { path: Roboto_700Bold, weight: 700 },
      ],
    },
  ]);

  // Hide the native splash (held by preventAutoHideAsync above) as soon as fonts are ready, so no frame renders in a fallback font.
  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  // Fail loudly instead of silently falling back to the system font.
  if (fontError) {
    throw fontError;
  }

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ThemeProvider value={DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}
