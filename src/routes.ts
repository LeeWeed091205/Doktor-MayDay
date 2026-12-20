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
    // "/" is the tab that only redirects to /patients (the backend has no worklist API; the sign-in still lands on "/").
    worklist: '/',
    patients: '/patients',
    notifications: '/notifications',
    profile: '/profile',
    accountNotifications: '/account/notifications',
    accountPassword: '/account/password',
    accountTemplates: '/account/templates',
    // Cast until a Metro run regenerates the typed routes.
    accountCatalogs: () => '/account/catalogs' as Href,
    // Shared profile screens (window navigation C1). Cast until a Metro run regenerates the typed routes.
    accountPerson: () => '/account/person' as Href,
    accountEmployee: () => '/account/employee' as Href,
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
    /** D2 and D3, the medical record screens shown with the backend (docs/tasks/3-bac-si-ho-so.md). */
    newMedicalRecord: '/medical-record/new',
    /**
     * D3. `patientName` is shown until the record loads, and after it: the backend's record detail has no patient name
     * (BE-10). Pass it when it is known.
     */
    medicalRecord: (id: string, patientName?: string) =>
      (patientName
        ? `/medical-record/${id}?name=${encodeURIComponent(patientName)}`
        : `/medical-record/${id}`) as Href,
    /** D4; `section` is the part to open first (a RecordSectionKey of src/doctor/api/medical-records.ts). */
    medicalRecordClinical: (id: string, section?: string) =>
      (section ? `/medical-record/${id}/clinical?section=${section}` : `/medical-record/${id}/clinical`) as Href,
    /** D5 "Tạo phiên khám" of a record (task 3.5). */
    newExam: (recordId: string) => `/medical-record/${recordId}/exams/new` as Href,
    /** D6, one exam session of a record (task 3.5); its parts D6a–D6g hang under it. */
    exam: (recordId: string, examId: string) => `/medical-record/${recordId}/exams/${examId}` as Href,
    /** D6a–D6c of an exam (task 3.6). */
    examClinical: (recordId: string, examId: string) => `/medical-record/${recordId}/exams/${examId}/clinical` as Href,
    examVitals: (recordId: string, examId: string) => `/medical-record/${recordId}/exams/${examId}/vitals` as Href,
    examLesions: (recordId: string, examId: string) => `/medical-record/${recordId}/exams/${examId}/lesions` as Href,
    /** D6e–D6g of an exam (task 3.7). */
    examActivity: (recordId: string, examId: string) => `/medical-record/${recordId}/exams/${examId}/activity` as Href,
    examLabs: (recordId: string, examId: string) => `/medical-record/${recordId}/exams/${examId}/labs` as Href,
    examStimulation: (recordId: string, examId: string) => `/medical-record/${recordId}/exams/${examId}/stimulation` as Href,
    examPrescriptions: (recordId: string, examId: string) => `/medical-record/${recordId}/exams/${examId}/prescriptions` as Href,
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
    // Shared profile screens (window navigation C1). Cast until a Metro run regenerates the typed routes.
    myPerson: () => '/my-profile/person' as Href,
    myMedical: () => '/my-profile/medical' as Href,
    // Task 6.2. Not /account/password: the doctor already owns that URL. Cast until a Metro run regenerates the typed routes.
    myPassword: () => '/my-profile/password' as Href,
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
    // P12 to P14, the patient's own records with the backend (tasks 6.6 to 6.8). Cast until a Metro run regenerates the typed routes.
    myRecord: (id: string) => `/my-records/${id}` as Href,
    myExam: (recordId: string, examId: string) => `/my-records/${recordId}/exams/${examId}` as Href,
    myPrescriptions: (recordId: string) => `/my-records/${recordId}/prescriptions` as Href,
  },
  admin: {
    login: '/admin/login',
    twoFactor: '/admin/two-factor',
    noPermission: '/admin/no-permission',
    overview: '/admin/overview',
    users: '/admin/users',
    templates: '/admin/templates',
    me: '/admin/me',
    devices: '/admin/devices',
    security: '/admin/security',
    profilePerson: () => '/admin/profile/person' as Href,
    profileEmployee: () => '/admin/profile/employee' as Href,
    // Task 6.12. Casts until a Metro run regenerates the typed routes.
    password: () => '/admin/password' as Href,
    /** The doctor's "Đã đổi mật khẩu" screen, leading to the admin sign-in instead of /login. */
    passwordChanged: () => '/password-changed?role=admin' as Href,
    sessionExpired: '/admin/session-expired',
    newAccount: '/admin/accounts/new',
    importAccounts: '/admin/accounts/import',
    permissions: '/admin/accounts/permissions',
    account: (id: string) => `/admin/accounts/${id}` as Href,
    editAccount: (id: string) => `/admin/accounts/${id}/edit` as Href,
    // Template screens live in a folder next to the tab, so the typed-routes file may not list them yet: cast, not checked.
    template: (id: string) => `/admin/templates/${id}` as Href,
    templatePreview: (id: string, version: string) =>
      `/admin/templates/${id}/preview?version=${encodeURIComponent(version)}` as Href,
    templateDraft: (id: string) => `/admin/templates/${id}/draft` as Href,
    templatePublish: (id: string) => `/admin/templates/${id}/publish` as Href,
    templateCompare: (id: string, from: string, to: string) =>
      `/admin/templates/${id}/compare?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}` as Href,
    catalog: (key: string) => `/admin/catalogs/${key}` as Href,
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
    // Cấu hình & tuân thủ (admin-config): the hub, then AD-40 to AD-43. Folder indexes and dynamic routes are cast.
    // ASSUMPTION: cast until `.expo/types/router.d.ts` is regenerated by a Metro run (not done by the execute step). After that,
    // `config` and `endotype` can become plain strings so `_checked` verifies them.
    config: () => '/admin/config' as Href,
    endotype: () => '/admin/endotype' as Href,
    rules: () => '/admin/rules' as Href,
    rule: (id: string) => `/admin/rules/${id}` as Href,
    ruleTest: (id: string) => `/admin/rules/${id}/test` as Href,
    // HIS (admin-config-02): AD-60 to AD-62. Cast for the same reason as the routes above (typed-routes file not regenerated yet).
    his: () => '/admin/his' as Href,
    hisSync: () => '/admin/his/sync' as Href,
    hisLog: () => '/admin/his/log' as Href,
    // Xuất dữ liệu & tuân thủ (admin-config-03): AD-63 to AD-66. Cast for the same reason as the routes above.
    dataExport: () => '/admin/export' as Href,
    dataExportBlocked: () => '/admin/export/blocked' as Href,
    deletionRequest: () => '/admin/compliance/deletion-request' as Href,
    complianceReports: () => '/admin/compliance/reports' as Href,
    // Hệ thống (tasks 2.1, 5.2, 5.3, 5.4): the tab hub, then the screens that only exist with the backend. Cast until the
    // typed-routes file is regenerated by a Metro run.
    system: () => '/admin/system' as Href,
    medicalCatalogs: () => '/admin/medical-catalogs' as Href,
    rbacPermissions: () => '/admin/rbac-permissions' as Href,
    persons: () => '/admin/persons' as Href,
    staff: () => '/admin/staff' as Href,
    // Removed 2026-12-13 because the backend has no API for them: overview content, templates, rules, endotype, HIS, export, compliance,
    // logs, quality, safety, CDSS, anomalies, devices, security, pending accounts, researchers, CSV import.
    // Hệ thống (task 5.1, A8 and A9): branches and their clinics, backend only. Cast for the same reason as the routes above.
    branches: () => '/admin/branches' as Href,
    newBranch: () => '/admin/branches/new' as Href,
    branch: (id: string) => `/admin/branches/${id}` as Href,
    editBranch: (id: string) => `/admin/branches/${id}/edit` as Href,
    newClinic: (branchId: string) => `/admin/branches/${branchId}/clinics/new` as Href,
    clinic: (id: string) => `/admin/clinics/${id}` as Href,
  },
  // Nurse app (generated 2026-12-13 from the admin templates, all data from the backend). Dynamic routes are cast.
  nurse: {
    // Cast until `.expo/types/router.d.ts` is regenerated by a Metro run; after that these two can become plain strings.
    records: () => '/nurse/records' as Href,
    me: () => '/nurse/me' as Href,
    profilePerson: () => '/nurse/profile/person' as Href,
    profileEmployee: () => '/nurse/profile/employee' as Href,
    record: (id: string) => `/nurse/record/${id}` as Href,
    exam: (id: string) => `/nurse/exam/${id}` as Href,
    stimulation: (recordId: string, examId: string) =>
      `/nurse/exam/${examId}/stimulation?record=${encodeURIComponent(recordId)}` as Href,
  },
} as const;

type StaticRoutes<T> = {
  [K in keyof T]: T[K] extends string ? T[K] : T[K] extends object ? StaticRoutes<T[K]> : never;
}[keyof T];

/** Compile-time check: every fixed URL above is a route that exists. */
export const _checked: readonly Href[] = [] as StaticRoutes<typeof Routes>[];
