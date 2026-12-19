import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { approveAccount, listPendingAccounts, rejectAccount, type PendingAccountItem } from '@/admin/api/users';
import { AdminInfoNote } from '@/admin/components/doctor-form';
import { PendingAccountIllustration } from '@/admin/components/illustrations/pending-account';
import { OperationStatus } from '@/admin/components/operation-status';
import { PendingAccountCard } from '@/admin/components/pending-account-card';
import { AdminReasonSheet } from '@/admin/components/reason-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import type { AvatarTone } from '@/admin/components/user-row';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

// AD-23 draws the three avatars in these tones (NT, HP, DK); a longer list repeats them.
const AVATAR_TONES: AvatarTone[] = ['peach', 'cyan', 'purple'];

type PendingTarget = { id: string; name: string; action: 'approve' | 'reject' };

/** AD-23 "Chờ duyệt": the doctors who asked for an account. "Duyệt" runs at once; "Từ chối" asks for a reason first. */
function AdminPendingAccountsScreen() {
  const router = useRouter();
  const resource = useAdminResource(listPendingAccounts);
  const items = resource.state.kind === 'ready' ? resource.state.data : undefined;

  // The operation reads `targetRef` and `reasonRef` when it runs (and again on "Thử lại"); `target` is the same value kept for the screen.
  const targetRef = useRef<PendingTarget | null>(null);
  const reasonRef = useRef('');
  const [target, setTarget] = useState<PendingTarget | null>(null);
  const [rejecting, setRejecting] = useState<PendingAccountItem | null>(null);

  const operation = useAdminOperation(async () => {
    const current = targetRef.current;
    if (!current) {
      return;
    }
    if (current.action === 'approve') {
      await approveAccount(current.id);
    } else {
      await rejectAccount(current.id, reasonRef.current);
    }
  });
  const running = operation.phase === 'running';

  async function start(next: PendingTarget) {
    targetRef.current = next;
    setTarget(next);
    if (await operation.run()) {
      resource.reload();
    }
  }

  const detail = target ? `${target.action === 'approve' ? 'Duyệt' : 'Từ chối'} tài khoản ${target.name}` : '';

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Chờ duyệt"
        subtitle={items ? `${items.length} tài khoản` : undefined}
        illustration={<PendingAccountIllustration size={66} />}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Empty copy: the AD-71 pattern of the admin-core SPEC ("Đăng ký mới của bác sĩ sẽ hiện ở đây."); the titles are the agent's. */}
        <AdminResourceView
          resource={resource}
          isEmpty={(data) => data.length === 0}
          emptyTitle="Không có tài khoản chờ duyệt"
          emptyMessage="Đăng ký mới của bác sĩ sẽ hiện ở đây."
          errorTitle="Không tải được danh sách">
          {(data) => (
            <>
              {target ? <OperationStatus operation={operation} detail={detail} /> : null}

              {data.map((item, index) => (
                <PendingAccountCard
                  key={item.id}
                  item={item}
                  avatarTone={AVATAR_TONES[index % AVATAR_TONES.length]}
                  disabled={running}
                  onReject={() => setRejecting(item)}
                  // ASSUMPTION [Inference]: the SPEC asks for a reason only when rejecting, so approving needs none.
                  onApprove={() => {
                    void start({ id: item.id, name: item.name, action: 'approve' });
                  }}
                />
              ))}

              <AdminInfoNote text="Duyệt 2 bước: bác sĩ đăng ký → quản trị duyệt. Từ chối cần nhập lý do và gửi email cho người đăng ký." />
            </>
          )}
        </AdminResourceView>
      </ScrollView>

      {/* Needs designer sign-off: AD-23 draws no reject sheet; the title is the agent's, the message is the note of the SPEC. */}
      <AdminReasonSheet
        visible={rejecting !== null}
        destructive
        title={`Từ chối ${rejecting?.name ?? ''}?`}
        message="Từ chối cần nhập lý do và gửi email cho người đăng ký."
        confirmLabel="Từ chối"
        onConfirm={(reason) => {
          const item = rejecting;
          setRejecting(null);
          if (item) {
            reasonRef.current = reason;
            void start({ id: item.id, name: item.name, action: 'reject' });
          }
        }}
        onCancel={() => setRejecting(null)}
      />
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
});

export default mockOnlyScreen(AdminPendingAccountsScreen, 'Chờ duyệt');
