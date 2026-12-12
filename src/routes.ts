import type { Href } from 'expo-router';

/**
 * Every URL of the app in one place. The folders `(doctor)`, `(patient)`, `(auth)`, `(tabs)` add no prefix, so `(doctor)/(tabs)/patients.tsx`
 * is `/patients`; `admin/` is a real folder, so the admin URLs start with `/admin`.
 *
 * `satisfies Href` makes `tsc` fail when a screen is renamed or removed and the entry here is not changed with it
 * (the types come from `.expo/types/router.d.ts`; run `npx expo start` once after adding a route file).
 * Screens may keep writing a literal such as `router.push('/today')`; it is checked the same way. Use this file to look a URL up or to share one.
 */
export const Routes = {
  doctor: {
    login: '/login',
    forgotPassword: '/forgot-password',
    verifyCode: '/verify-code',
    newPassword: '/new-password',
    passwordChanged: '/password-changed',
    sessionExpired: '/session-expired',
    worklist: '/',
    patients: '/patients',
    notifications: '/notifications',
    profile: '/profile',
    accountNotifications: '/account/notifications',
    accountPassword: '/account/password',
    accountTemplates: '/account/templates',
    newPatient: '/patient/new',
    newRecord: '/record/new',
    patient: (id: string) => `/patient/${id}` as Href,
    patientLesions: (id: string) => `/patient/${id}/lesions` as Href,
    patientUas7: (id: string) => `/patient/${id}/uas7` as Href,
    notification: (id: string) => `/notification/${id}` as Href,
    workItem: (id: string) => `/worklist/${id}` as Href,
    workItemAccept: (id: string) => `/worklist/${id}/accept` as Href,
    workItemConflict: (id: string) => `/worklist/${id}/conflict` as Href,
    recordPhoto: (id: string, photoId: string) => `/record/${id}/photos/${photoId}` as Href,
    record: (id: string) => `/record/${id}` as Href,
    recordStep: (id: string, step: string) => `/record/${id}/${step}` as Href,
    recordPhotos: (id: string) => `/record/${id}/photos` as Href,
  },
  patient: {
    welcome: '/welcome',
    screening: '/screening',
    emergency: '/emergency',
    phoneLogin: '/phone-login',
    otp: '/otp',
    expired: '/patient-expired',
    accessDenied: '/access-denied',
    today: '/today',
    records: '/records',
    inbox: '/inbox',
    me: '/me',
    appointment: '/appointment',
    notificationSettings: '/notification-settings',
    diary: '/diary',
    diaryDay: '/diary/day',
    diaryAas7: '/diary/aas7',
    intake: (step: string) => `/intake/${step}` as Href,
    recordMap: '/record/map',
    recordStep: '/record/step',
    recordResult: '/record/result',
    recordDone: '/record/done',
    recordPhotos: '/record/photos',
  },
  admin: {
    login: '/admin/login',
    twoFactor: '/admin/two-factor',
    noPermission: '/admin/no-permission',
    overview: '/admin/overview',
    users: '/admin/users',
    templates: '/admin/templates',
    me: '/admin/me',
    newAccount: '/admin/accounts/new',
    importAccounts: '/admin/accounts/import',
    permissions: '/admin/accounts/permissions',
    account: (id: string) => `/admin/accounts/${id}` as Href,
    editAccount: (id: string) => `/admin/accounts/${id}/edit` as Href,
    pendingAccounts: '/admin/pending-accounts',
    patients: '/admin/patients',
    researchers: '/admin/researchers',
    // Folder indexes: the typed-routes file lists them as .../index, so they are cast rather than checked.
    roles: () => '/admin/roles' as Href,
    role: (id: string) => `/admin/roles/${id}` as Href,
    logs: () => '/admin/logs' as Href,
    logFilter: '/admin/logs/filter',
    logExport: '/admin/logs/export',
    logPii: '/admin/logs/pii',
    logEvent: (id: string) => `/admin/logs/event/${id}` as Href,
    quality: '/admin/quality',
    safety: '/admin/safety',
    cdss: '/admin/cdss',
    anomalies: '/admin/anomalies',
  },
} as const;

type StaticRoutes<T> = {
  [K in keyof T]: T[K] extends string ? T[K] : T[K] extends object ? StaticRoutes<T[K]> : never;
}[keyof T];

/** Compile-time check: every fixed URL above is a route that exists. */
export const _checked: readonly Href[] = [] as StaticRoutes<typeof Routes>[];
