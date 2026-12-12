import { useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAdminResource } from '@/admin/logic/use-admin-resource';
import {
  ACCOUNT_STATUS_LABEL,
  DEFAULT_DOCTOR_FILTER,
  listDoctors,
  type DoctorFilter,
} from '@/admin/api/users';
import { DoctorFilterSheet } from '@/admin/components/doctor-filter-sheet';
import { RemovableChip } from '@/admin/components/removable-chip';
import { AdminSearchField } from '@/admin/components/search-field';
import { SegmentedTabs } from '@/admin/components/segmented-tabs';
import { AdminEmptyState, AdminResourceView } from '@/admin/components/states';
import { AccountStatusBadge, UserRow, type AvatarTone } from '@/admin/components/user-row';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type UserGroup = 'doctor' | 'patient' | 'researcher';

const GROUP_OPTIONS: { value: UserGroup; label: string }[] = [
  { value: 'doctor', label: 'Bác sĩ' },
  { value: 'patient', label: 'Bệnh nhân' },
  { value: 'researcher', label: 'NCV' },
];

const SEARCH_DELAY_MS = 300;

// ASSUMPTION [Inference]: the design colours each avatar differently and the grey one is the locked account, so the other
// avatars take these tones in turn (AN, LH, TL, VQ in the design). The tone follows the position in the list shown.
const AVATAR_TONES: AvatarTone[] = ['primary', 'peach', 'cyan', 'purple'];

/** The doctors for one filter. It is mounted with `key` = the filter, so a new filter loads again from the start. */
function DoctorList({ filter }: { filter: DoctorFilter }) {
  const router = useRouter();
  const load = useCallback(() => listDoctors(filter), [filter]);
  const resource = useAdminResource(load);

  return (
    // Needs designer sign-off: AD-20 draws no empty or error state; "Không có tài khoản phù hợp" is the agent's wording.
    <AdminResourceView
      resource={resource}
      isEmpty={(data) => data.items.length === 0 && data.pendingCount === 0}
      emptyTitle="Không có tài khoản phù hợp"
      errorTitle="Không tải được danh sách">
      {(data) => {
        let toneIndex = 0;
        return (
          <View style={styles.list}>
            {data.pendingCount > 0 ? (
              // ASSUMPTION: the design draws the card with the count 3 only; it is hidden when there is nothing to approve.
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Tài khoản chờ duyệt, ${data.pendingCount}`}
                onPress={() => router.push('/admin/pending-accounts')}
                style={styles.pending}>
                <View style={styles.pendingCount}>
                  <ThemedText themeColor="onPrimary" style={styles.pendingCountText}>
                    {data.pendingCount}
                  </ThemedText>
                </View>
                <ThemedText style={styles.pendingLabel}>Tài khoản chờ duyệt</ThemedText>
                <ThemedText themeColor="warning" style={styles.pendingArrow}>
                  ›
                </ThemedText>
              </Pressable>
            ) : null}

            {/* ASSUMPTION [Inference]: the SPEC draws no way into AD-27, so a link row under the pending card opens it. It is
                inside the list, so it hides with it when no account matches. Needs designer sign-off. */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Vai trò"
              onPress={() => router.push('/admin/roles' as Href)}
              style={styles.roles}>
              <AntIcon name="CrownOutlined" size={18} color={Colors.primary} />
              <ThemedText style={styles.pendingLabel}>Vai trò</ThemedText>
              <ThemedText themeColor="inkTertiary" style={styles.pendingArrow}>
                ›
              </ThemedText>
            </Pressable>

            {data.items.length === 0 ? (
              <AdminEmptyState title="Không có tài khoản phù hợp" />
            ) : (
              <View>
                {data.items.map((doctor) => {
                  const tone: AvatarTone = doctor.status === 'locked' ? 'grey' : AVATAR_TONES[toneIndex++ % AVATAR_TONES.length];
                  return (
                    <UserRow
                      key={doctor.id}
                      avatarInitials={doctor.initials}
                      avatarTone={tone}
                      title={doctor.name}
                      subtitle={`${doctor.unit} · ${doctor.roleLabel}`}
                      trailing={<AccountStatusBadge status={doctor.status} />}
                      // The cast: the generated route types list this screen as /admin/accounts/[id]/index, which a typed push does not accept.
                      onPress={() => router.push(`/admin/accounts/${doctor.id}` as Href)}
                    />
                  );
                })}
              </View>
            )}
          </View>
        );
      }}
    </AdminResourceView>
  );
}

/** AD-20 "Người dùng": the doctor accounts, with search, filter and the card of accounts waiting for approval. */
export default function AdminUsersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<DoctorFilter>(DEFAULT_DOCTOR_FILTER);
  const [text, setText] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);

  // The box keeps what the admin types; the filter gets it after a short pause so the list does not reload per key.
  useEffect(() => {
    const timer = setTimeout(() => setFilter((current) => (current.query === text ? current : { ...current, query: text })), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const activeCount = (filter.unit !== null ? 1 : 0) + (filter.status !== null ? 1 : 0);

  function choose(group: UserGroup) {
    // ASSUMPTION [Inference]: AD-25 and AD-26 have a back arrow, so they are pushed screens and this tab keeps "Bác sĩ".
    if (group === 'patient') {
      router.push('/admin/patients');
    } else if (group === 'researcher') {
      router.push('/admin/researchers');
    }
  }

  return (
    <AuthBackground>
      <View style={[styles.header, { marginTop: insets.top }]}>
        <ThemedText accessibilityRole="header" numberOfLines={1} style={styles.title}>
          Người dùng
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Nhập danh sách"
          onPress={() => router.push('/admin/accounts/import')}
          style={styles.upload}>
          <AntIcon name="UploadOutlined" size={20} color={Colors.primary} />
        </Pressable>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <SegmentedTabs options={GROUP_OPTIONS} value="doctor" onChange={choose} />

        <View style={styles.searchRow}>
          <AdminSearchField value={text} onChangeText={setText} placeholder="Tìm tên, tên đăng nhập" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Bộ lọc, ${activeCount} đang bật`}
            onPress={() => setSheetOpen(true)}
            style={styles.filterButton}>
            <AntIcon name="FilterOutlined" size={18} color={Colors.primary} />
            {activeCount > 0 ? (
              <View style={styles.badge}>
                <ThemedText themeColor="onPrimary" style={styles.badgeText}>
                  {activeCount}
                </ThemedText>
              </View>
            ) : null}
          </Pressable>
        </View>

        <View style={styles.chips}>
          {filter.unit !== null ? (
            <RemovableChip label={filter.unit} onRemove={() => setFilter({ ...filter, unit: null })} />
          ) : null}
          {filter.status !== null ? (
            <RemovableChip label={ACCOUNT_STATUS_LABEL[filter.status]} onRemove={() => setFilter({ ...filter, status: null })} />
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thêm bộ lọc"
            hitSlop={{ top: 4, bottom: 4 }}
            onPress={() => setSheetOpen(true)}
            style={styles.addFilter}>
            <ThemedText style={styles.addFilterText}>+ Lọc</ThemedText>
          </Pressable>
        </View>

        <DoctorList key={JSON.stringify(filter)} filter={filter} />
      </ScrollView>

      {/* ASSUMPTION [Inference]: the "+" over the tab bar of AD-20 adds a doctor, since AD-22 is "Thêm bác sĩ". */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Thêm bác sĩ"
        onPress={() => router.push('/admin/accounts/new')}
        style={styles.fab}>
        <AntIcon name="PlusOutlined" size={24} color={Colors.onPrimary} />
      </Pressable>

      <DoctorFilterSheet
        visible={sheetOpen}
        value={filter}
        onApply={(next) => {
          setFilter(next);
          setSheetOpen(false);
        }}
        onClose={() => setSheetOpen(false)}
      />
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: 58 px high, padding 0 16 0 8, gap 6, a 12 px spacer before the title (the tab has no back arrow).
  header: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 8,
    paddingRight: 16,
  },
  title: {
    flex: 1,
    marginLeft: 12,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 600,
  },
  upload: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Design: padding 0 24 12, gap 12. The extra bottom padding keeps the last row clear of the round "+" button.
  content: {
    gap: 12,
    paddingHorizontal: 24,
    paddingBottom: 84,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
  },
  filterButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.background,
    backgroundColor: Colors.accent,
  },
  badgeText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: 600,
    fontVariant: ['tabular-nums'],
  },
  // The design keeps its chips on one line; wrapping keeps all of them reachable on a narrow screen.
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  // Design: min height 36, padding 0 14, radius 20, white fill, 1 px border, 14/500 text.
  addFilter: {
    minHeight: 36,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  addFilterText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 500,
  },
  list: {
    gap: 12,
  },
  // Design: padding 10 14, radius 14, soft orange fill, gap 10.
  pending: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.warningSoft,
  },
  // Same shape as the pending card, with the soft purple fill of the other cards of the screen.
  roles: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  pendingCount: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Colors.worklistPendingDot,
  },
  pendingCountText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: 700,
  },
  pendingLabel: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  pendingArrow: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: 400,
  },
  // Design: 56 px, radius 18, purple, 20 px from the right and 10 px above the tab bar, a purple drop shadow.
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 10,
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 6,
  },
});
