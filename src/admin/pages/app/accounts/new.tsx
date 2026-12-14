import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { validateDoctorDraft, type DoctorDraftErrors } from '@/admin/logic/validate-account';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { checkDoctorDraftConflicts, EMPTY_DOCTOR_DRAFT, type DoctorAccount, type DoctorDraft } from '@/admin/api/users';
import {
  createStaffAccount,
  generateTemporaryPassword,
  getAccountFormOptions,
  PartialCreateError,
  type CreateProgress,
} from '@/admin/api/backend/accounts';
import { MONO_FONT } from '@/admin/components/detail-field';
import { AdminInfoNote, DoctorForm, DoctorFormFooter } from '@/admin/components/doctor-form';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { getApiBaseUrl } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { AlertBanner } from '@/shared/components/ui/alert-banner';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

/** Keeps the errors of the fields that did not change. */
function keepUnchangedErrors(current: DoctorDraftErrors, before: DoctorDraft, next: DoctorDraft): DoctorDraftErrors {
  const kept: DoctorDraftErrors = {};
  for (const key of Object.keys(current) as (keyof DoctorDraft)[]) {
    if (next[key] === before[key]) {
      kept[key] = current[key];
    }
  }
  return kept;
}

// --- Mock: step 1 of 2, then the permission step ---------------------------------------------------------------------------

/**
 * AD-22 "Thêm bác sĩ", step 1/2. "Tiếp tục" checks the seven fields, then the e-mail and user name against the existing accounts,
 * and only then opens step 2 (the permission matrix, admin-manage-03) with the draft as route params.
 */
function MockNewAccount() {
  const router = useRouter();
  const [draft, setDraft] = useState<DoctorDraft>(EMPTY_DOCTOR_DRAFT);
  const [errors, setErrors] = useState<DoctorDraftErrors>({});
  const [checking, setChecking] = useState(false);
  const [checkFailed, setCheckFailed] = useState(false);

  function change(next: DoctorDraft) {
    // An error goes away as soon as its field is edited.
    setErrors((current) => keepUnchangedErrors(current, draft, next));
    setDraft(next);
  }

  async function next() {
    const found = validateDoctorDraft(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }

    setChecking(true);
    setCheckFailed(false);
    try {
      const conflicts = await checkDoctorDraftConflicts(draft);
      if (conflicts.email || conflicts.username) {
        setErrors(conflicts);
        return;
      }
      router.push({ pathname: '/admin/accounts/permissions', params: { ...draft } });
    } catch {
      setCheckFailed(true);
    } finally {
      setChecking(false);
    }
  }

  return (
    <AuthBackground>
      <AdminScreenHeader title="Thêm bác sĩ" subtitle="Bước 1/2 · Thông tin" onBack={() => router.back()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {/* Needs designer sign-off: AD-22 draws no failed check; this sentence is the agent's wording. */}
          {checkFailed ? <AlertBanner level={2} title="Không thể kiểm tra tài khoản. Thử lại." /> : null}
          <DoctorForm mode="create" value={draft} onChange={change} errors={errors} />
        </ScrollView>
        <DoctorFormFooter
          submitLabel="Tiếp tục"
          loading={checking}
          onCancel={() => router.back()}
          onSubmit={() => {
            void next();
          }}
        />
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

// --- Backend: one step, then the temporary password (task 2.4) ---------------------------------------------------------------

type FormOptions = { units: string[]; roles: string[] };

/** Shown once after the account exists: the password is not stored anywhere, so this is the only place to read it. */
function CreatedAccount({ account, password, onDone }: { account: DoctorAccount; password: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ThemedText accessibilityRole="header" style={styles.doneTitle}>
        Đã tạo tài khoản
      </ThemedText>
      <View style={styles.card}>
        <ThemedText themeColor="textSecondary" style={styles.cardLabel}>
          Tên đăng nhập
        </ThemedText>
        <ThemedText selectable style={styles.cardValue}>
          {account.username}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.cardLabel}>
          Mật khẩu tạm
        </ThemedText>
        <ThemedText selectable style={[styles.cardValue, styles.password]}>
          {password}
        </ThemedText>
      </View>
      <Button
        label={copied ? 'Đã sao chép' : 'Sao chép mật khẩu'}
        shape="pill"
        variant="secondary"
        onPress={() => {
          void Clipboard.setStringAsync(password).then(() => setCopied(true));
        }}
      />
      <AdminInfoNote text="Gửi mật khẩu này cho người dùng. Họ nên đổi mật khẩu sau lần đăng nhập đầu. Mật khẩu chỉ hiện một lần, rời màn này là không xem lại được." />
      <Button label="Xong" shape="pill" onPress={onDone} />
    </ScrollView>
  );
}

function LiveNewAccountForm({ options }: { options: FormOptions }) {
  const router = useRouter();
  const [draft, setDraft] = useState<DoctorDraft>(() => ({
    ...EMPTY_DOCTOR_DRAFT,
    specialty: '',
    unit: options.units[0] ?? '',
    role: options.roles.includes('Bác sĩ') ? 'Bác sĩ' : (options.roles[0] ?? ''),
  }));
  const [errors, setErrors] = useState<DoctorDraftErrors>({});
  // Made once for this screen: a retry sends the same password.
  const [password] = useState(generateTemporaryPassword);
  const [progress, setProgress] = useState<CreateProgress>({});
  const [running, setRunning] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [created, setCreated] = useState<DoctorAccount>();

  function change(next: DoctorDraft) {
    setErrors((current) => keepUnchangedErrors(current, draft, next));
    setDraft(next);
  }

  async function create() {
    const found = validateDoctorDraft(draft, { live: true });
    setErrors(found);
    if (Object.keys(found).length > 0 || running) {
      return;
    }
    setRunning(true);
    setFailure(undefined);
    try {
      const result = await createStaffAccount(draft, password, progress);
      setProgress(result.progress);
      setCreated(result.account);
    } catch (error) {
      if (error instanceof PartialCreateError) {
        setProgress(error.progress);
        setErrors(error.fields as DoctorDraftErrors);
        setFailure(error.message);
      } else {
        setFailure(error instanceof Error ? error.message : 'Không tạo được tài khoản.');
      }
    } finally {
      setRunning(false);
    }
  }

  if (created) {
    return <CreatedAccount account={created} password={password} onDone={() => router.replace('/admin/users')} />;
  }

  // After step 1 the person exists: its name and phone are no longer sent, so changing them would not be saved.
  const personMade = progress.personId !== undefined;

  return (
    <>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {failure ? <AlertBanner level={2} title={failure} /> : null}
        {personMade ? (
          <AdminInfoNote
            text={`Đã tạo hồ sơ Người${progress.staffDone ? ' và Nhân viên' : ''}. Bấm "Thử lại" để làm tiếp các bước còn lại; họ tên và SĐT không gửi lại.`}
          />
        ) : null}
        <DoctorForm mode="create" value={draft} onChange={change} errors={errors} live={options} />
      </ScrollView>
      <DoctorFormFooter
        submitLabel={failure ? 'Thử lại' : 'Tạo tài khoản'}
        loading={running}
        onCancel={() => router.back()}
        onSubmit={() => {
          void create();
        }}
      />
    </>
  );
}

function LiveNewAccount() {
  const router = useRouter();
  const resource = useAdminResource(getAccountFormOptions);

  return (
    <AuthBackground>
      <AdminScreenHeader title="Thêm tài khoản" subtitle="Người · nhân viên · tài khoản" onBack={() => router.back()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được chi nhánh và vai trò">
          {(options) => <LiveNewAccountForm options={options} />}
        </AdminResourceView>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

/**
 * AD-22 "Thêm bác sĩ". Without the backend: the two-step mock (form, then the permission matrix). With it (task 2.4): one form
 * that creates the person, the staff member and the account in turn; the permissions belong to the role (`/admin/roles`).
 */
export default function AdminDoctorNewScreen() {
  return getApiBaseUrl() ? <LiveNewAccount /> : <MockNewAccount />;
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  // Design: padding 6 24 16, gap 14.
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  doneTitle: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    textAlign: 'center',
  },
  card: {
    gap: 4,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardLabel: {
    fontSize: 12,
    lineHeight: 18,
  },
  cardValue: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  password: {
    fontFamily: MONO_FONT,
    fontSize: 20,
    letterSpacing: 1,
  },
});
