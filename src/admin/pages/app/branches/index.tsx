import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { listBranches } from '@/admin/api/backend/topology';
import { AdminMenuRow } from '@/admin/components/admin-menu-row';
import { BackendResourceView } from '@/admin/components/backend-resource-view';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminSearchField } from '@/admin/components/search-field';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { Routes } from '@/routes';

/** Wait after the last key before asking the backend again. */
const SEARCH_DELAY_MS = 400;

/**
 * A8 "Chi nhánh" (task 5.1): the branches of the backend, searched on the backend by keyword. A row opens the branch and
 * its clinics (A9). Reached from "Hệ thống" on the config hub, which shows the row only when EXPO_PUBLIC_API_URL is set.
 * BE-2: while the backend answers 1005 to a list without keyword, this screen shows that error until a keyword is typed.
 */
export default function AdminBranchesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [keyword, setKeyword] = useState('');
  const resource = useAdminResource(() => listBranches(keyword));
  const { reload } = resource;
  const firstKeyword = useRef(true);
  const firstFocus = useRef(true);

  useEffect(() => {
    const timer = setTimeout(() => setKeyword(query.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);

  // The mount already loads with the empty keyword; later keywords load again.
  useEffect(() => {
    if (firstKeyword.current) {
      firstKeyword.current = false;
      return;
    }
    reload();
  }, [keyword, reload]);

  // Back from a branch, a new branch or a delete: the list may have changed.
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload]),
  );

  const branches = resource.state.kind === 'ready' ? resource.state.data : undefined;

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Chi nhánh"
        subtitle={branches && branches.length > 0 ? `${branches.length} chi nhánh` : undefined}
        onBack={() => router.back()}
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.search}>
          <AdminSearchField value={query} onChangeText={setQuery} placeholder="Tìm theo tên chi nhánh" />
        </View>
        <BackendResourceView
          resource={resource}
          isEmpty={(data) => data.length === 0}
          emptyTitle={keyword === '' ? 'Chưa có chi nhánh' : 'Không tìm thấy chi nhánh'}
          errorTitle="Không tải được chi nhánh">
          {(data) => (
            <View>
              {data.map((branch) => (
                <AdminMenuRow
                  key={branch.id}
                  icon="BankOutlined"
                  label={branch.name}
                  hint={branch.isActive ? branch.address : `Ngừng hoạt động · ${branch.address}`}
                  tile={branch.isActive ? undefined : { background: Colors.fillTertiary, ink: Colors.textSecondary }}
                  onPress={() => router.push(Routes.admin.branch(branch.id))}
                />
              ))}
            </View>
          )}
        </BackendResourceView>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: 8 + insets.bottom }]}>
        <Button label="Thêm chi nhánh" shape="pill" onPress={() => router.push(Routes.admin.newBranch())} />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  search: {
    flexDirection: 'row',
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
