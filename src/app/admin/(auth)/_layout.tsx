import { Stack } from 'expo-router';

// Admin sign-in: AD-01 and the 2FA code. No gate here.
// ASSUMPTION: an admin who is already signed in is not moved off `/admin/login`, so a stale gate cannot trap a user after sign-out.
export default function AdminAuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
