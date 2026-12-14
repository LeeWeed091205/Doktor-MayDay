import { Redirect, Stack } from 'expo-router';

import { useNurseGate } from '@/nurse/logic/session-gate';

// Gate of the nurse app: without a nurse session (none, or another role's one) it goes to the sign-in.
// The detail screens live in this group but outside `(main)`, so the tab bar is hidden on them.
export default function NurseAppLayout() {
  const gate = useNurseGate();

  if (gate === 'checking') {
    return null;
  }
  if (gate === 'denied') {
    return <Redirect href="/login" />;
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}
