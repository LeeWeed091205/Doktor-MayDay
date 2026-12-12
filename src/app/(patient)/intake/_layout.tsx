import { Stack } from 'expo-router';

import { IntakeDraftProvider } from '@/patient/logic/intake-draft';

// The intake screens (BN-10 onwards) share one draft of the patient's answers.
export default function IntakeLayout() {
  return (
    <IntakeDraftProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </IntakeDraftProvider>
  );
}
