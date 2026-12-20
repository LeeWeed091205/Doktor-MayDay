import { Redirect, Stack } from 'expo-router';

import { usePatientGate } from '@/patient/logic/session-gate';

// P12 to P14 (tasks 6.6 to 6.8) sit outside the tab group so the tab bar is hidden on them; they share its gate.
export default function MyRecordsLayout() {
  const gate = usePatientGate();

  if (gate === 'checking') {
    return null;
  }
  if (gate === 'denied') {
    return <Redirect href="/welcome" />;
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}
