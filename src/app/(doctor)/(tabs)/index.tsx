import { Redirect } from 'expo-router';

// The backend has no worklist API, so BS-10 was removed. The doctor sign-in still lands on "/" (the sign-in is not ours to
// change), so this route forwards to the first tab that has real data.
export default function DoctorHomeRedirect() {
  return <Redirect href="/patients" />;
}
