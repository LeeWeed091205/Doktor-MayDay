import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DetailField } from '@/admin/components/detail-field';
import { DoctorFormFooter } from '@/admin/components/doctor-form';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminSearchField } from '@/admin/components/search-field';
import { AdminResourceView } from '@/admin/components/states';
import { StatusTag, UserRow } from '@/admin/components/user-row';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import {
  getBranch,
  getEmployeeProfileRecord,
  searchBranches,
  updateEmployeeProfileRecord,
  type Branch,
  type EmployeeProfileRecord,
} from '@/shared/api/profile';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

const SEARCH_DELAY_MS = 300;

/**
 * C1 "Chi nhánh công tác" of the window navigation, staff only (PROFILE_EMPLOYEE_GET, TOPOLOGY_LIST_BRANCHES as the picker,
 * PROFILE_EMPLOYEE_PUT). The branch list is searched by name: the local backend fails with 500 when the list is asked for
 * without a keyword, so nothing is listed until the user types.
 */
export default function EmployeeBranchScreen() {
  const router = useRouter();
  const resource = useAdminResource(async () => {
    const employee = await getEmployeeProfileRecord();
    const branch = employee.branch_id === null ? null : await getBranch(employee.branch_id).catch(() => null);
    return { employee, branch };
  });

  return (
    <AuthBackground>
      <AdminScreenHeader title="Chi nhánh công tác" onBack={() => router.back()} />
      <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được hồ sơ nhân viên">
        {(data) => <BranchPicker employee={data.employee} current={data.branch} onDone={() => router.back()} />}
      </AdminResourceView>
    </AuthBackground>
  );
}

function BranchPicker({ employee, current, onDone }: { employee: EmployeeProfileRecord; current: Branch | null; onDone: () => void }) {
  const [text, setText] = useState('');
  const [results, setResults] = useState<Branch[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Branch | null>(current);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    const keyword = text.trim();
    if (!keyword) {
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      searchBranches(keyword)
        .then((items) => {
          if (active) {
            setResults(items);
            setSearchError(null);
          }
        })
        .catch((error: unknown) => active && setSearchError(error instanceof Error ? error.message : 'Không tìm được chi nhánh.'));
    }, SEARCH_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [text]);

  // An empty box shows no list: the last search is kept but hidden.
  const shown = text.trim() ? results : null;

  async function save() {
    if (!chosen || chosen.branch_id === employee.branch_id) {
      onDone();
      return;
    }
    setSaving(true);
    setFailure(null);
    try {
      await updateEmployeeProfileRecord({ person_id: employee.person_id, branch_id: chosen.branch_id });
      onDone();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'Không lưu được chi nhánh.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <DetailField label="Chi nhánh hiện tại" value={current?.branch_name ?? (employee.branch_id === null ? '—' : `Mã ${employee.branch_id}`)} />
          <DetailField label="Chi nhánh sẽ lưu" value={chosen?.branch_name ?? '—'} />
        </View>
        <AdminSearchField value={text} onChangeText={setText} placeholder="Tìm chi nhánh theo tên" />
        {searchError ? <ThemedText themeColor="error">{searchError}</ThemedText> : null}
        {shown && shown.length === 0 ? <ThemedText themeColor="inkTertiary">Không có chi nhánh phù hợp.</ThemedText> : null}
        {(shown ?? []).map((branch) => (
          <UserRow
            key={branch.branch_id}
            avatarInitials={String(branch.branch_id)}
            avatarTone={chosen?.branch_id === branch.branch_id ? 'primary' : 'grey'}
            title={branch.branch_name}
            subtitle={branch.address || '—'}
            trailing={chosen?.branch_id === branch.branch_id ? <StatusTag label="Đã chọn" tone="primary" /> : undefined}
            onPress={() => setChosen(branch)}
          />
        ))}
        {failure ? <ThemedText themeColor="error">{failure}</ThemedText> : null}
      </ScrollView>
      <DoctorFormFooter submitLabel="Lưu" loading={saving} onCancel={onDone} onSubmit={save} />
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12, paddingTop: 6, paddingHorizontal: 24, paddingBottom: 16 },
  card: { paddingVertical: 4, paddingHorizontal: 14, borderRadius: 14, backgroundColor: Colors.placeholderFill },
});
