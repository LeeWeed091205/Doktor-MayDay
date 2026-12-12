import { Redirect } from 'expo-router';

// The gate of `(app)` sends a visitor without an admin session on to `/admin/login`.
export default function AdminIndex() {
  return <Redirect href="/admin/overview" />;
}
