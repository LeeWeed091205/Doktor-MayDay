import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import {
  getDoctorDetail,
  lockDoctorAccount,
  requireTwoFactorReenable,
  resetDoctorPassword,
} from '@/admin/api/users';
import { AccountActionRow } from '@/admin/components/account-action-row';
import { AccountSummaryCard } from '@/admin/components/account-summary-card';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminReasonSheet } from '@/admin/components/reason-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { ResetPasswordIllustration } from '@/shared/components/auth/illustrations/reset-password';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type AccountAction = 'reset' | 'lock' | 'twofa';

/** The ticked "Bắt buộc bật lại 2FA" card of AD-24: 2 px purple border, soft purple fill, a 22 px box with a tick. */
function TwoFactorToggle({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel="Bắt buộc bật lại 2FA"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={[styles.toggle, checked && styles.toggleChecked]}>
      <View style={[styles.toggleBox, checked && styles.toggleBoxChecked]}>
        {checked ? (
          <ThemedText themeColor="onPrimary" style={styles.toggleTick}>
            ✓
          </ThemedText>
        ) : null}
      </View>
      <ThemedText style={styles.toggleLabel}>Bắt buộc bật lại 2FA</ThemedText>
    </Pressable>
  );
}

/**
 * AD-21 "Chi tiết tài khoản" with the sheets that act on it: AD-24 (reset the password), the lock sheet (reason, then a second
 * confirmation) and the "Bắt buộc bật lại 2FA" sheet. Each action runs through `useAdminOperation`, shown as an AD-72 row.
 */
export default function AdminAccountDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => getDoctorDetail(id), [id]);
  const resource = useAdminResource(load);
  const detail = resource.state.kind === 'ready' ? resource.state.data : undefined;

  const [sheet, setSheet] = useState<AccountAction | null>(null);
  const [lastAction, setLastAction] = useState<AccountAction | null>(null);
  const [requireTwoFactor, setRequireTwoFactor] = useState(true);
  // The reason the admin just typed; the operations read it when they run and when "Thử lại" runs them again.
  const reasonRef = useRef('');

  const name = detail?.name ?? '';
  const username = detail?.username ?? '';

  const resetOperation = useAdminOperation(() =>
    resetDoctorPassword(id, { reason: reasonRef.current, requireTwoFactor }),
  );
  const lockOperation = useAdminOperation(() => lockDoctorAccount(id, reasonRef.current));
  const twoFactorOperation = useAdminOperation(() => requireTwoFactorReenable(id, reasonRef.current));

  const operations = { reset: resetOperation, lock: lockOperation, twofa: twoFactorOperation };
  const busy = resetOperation.phase === 'running' || lockOperation.phase === 'running' || twoFactorOperation.phase === 'running';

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
    reset: `Đặt lại mật khẩu ${name}`,
    lock: `Khoá tài khoản ${username}`,
    twofa: `Bắt buộc bật lại 2FA ${name}`,
  };

  return (
    <AuthBackground>
      <View>
        <AdminScreenHeader title="Chi tiết tài khoản" onBack={() => router.back()} />
        {/* The design puts the edit button at the right end of the top bar; `AdminScreenHeader` has no slot for it. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sửa"
          disabled={!detail}
          onPress={() => router.push({ pathname: '/admin/accounts/[id]/edit', params: { id } })}
          style={[styles.edit, { top: insets.top + 7 }]}>
          <AntIcon name="EditOutlined" size={20} color={Colors.primary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Needs designer sign-off: AD-21 draws no load error; the title is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được tài khoản">
          {(data) => (
            <>
              <AccountSummaryCard detail={data} />

              {lastAction ? <OperationStatus operation={operations[lastAction]} detail={statusDetail[lastAction]} /> : null}

              <View>
                <AccountActionRow
                  icon="KeyOutlined"
                  title="Đặt lại mật khẩu"
                  subtitle="Gửi OTP tới bác sĩ"
                  disabled={busy}
                  onPress={() => {
                    setRequireTwoFactor(true);
                    setSheet('reset');
                  }}
                />
                <AccountActionRow
                  icon="SafetyCertificateOutlined"
                  title="Bắt buộc bật lại 2FA"
                  subtitle="Lần đăng nhập sau"
                  disabled={busy}
                  onPress={() => setSheet('twofa')}
                />
                <AccountActionRow
                  icon="HistoryOutlined"
                  title="Nhật ký hoạt động"
                  subtitle={`${data.activityCount30d} sự kiện 30 ngày`}
                  // ASSUMPTION [Inference]: the log screen (admin-core-04) takes no filter by person yet, so it opens unfiltered.
                  onPress={() => router.push('/admin/logs' as Href)}
                />
                {/* ASSUMPTION: the SPEC has no "unlock" action, so a locked account has its lock row turned off. */}
                <AccountActionRow
                  icon="LockOutlined"
                  title="Khoá tài khoản"
                  subtitle="Cần lý do · xác nhận 2 lần"
                  destructive
                  disabled={busy || data.status === 'locked'}
                  onPress={() => setSheet('lock')}
                />
              </View>
            </>
          )}
        </AdminResourceView>
      </ScrollView>

      {/* AD-24. The line under the design, "Mọi thao tác nhạy cảm bắt buộc lý do; lưu actor, thời điểm, IP, thiết bị.", sits outside
          the phone frame: it is a designer remark, so it is not drawn. */}
      <AdminReasonSheet
        visible={sheet === 'reset'}
        illustration={<ResetPasswordIllustration size={170} />}
        title={`Đặt lại mật khẩu cho ${name}?`}
        message="Mật khẩu hiện tại hết hiệu lực ngay. Bác sĩ nhận OTP qua SMS để đặt mật khẩu mới."
        extra={<TwoFactorToggle checked={requireTwoFactor} onChange={setRequireTwoFactor} />}
        reasonPlaceholder="Bác sĩ báo mất điện thoại cá nhân"
        confirmLabel="Đặt lại và gửi OTP"
        cancelLabel="Huỷ"
        onConfirm={(reason) => void confirm('reset', reason)}
        onCancel={() => setSheet(null)}
      />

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

      {/* Needs designer sign-off: AD-21 draws no sheet for this row; the words are the agent's. */}
      <AdminReasonSheet
        visible={sheet === 'twofa'}
        title={`Bắt buộc bật lại 2FA cho ${name}?`}
        confirmLabel="Xác nhận"
        onConfirm={(reason) => void confirm('twofa', reason)}
        onCancel={() => setSheet(null)}
      />
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: 44 px button at the right of the 58 px bar, 16 px from the edge.
  edit: {
    position: 'absolute',
    right: 16,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Design: padding 6 24 16, gap 14.
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  // Design: min height 52, radius 14, padding 12 14, gap 12, a 2 px purple border and a soft purple fill when ticked.
  toggle: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  toggleChecked: {
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  toggleBox: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  toggleBoxChecked: {
    borderWidth: 0,
    backgroundColor: Colors.primary,
  },
  toggleTick: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: 700,
  },
  toggleLabel: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
});
