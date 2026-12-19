import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { getVersionDiff, type DiffKind } from '@/admin/api/templates';
import { DiffRow } from '@/admin/components/diff-row';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { FilterChip } from '@/shared/components/ui/filter-chip';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

type Filter = 'all' | DiffKind;

/**
 * AD-35 "So sánh 2 version": the changed fields, old and new side by side. Read only: no button edits or applies a change.
 * Not drawn (outside the phone frame in the design): "Bản mobile xếp cũ/mới song song theo từng trường. Bản đầy đủ nằm trên web."
 * Needs designer sign-off: "Không tải được so sánh" and "Không có thay đổi" are the agent's wording.
 */
function AdminCompareScreen() {
  const router = useRouter();
  const { id, from, to } = useLocalSearchParams<{ id: string; from?: string; to?: string }>();
  const fromVersion = from ?? 'v2.1';
  const toVersion = to ?? 'v2.2';
  const load = useCallback(() => getVersionDiff(id, fromVersion, toVersion), [id, fromVersion, toVersion]);
  const resource = useAdminResource(load);
  const diff = resource.state.kind === 'ready' ? resource.state.data : undefined;
  const [filter, setFilter] = useState<Filter>('all');

  return (
    <AuthBackground>
      <AdminScreenHeader
        title={`So sánh ${fromVersion} → ${toVersion}`}
        subtitle={diff ? `${diff.counts.total} thay đổi · ${diff.counts.breaking} breaking` : undefined}
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView
          resource={resource}
          isEmpty={(data) => data.changes.length === 0}
          emptyTitle="Không có thay đổi"
          errorTitle="Không tải được so sánh">
          {(data) => {
            const chips: { key: Filter; label: string }[] = [
              { key: 'all', label: `Tất cả ${data.counts.total}` },
              { key: 'add', label: `Thêm ${data.counts.add}` },
              { key: 'edit', label: `Sửa ${data.counts.edit}` },
              { key: 'remove', label: `Xoá ${data.counts.remove}` },
            ];
            const shown = filter === 'all' ? data.changes : data.changes.filter((change) => change.kind === filter);
            return (
              <>
                <View style={styles.chips}>
                  {chips.map((chip) => (
                    <FilterChip key={chip.key} label={chip.label} selected={filter === chip.key} onPress={() => setFilter(chip.key)} />
                  ))}
                </View>
                {shown.map((change) => (
                  <DiffRow key={change.field} change={change} fromLabel={data.from} toLabel={data.to} />
                ))}
              </>
            );
          }}
        </AdminResourceView>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: padding 6 24 16, gap 12.
  content: {
    gap: 12,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});

export default mockOnlyScreen(AdminCompareScreen, 'So sánh phiên bản');
