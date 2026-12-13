import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard } from 'react-native';

import { AuthError, login } from '@/doctor/api/auth';
import { ApiError } from '@/shared/api/client';
import { saveSession } from '@/shared/auth/session';
import { LoginErrorLayout, type LoginFailure } from '@/shared/components/auth/login-error-layout';
import { DoctorLoginBody } from '@/shared/components/auth/login-landing';
import { LoginShell } from '@/shared/components/auth/login-shell';
import type { Role } from '@/shared/components/auth/role-tabs';
import { PatientLoginBody } from '@/patient/components/patient-login-body';

function toFailure(error: unknown): LoginFailure {
  if (error instanceof AuthError) {
    if (error.kind === 'locked') return { kind: 'locked' };
    if (error.kind === 'wrong_role') return { kind: 'wrong_role' };
    return { kind: 'invalid_credentials', attemptsLeft: error.attemptsLeft };
  }
  // ApiError without a status means the request never reached the server.
  if (error instanceof ApiError && error.status === undefined) {
    return { kind: 'offline' };
  }
  return { kind: 'unknown' };
}

/**
 * The one sign-in screen for both roles. `/login` opens it on the doctor tab, `/phone-login` on the patient tab; the tab is
 * state, so switching it keeps the screen and swaps the figure and the fields. The doctor's failure states (BS-01b) keep their
 * own layout, as before.
 */
export function UnifiedLogin({ initialRole }: { initialRole: Role }) {
  const router = useRouter();
  const [role, setRole] = useState<Role>(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Checked by default, as in the design. Needs designer/BA confirmation: it persists the session on this device.
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<LoginFailure | null>(null);
  const [passwordRevealed, setPasswordRevealed] = useState(false);
  // True when the keyboard was open at submit: the layout switch remounts the fields and would close it.
  const [focusPassword, setFocusPassword] = useState(false);

  const canSubmit = email.trim().length > 0 && password.length > 0;

  async function handleSubmit() {
    // The previous failure stays on screen while retrying, so the layout does not flip back to BS-01 mid-request.
    setFocusPassword(Keyboard.isVisible());
    setLoading(true);
    try {
      const session = await login(email, password);
      await saveSession(session, remember);
      router.replace('/');
    } catch (error) {
      setFailure(toFailure(error));
    } finally {
      setLoading(false);
    }
  }

  function changeRole(next: Role) {
    // A doctor failure belongs to the doctor tab; leaving it clears the failure layout.
    setFailure(null);
    setRole(next);
  }

  const form = {
    email,
    password,
    remember,
    loading,
    canSubmit,
    passwordRevealed,
    onChangePasswordRevealed: setPasswordRevealed,
    focusPassword,
    onChangeEmail: setEmail,
    onChangePassword: setPassword,
    onChangeRemember: setRemember,
    onSubmit: handleSubmit,
    onForgot: () => router.push('/forgot-password'),
    onChangeRole: changeRole,
  };

  if (role === 'doctor' && failure) {
    return <LoginErrorLayout failure={failure} {...form} />;
  }

  return (
    <LoginShell role={role} onChangeRole={changeRole}>
      {role === 'doctor' ? <DoctorLoginBody {...form} /> : <PatientLoginBody />}
    </LoginShell>
  );
}
