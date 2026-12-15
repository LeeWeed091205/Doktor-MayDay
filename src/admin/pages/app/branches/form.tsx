import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

import { logAdminEvent } from '@/admin/api/audit';
import { createBranch, getBranch, updateBranch, type Branch, type BranchInput } from '@/admin/api/backend/topology';
import { BackendResourceView, backendErrorMessage } from '@/admin/components/backend-resource-view';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AlertBanner } from '@/shared/components/ui/alert-banner';
import { Button } from '@/shared/components/ui/button';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { TextField } from '@/shared/components/ui/text-field';
import { Routes } from '@/routes';

// Limits of the backend (CreateBranchRequest, UpdateBranchRequest): checked here so the admin sees them on the field.
const NAME_MAX = 150;
const ADDRESS_MAX = 500;
const PHONE_PATTERN = /^\+?[0-9]{8,15}$/;

type FieldErrors = Partial<Record<'name' | 'address' | 'phone', string>>;

function validate(input: BranchInput): FieldErrors {
  const errors: FieldErrors = {};
  const name = input.name.trim();
  const address = input.address.trim();
  const phone = input.phone.trim();

  if (name === '') {
    errors.name = 'Nhập tên chi nhánh.';
  } else if (name.length > NAME_MAX) {
    errors.name = `Tên chi nhánh tối đa ${NAME_MAX} ký tự.`;
  }
  if (address === '') {
    errors.address = 'Nhập địa chỉ.';
  } else if (address.length > ADDRESS_MAX) {
    errors.address = `Địa chỉ tối đa ${ADDRESS_MAX} ký tự.`;
  }
  if (phone !== '' && !PHONE_PATTERN.test(phone)) {
    errors.phone = 'Số điện thoại gồm 8 đến 15 chữ số, có thể bắt đầu bằng +.';
  }
  return errors;
}

type BranchFormProps = {
  /** Absent: a new branch. */
  branch?: Branch;
};

function BranchForm({ branch }: BranchFormProps) {
  const router = useRouter();
  const [input, setInput] = useState<BranchInput>({
    name: branch?.name ?? '',
    address: branch?.address ?? '',
    phone: branch?.phone ?? '',
    isActive: branch?.isActive ?? true,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saveError, setSaveError] = useState<string>();
  const [busy, setBusy] = useState(false);

  function change<K extends keyof BranchInput>(key: K, value: BranchInput[K]) {
    setInput((current) => ({ ...current, [key]: value }));
    if (key in errors) {
      setErrors((current) => ({ ...current, [key]: undefined }));
    }
  }

  async function save() {
    const found = validate(input);
    setErrors(found);
    if (Object.keys(found).length > 0 || busy) {
      return;
    }
    setBusy(true);
    setSaveError(undefined);
    try {
      if (branch) {
        const saved = await updateBranch(branch.id, input);
        logAdminEvent({ action: 'Sửa', target: `Chi nhánh ${saved.name}` });
        router.back();
      } else {
        const saved = await createBranch(input);
        logAdminEvent({ action: 'Tạo', target: `Chi nhánh ${saved.name}` });
        // The new branch opens in place of this form, so "back" from it returns to the list.
        router.replace(Routes.admin.branch(saved.id));
      }
    } catch (error) {
      setSaveError(backendErrorMessage(error));
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <TextField
          label="Tên chi nhánh"
          value={input.name}
          onChangeText={(value) => change('name', value)}
          error={errors.name}
          maxLength={NAME_MAX}
          editable={!busy}
        />
        <TextField
          label="Địa chỉ"
          value={input.address}
          onChangeText={(value) => change('address', value)}
          error={errors.address}
          maxLength={ADDRESS_MAX}
          multiline
          editable={!busy}
        />
        <TextField
          label="Số điện thoại (không bắt buộc)"
          value={input.phone}
          onChangeText={(value) => change('phone', value)}
          error={errors.phone}
          keyboardType="phone-pad"
          editable={!busy}
        />
        <Checkbox label="Đang hoạt động" checked={input.isActive} onChange={(value) => change('isActive', value)} />
        {saveError ? <AlertBanner level={2} title="Không lưu được chi nhánh" message={saveError} /> : null}
        <Button
          label={branch ? 'Lưu thay đổi' : 'Thêm chi nhánh'}
          shape="pill"
          loading={busy}
          disabled={busy}
          onPress={save}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** A8: a new branch (`/admin/branches/new`). */
export function AdminNewBranchScreen() {
  const router = useRouter();

  return (
    <AuthBackground>
      <AdminScreenHeader title="Thêm chi nhánh" onBack={() => router.back()} />
      <BranchForm />
    </AuthBackground>
  );
}

/** A8: edit a branch (`/admin/branches/[id]/edit`). */
export function AdminEditBranchScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const resource = useAdminResource(() => getBranch(id));

  return (
    <AuthBackground>
      <AdminScreenHeader title="Sửa chi nhánh" onBack={() => router.back()} />
      <BackendResourceView resource={resource} emptyTitle="Không có chi nhánh" errorTitle="Không tải được chi nhánh">
        {(branch) => <BranchForm branch={branch} />}
      </BackendResourceView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 16,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
});
