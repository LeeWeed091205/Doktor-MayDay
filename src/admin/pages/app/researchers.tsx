import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { listResearchers, type ResearcherAccount } from '@/admin/api/users';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { StatusTag, UserRow, type StatusTagTone } from '@/admin/components/user-row';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

const ACCESS_TONE: Record<ResearcherAccount['access'], StatusTagTone> = {
  'Chỉ xem ẩn danh': 'cyan',
  'Xem + xuất': 'primary',
};

/** AD-26 "Nghiên cứu viên": the researcher accounts and what each may do. The rows do not open anything (the SPEC has no detail). */
function AdminResearchersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(listResearchers);

  const subtitle = resource.state.kind === 'ready' ? `${resource.state.data.total} tài khoản` : undefined;

  return (
    <AuthBackground>
      <AdminScreenHeader title="Nghiên cứu viên" subtitle={subtitle} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Needs designer sign-off: AD-26 draws no empty or error state; both titles are the agent's wording. */}
        <AdminResourceView
          resource={resource}
          isEmpty={(data) => data.items.length === 0}
          emptyTitle="Chưa có nghiên cứu viên"
          errorTitle="Không tải được danh sách nghiên cứu viên">
          {(data) => (
            <>
              <View>
                {data.items.map((researcher) => (
                  <UserRow
                    key={researcher.id}
                    avatarInitials={researcher.initials}
                    avatarTone="cyan"
                    title={researcher.name}
                    subtitle={researcher.scope}
                    minHeight={68}
                    trailing={<StatusTag label={researcher.access} tone={ACCESS_TONE[researcher.access]} />}
                  />
                ))}
              </View>
              <View accessible style={styles.note}>
                <View style={styles.noteIcon}>
                  <AntIcon name="SafetyCertificateOutlined" size={16} color={Colors.primary} />
                </View>
                <ThemedText style={styles.noteText}>
                  Nghiên cứu viên chỉ thấy dữ liệu đã giả danh (UUIDv4), không thấy phần A1 Hành chính. Quyền tự hết hạn theo đề tài.
                </ThemedText>
              </View>
            </>
          )}
        </AdminResourceView>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: 8 + insets.bottom }]}>
        {/* ASSUMPTION: the design has no screen behind "Thêm nghiên cứu viên", so the button is shown and not wired yet. */}
        <Button label="Thêm nghiên cứu viên" shape="pill" disabled onPress={() => undefined} />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: padding 6 24 16, gap 4.
  content: {
    gap: 4,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  // Design: padding 12 14, radius 14, soft purple fill, gap 10.
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  noteIcon: {
    paddingTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  // Design: padding 12 24 8, a line above and the screen's action bar fill.
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(AdminResearchersScreen, 'Nghiên cứu viên');
