import { Stack } from 'expo-router';

// The nurse app lives under the real folder `nurse/` so its URLs (`/nurse/...`) do not collide with the other roles' routes.
// `(app)` is gated by a nurse session. There is no nurse sign-in screen of its own: signing in is the work of the auth owner.
export default function NurseLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
