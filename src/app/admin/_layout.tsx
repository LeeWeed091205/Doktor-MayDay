import { Stack } from 'expo-router';

// The admin app lives under the real folder `admin/` so its URLs (`/admin/...`) do not collide with the doctor and patient
// routes (`/me`, `/login`). `(auth)` is the sign-in without a gate, `(app)` is gated by an admin session.
export default function AdminLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
