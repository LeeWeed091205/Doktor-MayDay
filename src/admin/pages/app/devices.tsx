import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { listAdminDevices } from '@/admin/api/profile';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { StatusTag, UserRow } from '@/admin/components/user-row';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

/**
 * AD-04 "Phiên & thiết bị": the devices signed in to this account. The design draws no cell for it (the index lists it), so this
 * is the agent's layout, built from the rows of AD-26. Read-only. Needs designer sign-off: the layout, the titles and the lack of a
 * sign-out action.
 */
function AdminDevicesScreen() {
  const router = useRouter();
  const resource = useAdminResource(listAdminDevices);
  const subtitle = resource.state.kind === 'ready' ? `${resource.state.data.items.length} thiết bị` : undefined;

  return (
    <AuthBackground>
      <AdminScreenHeader title="Phiên & thiết bị" subtitle={subtitle} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView
          resource={resource}
          isEmpty={(data) => data.items.length === 0}
          emptyTitle="Chưa có thiết bị nào"
          errorTitle="Không tải được danh sách thiết bị">
          {(data) =>
            data.items.map((device) => (
              <UserRow
                key={device.id}
                avatarInitials={device.name.slice(0, 2).toUpperCase()}
                avatarTone="cyan"
                title={device.name}
                subtitle={`${device.place} · ${device.lastActive}`}
                minHeight={68}
                trailing={device.current ? <StatusTag label="Thiết bị này" tone="success" /> : undefined}
              />
            ))
          }
        </AdminResourceView>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Same padding as AD-26.
  content: {
    gap: 4,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
});

export default mockOnlyScreen(AdminDevicesScreen, 'Phiên & thiết bị');
