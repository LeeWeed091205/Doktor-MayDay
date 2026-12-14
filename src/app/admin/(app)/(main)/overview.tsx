import { Redirect } from 'expo-router';

// The backend has no overview API, so AD-10 was removed. The admin sign-in still lands on /admin/overview (the sign-in is not
// ours to change), so this route forwards to the first screen that has real data.
export default function AdminOverviewRedirect() {
  return <Redirect href="/admin/users" />;
}
