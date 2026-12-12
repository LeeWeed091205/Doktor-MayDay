import { Redirect, Stack } from 'expo-router';

import { useAdminGate } from '@/admin/logic/session-gate';

// Gate of the admin app: without an admin session (none, or a doctor or patient one) it goes to AD-01.
// The detail screens of later plans live in this group but outside `(main)`, so the tab bar is hidden on them.
export default function AdminAppLayout() {
  const gate = useAdminGate();

  if (gate === 'checking') {
    return null;
  }
  if (gate === 'denied') {
    return <Redirect href="/admin/login" />;
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}
