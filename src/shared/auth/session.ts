import * as SecureStore from 'expo-secure-store';

export type SessionRole = 'doctor' | 'patient' | 'admin' | 'nurse';

export type Session = {
  token: string;
  doctorName: string;
  /** Absent in sessions saved before roles existed: those are doctor sessions. */
  role?: SessionRole;
  /** Set for patient sessions. `doctorName` stays as the field every session has (empty for a patient). */
  patientName?: string;
  /** Set for admin sessions. `doctorName` stays as the field every session has (empty for an admin). */
  adminName?: string;
  /** Set for nurse sessions. `doctorName` stays as the field every session has (empty for a nurse). */
  nurseName?: string;
};

/** True only for a session whose role is the nurse one (the backend role `dieu_duong`). */
export function isNurseSession(session: Session | null): session is Session {
  return session !== null && session.role === 'nurse';
}

/** True for a doctor session, including one saved before `role` existed. */
export function isDoctorSession(session: Session | null): session is Session {
  return session !== null && (session.role ?? 'doctor') === 'doctor';
}

/** True only for a session created by the patient sign-in (a doctor session, with or without `role`, is not). */
export function isPatientSession(session: Session | null): session is Session {
  return session !== null && session.role === 'patient';
}

/** True only for a session created by the admin sign-in (a doctor session, with or without `role`, is not). */
export function isAdminSession(session: Session | null): session is Session {
  return session !== null && session.role === 'admin';
}

// SecureStore keys may only contain alphanumerics, ".", "-" and "_".
const SESSION_KEY = 'doctor.session';

// The session of the current app run, whether or not "remember me" persisted it.
let currentSession: Session | null = null;

export function getCurrentSession(): Session | null {
  return currentSession;
}

/** Keeps the session in memory; also writes it to SecureStore when `persist` is true. */
export async function saveSession(session: Session, persist: boolean): Promise<void> {
  currentSession = session;
  if (!persist) {
    return;
  }
  try {
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
  } catch {
    // SecureStore is unavailable (for example on web): the session stays memory-only.
  }
}

/** Reads the persisted session, or null when none is stored or the store is unavailable. */
export async function loadSession(): Promise<Session | null> {
  try {
    const raw = await SecureStore.getItemAsync(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  currentSession = null;
  try {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  } catch {
    // Nothing persisted to clear.
  }
}
