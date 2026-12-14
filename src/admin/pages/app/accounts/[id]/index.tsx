import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { getDoctorDetail, lockDoctorAccount, unlockDoctorAccount } from '@/admin/api/users';
import { AccountActionRow } from '@/admin/components/account-action-row';
import { AccountSummaryCard } from '@/admin/components/account-summary-card';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminReasonSheet } from '@/admin/components/reason-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';

type AccountAction = 'lock' | 'unlock';

/**
 * AD-21 "Chi tiết tài khoản" with the lock and unlock sheets (reason, then for a lock a second confirmation). Each action runs
 * through `useAdminOperation`, shown as an AD-72 row. Resetting a password and forcing 2FA were removed on 2026-12-13: the
 * backend has no API for them.
 */
export default function AdminAccountDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => getDoctorDetail(id), [id]);
  const resource = useAdminResource(load);
  const detail = resource.state.kind === 'ready' ? resource.state.data : undefined;

  const [sheet, setSheet] = useState<AccountAction | null>(null);
  const [lastAction, setLastAction] = useState<AccountAction | null>(null);
  // The reason the admin just typed; the operations read it when they run and when "Thử lại" runs them again.
  const reasonRef = useRef('');

  const name = detail?.name ?? '';
  const username = detail?.username ?? '';

  const lockOperation = useAdminOperation(() => lockDoctorAccount(id, reasonRef.current));
  const unlockOperation = useAdminOperation(() => unlockDoctorAccount(id, reasonRef.current));
  const operations = { lock: lockOperation, unlock: unlockOperation };
  const busy = lockOperation.phase === 'running' || unlockOperation.phase === 'running';

  async function confirm(action: AccountAction, reason: string) {
    reasonRef.current = reason;
    setSheet(null);
    setLastAction(action);
    const ok = await operations[action].run();
    if (ok) {
      resource.reload();
    }
  }

  const statusDetail: Record<AccountAction, string> = {
    lock: `Khoá tài khoản ${username}`,
    unlock: `Mở khoá tài khoản ${username}`,
  };

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Chi tiết tài khoản"
        action={
          detail
            ? { icon: 'EditOutlined', label: 'Sửa', onPress: () => router.push({ pathname: '/admin/accounts/[id]/edit', params: { id } }) }
            : undefined
        }
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Needs designer sign-off: AD-21 draws no load error; the title is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được tài khoản">
          {(data) => (
            <>
              <AccountSummaryCard detail={data} />

              {lastAction ? <OperationStatus operation={operations[lastAction]} detail={statusDetail[lastAction]} /> : null}

              <View>
                {/* ASSUMPTION: the SPEC has no "unlock" action; task 2.2 adds one, shown in place of the lock row. */}
                {data.status === 'locked' ? (
                  <AccountActionRow
                    icon="KeyOutlined"
                    title="Mở khoá tài khoản"
                    subtitle="Cần lý do"
                    disabled={busy}
                    onPress={() => setSheet('unlock')}
                  />
                ) : (
                  <AccountActionRow
                    icon="LockOutlined"
                    title="Khoá tài khoản"
                    subtitle="Cần lý do · xác nhận 2 lần"
                    destructive
                    disabled={busy}
                    onPress={() => setSheet('lock')}
                  />
                )}
              </View>
            </>
          )}
        </AdminResourceView>
      </ScrollView>

      {/* Needs designer sign-off: the SPEC only says "Cần lý do · xác nhận 2 lần"; all the words of this sheet are the agent's. */}
      <AdminReasonSheet
        visible={sheet === 'lock'}
        destructive
        title={`Khoá tài khoản ${name}?`}
        confirmLabel="Tiếp tục"
        secondConfirm={{
          title: 'Xác nhận lần 2',
          message: 'Tài khoản bị khoá sẽ không đăng nhập được cho tới khi quản trị mở lại.',
          confirmLabel: 'Khoá tài khoản',
        }}
        onConfirm={(reason) => void confirm('lock', reason)}
        onCancel={() => setSheet(null)}
      />

      <AdminReasonSheet
        visible={sheet === 'unlock'}
        title={`Mở khoá tài khoản ${name}?`}
        message="Người dùng đăng nhập lại được ngay."
        confirmLabel="Mở khoá"
        onConfirm={(reason) => void confirm('unlock', reason)}
        onCancel={() => setSheet(null)}
      />
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: padding 6 24 16, gap 14.
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
});
