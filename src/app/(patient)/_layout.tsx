import { Stack } from 'expo-router';

// The patient screens live in this group: BN-00 to BN-08 and the intake steps. Same plain Stack as the auth group.
export default function PatientLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
