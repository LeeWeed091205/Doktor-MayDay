import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { getRuleDetail, setRuleFacilityEnabled, type RuleFacility, type RuleId } from '@/admin/api/rules';
import { FacilityToggleRow } from '@/admin/components/facility-toggle-row';
import { SafetyRulesIllustration } from '@/admin/components/illustrations/safety-rules';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminReasonSheet } from '@/admin/components/reason-sheet';
import { RuleConditionBlock } from '@/admin/components/rule-condition';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Routes } from '@/routes';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

type PendingToggle = { facility: RuleFacility; enabled: boolean };

/**
 * AD-41 "Chi tiết & bật theo cơ sở": the condition of TC4 and one switch per facility. A switch never changes by itself:
 * it opens the reason sheet (turning off adds a second confirmation, because an alert that is off reaches no patient).
 */
function AdminRuleDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const ruleId = id as RuleId;
  const load = useCallback(() => getRuleDetail(ruleId), [ruleId]);
  const resource = useAdminResource(load);
  const { reload } = resource;

  const [pending, setPending] = useState<PendingToggle | null>(null);
  // What the operation does: kept so a retry repeats the same change, and so the status row can name it.
  const changeRef = useRef<{ facilityId: string; name: string; enabled: boolean; reason: string } | null>(null);
  const [shownChange, setShownChange] = useState<{ name: string; enabled: boolean } | null>(null);
  const operation = useAdminOperation(() => {
    const change = changeRef.current;
    if (!change) {
      return Promise.reject(new Error('No change'));
    }
    return setRuleFacilityEnabled({ ruleId, facilityId: change.facilityId, enabled: change.enabled, reason: change.reason });
  });
  const busy = operation.phase === 'running';

  // A success (also after a retry) reloads the detail, so the switch and the status text show the new state.
  useEffect(() => {
    if (operation.phase === 'success') {
      reload();
    }
  }, [operation.phase, reload]);

  function confirm(reason: string) {
    if (!pending) {
      return;
    }
    changeRef.current = { facilityId: pending.facility.facilityId, name: pending.facility.name, enabled: pending.enabled, reason };
    setShownChange({ name: pending.facility.name, enabled: pending.enabled });
    setPending(null);
    void operation.run();
  }

  // Needs designer sign-off: every sheet and status line below is the agent's wording; AD-41 draws none.
  const statusDetail = shownChange ? `TC4 · ${shownChange.name} · ${shownChange.enabled ? 'bật' : 'tắt'}` : '';

  return (
    <AuthBackground>
      <AdminScreenHeader
        title={resource.state.kind === 'ready' ? `${resource.state.data.code} · ${resource.state.data.title}` : 'Quy tắc'}
        subtitle={resource.state.kind === 'ready' ? `Quy tắc an toàn · ${resource.state.data.version}` : undefined}
        illustration={<SafetyRulesIllustration size={66} />}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được quy tắc">
          {(detail) => (
            <>
              <RuleConditionBlock
                exposureField={detail.exposureField}
                exposureValue={detail.exposureValue}
                symptomField={detail.symptomField}
                symptoms={detail.symptoms}
                outcomeLabel={detail.outcomeLabel}
              />

              <View>
                <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.group}>
                  BẬT THEO CƠ SỞ
                </ThemedText>
                {detail.facilities.map((facility) => (
                  <FacilityToggleRow
                    key={facility.facilityId}
                    facility={facility}
                    disabled={busy}
                    onToggle={(next) => setPending({ facility, enabled: next })}
                  />
                ))}
              </View>

              <OperationStatus operation={operation} detail={statusDetail} />

              <Button label="Chạy thử với ca mẫu" onPress={() => router.push(Routes.admin.ruleTest(ruleId))} />
              {/* ASSUMPTION [Inference]: the design has no history screen. It opens the system log (AD-50), where the changes of
                  this rule are written with a target that starts with "Quy tắc TC4". The default filter of AD-50 may hide a new
                  event: [Unverified] until run. */}
              <Button label="Lịch sử thay đổi" variant="secondary" onPress={() => router.push(Routes.admin.logs())} />
            </>
          )}
        </AdminResourceView>
      </ScrollView>

      <AdminReasonSheet
        visible={pending !== null}
        destructive={pending?.enabled === false}
        busy={busy}
        title={pending ? `${pending.enabled ? 'Bật' : 'Tắt'} TC4 tại ${pending.facility.name}` : ''}
        confirmLabel={pending?.enabled ? 'Bật' : 'Tắt'}
        secondConfirm={
          pending?.enabled === false
            ? {
                title: 'Tắt cảnh báo CRITICAL tại cơ sở này?',
                message: 'Bệnh nhân tại cơ sở này sẽ không nhận cảnh báo phản vệ từ tiêu chuẩn TC4 cho tới khi bật lại.',
                confirmLabel: 'Tắt cảnh báo',
              }
            : undefined
        }
        onConfirm={confirm}
        onCancel={() => setPending(null)}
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
  group: {
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
});

export default mockOnlyScreen(AdminRuleDetailScreen, 'Quy tắc an toàn');
