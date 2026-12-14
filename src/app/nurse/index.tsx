import { Redirect } from 'expo-router';

import { Routes } from '@/routes';

// The gate of `(app)` sends a visitor without a nurse session on to the sign-in.
export default function NurseIndex() {
  return <Redirect href={Routes.nurse.records()} />;
}
