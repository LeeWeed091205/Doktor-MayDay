import { UnifiedLogin } from '@/shared/components/auth/unified-login';

/** BN-05: patient sign-in with a phone number, opened on the patient tab. The doctor tab is the same screen (see `UnifiedLogin`). */
export default function PhoneLoginScreen() {
  return <UnifiedLogin initialRole="patient" />;
}
