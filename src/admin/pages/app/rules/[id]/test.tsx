import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import {
  canPublishRule,
  getRuleDetail,
  publishRule,
  RULE_SYMPTOM_OPTIONS,
  RULE_TEST_CASES,
  runRuleTests,
  updateRuleSymptoms,
  type RuleId,
} from '@/admin/api/rules';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminReasonSheet } from '@/admin/components/reason-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { TestCaseRow } from '@/admin/components/test-case-row';
import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { MicroscopeIllustration } from '@/shared/components/auth/illustrations/microscope';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { FilterChip } from '@/shared/components/ui/filter-chip';
import { Colors } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

const PUBLISH_RULE_TEXT = 'Phải chạy đủ ca mẫu và khớp 100% mới được xuất bản quy tắc.';

type Sheet = 'edit' | 'publish' | null;
type Action = 'edit' | 'publish';

/**
 * AD-42 "Chạy thử ca mẫu": runs the sample cases on the working version of TC4 (the draft when there is one). The publish button
 * is on only when `canPublishRule` says so; `publishRule` checks the same rule again, so the button is not the only guard.
 */
function AdminRuleTestScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const ruleId = id as RuleId;
  const detailResource = useAdminResource(useCallback(() => getRuleDetail(ruleId), [ruleId]));
  const runResource = useAdminResource(useCallback(() => runRuleTests(ruleId), [ruleId]));
  const reloadDetail = detailResource.reload;
  const reloadRun = runResource.reload;
  const detail = detailResource.state.kind === 'ready' ? detailResource.state.data : null;
  const run = runResource.state.kind === 'ready' ? runResource.state.data : null;

  const [sheet, setSheet] = useState<Sheet>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [lastAction, setLastAction] = useState<Action | null>(null);
  const reasonRef = useRef('');
  const symptomsRef = useRef<string[]>([]);

  const editOperation = useAdminOperation(() =>
    updateRuleSymptoms({ ruleId, symptoms: symptomsRef.current, reason: reasonRef.current }),
  );
  const publishOperation = useAdminOperation(() => publishRule({ ruleId, reason: reasonRef.current }));
  const operations = { edit: editOperation, publish: publishOperation };
  const busy = editOperation.phase === 'running' || publishOperation.phase === 'running';

  // After a saved draft or a publish (also after a retry) the old run no longer belongs to the version: load both again.
  const editSucceeded = editOperation.phase === 'success';
  const publishSucceeded = publishOperation.phase === 'success';
  useEffect(() => {
    if (editSucceeded || publishSucceeded) {
      reloadDetail();
      reloadRun();
    }
  }, [editSucceeded, publishSucceeded, reloadDetail, reloadRun]);

  function openEdit() {
    setSelected(detail?.draftSymptoms ?? detail?.symptoms ?? []);
    setSheet('edit');
  }

  function toggleSymptom(symptom: string) {
    setSelected((current) => (current.includes(symptom) ? current.filter((item) => item !== symptom) : [...current, symptom]));
  }

  function confirm(action: Action, reason: string) {
    reasonRef.current = reason;
    if (action === 'edit') {
      symptomsRef.current = selected;
    }
    setSheet(null);
    setLastAction(action);
    void operations[action].run();
  }

  const publishAllowed = detail !== null && canPublishRule(run, detail) && !busy;
  const draftName = detail?.draftVersion ?? 'bản nháp';
  const statusDetail: Record<Action, string> = {
    // Needs designer sign-off: the wording of every status line, sheet and button below that the SPEC does not give.
    edit: `Lưu bản nháp ${draftName} của ${detail?.code ?? 'quy tắc'}`,
    publish: `Xuất bản ${detail?.code ?? 'quy tắc'} ${draftName}`,
  };

  return (
    <AuthBackground>
      <AdminScreenHeader
        title={detail ? `Chạy thử ${detail.code}` : 'Chạy thử'}
        subtitle={`${RULE_TEST_CASES.length} ca mẫu`}
        illustration={<MicroscopeIllustration size={66} />}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView resource={detailResource} emptyTitle="" errorTitle="Không chạy thử được">
          {() => (
            <AdminResourceView resource={runResource} emptyTitle="" errorTitle="Không chạy thử được">
              {(result) => (
                <>
                  {result.results.map((item, index) => (
                    <TestCaseRow key={item.caseId} index={index + 1} result={item} />
                  ))}
                  <ThemedText accessibilityLiveRegion="polite" style={styles.total}>
                    {`${result.matched} / ${result.total} ca khớp`}
                  </ThemedText>
                </>
              )}
            </AdminResourceView>
          )}
        </AdminResourceView>

        {lastAction ? <OperationStatus operation={operations[lastAction]} detail={statusDetail[lastAction]} /> : null}

        <View style={styles.buttons}>
          <Button label="Sửa quy tắc" variant="secondary" disabled={!detail || busy} onPress={openEdit} />
          {/* ASSUMPTION: the design has no screen to edit the sample cases, so the button is drawn and turned off. */}
          <Button label="Lưu bộ ca mẫu" variant="secondary" disabled />
        </View>

        {/* ASSUMPTION [Inference]: the design has no publish button; the SPEC says a rule is published only after 100% match. */}
        <Button label={`Xuất bản ${draftName}`} disabled={!publishAllowed} onPress={() => setSheet('publish')} />
        {/* The line of AD-42 is a rule of the screen, so it is shown under the publish button. */}
        <View style={styles.rule}>
          <AntIcon name="InfoCircleFilled" size={14} color={Colors.primary} />
          <ThemedText themeColor="inkSecondary" style={styles.ruleText}>
            {PUBLISH_RULE_TEXT}
          </ThemedText>
        </View>
      </ScrollView>

      {/* ASSUMPTION [Inference]: the design has a "Sửa quy tắc" button but no edit screen. On mobile only the list of respiratory
          symptoms of the VÀ condition is editable, because the SPEC names it as the cause of case 5. */}
      <AdminReasonSheet
        visible={sheet === 'edit'}
        busy={busy}
        title="Sửa danh sách triệu chứng hô hấp"
        confirmLabel="Lưu bản nháp"
        extra={
          <View style={styles.chips}>
            {RULE_SYMPTOM_OPTIONS.map((symptom) => (
              <FilterChip key={symptom} label={symptom} selected={selected.includes(symptom)} onPress={() => toggleSymptom(symptom)} />
            ))}
          </View>
        }
        onConfirm={(reason) => confirm('edit', reason)}
        onCancel={() => setSheet(null)}
      />
      <AdminReasonSheet
        visible={sheet === 'publish'}
        busy={busy}
        title={`Xuất bản ${detail?.code ?? ''} ${draftName}`}
        message={PUBLISH_RULE_TEXT}
        confirmLabel="Xuất bản"
        onConfirm={(reason) => confirm('publish', reason)}
        onCancel={() => setSheet(null)}
      />
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: padding 6 24 16, gap 10.
  content: {
    gap: 10,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  total: {
    fontSize: 14,
    fontWeight: 600,
    textAlign: 'center',
  },
  buttons: {
    gap: 10,
  },
  rule: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  ruleText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});

export default mockOnlyScreen(AdminRuleTestScreen, 'Chạy thử quy tắc');
