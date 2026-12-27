import { PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display/600SemiBold';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { Roboto_400Regular } from '@expo-google-fonts/roboto/400Regular';
import { Roboto_500Medium } from '@expo-google-fonts/roboto/500Medium';
import { Roboto_700Bold } from '@expo-google-fonts/roboto/700Bold';
import { useFonts } from 'expo-font';
import { DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { setSessionExpiredHandler } from '@/shared/api/client';
import { getCurrentSession, isAdminSession, isPatientSession } from '@/shared/auth/session';
import { DialogHost } from '@/shared/components/ui/dialog';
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

  // When the backend rejects the token (code 1002 or a bare 401), open the expired screen of the signed-in role.
  // Each screen clears the session and leads back to its own sign-in.
  useEffect(() => {
    // `reason` tells the screen whether the account signed in on another device (one session per account).
    setSessionExpiredHandler((reason) => {
      const session = getCurrentSession();
      if (isAdminSession(session)) {
        router.replace({ pathname: '/admin/session-expired', params: { reason } });
      } else if (isPatientSession(session)) {
        router.replace({ pathname: '/patient-expired', params: { reason } });
      } else {
        router.replace({ pathname: '/session-expired', params: { reason } });
      }
    });
    return () => setSessionExpiredHandler(null);
  }, []);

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
      <DialogHost />
    </ThemeProvider>
  );
}
