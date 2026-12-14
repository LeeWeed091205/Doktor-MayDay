import { Redirect, Stack } from 'expo-router';

import { usePatientGate } from '@/patient/logic/session-gate';

// The lesion screens (task 4.1) sit outside the tab group so the tab bar is hidden on them; they share its gate.
export default function LesionsLayout() {
  const gate = usePatientGate();

  if (gate === 'checking') {
    return null;
  }
  if (gate === 'denied') {
    return <Redirect href="/welcome" />;
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}
