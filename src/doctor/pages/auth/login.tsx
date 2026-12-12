import { UnifiedLogin } from '@/shared/components/auth/unified-login';

/** Sign-in, opened on the doctor tab. The patient tab is the same screen (see `UnifiedLogin`). */
export default function LoginScreen() {
  return <UnifiedLogin initialRole="doctor" />;
}
