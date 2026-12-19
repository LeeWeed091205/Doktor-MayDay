import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import {
  getEndotypeState,
  rollbackEndotypeDraft,
  saveEndotypeDraft,
  validateEndotypeThresholds,
  type EndotypeState,
  type EndotypeThresholds,
} from '@/admin/api/rules';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminReasonSheet } from '@/admin/components/reason-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { ThresholdField } from '@/admin/components/threshold-field';
import { formatThreshold, parseThreshold } from '@/admin/logic/threshold';
import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { StatusBadge } from '@/shared/components/ui/status-badge';
import { Colors } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

type Texts = { igeType1Min: string; igeType2bMax: string; basophilMax: string };
type Sheet = 'save' | 'rollback' | null;
type Action = 'save' | 'rollback';

const INVALID_TEXT = 'Giá trị ngưỡng không hợp lệ.';

function textsOf(thresholds: EndotypeThresholds): Texts {
  return {
    igeType1Min: formatThreshold(thresholds.igeType1Min),
    igeType2bMax: formatThreshold(thresholds.igeType2bMax),
    basophilMax: formatThreshold(thresholds.basophilMax),
  };
}

/** A read-only line of the design: a label and a boxed value that is not a number ("dương tính"). */
function FixedCondition({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fixed}>
      <ThemedText style={styles.fixedLabel}>{label}</ThemedText>
      <View style={styles.fixedValue}>
        <ThemedText style={styles.fixedValueText}>{value}</ThemedText>
      </View>
    </View>
  );
}

/**
 * AD-43 "Ngưỡng endotype CSU": the thresholds of the model in use. Saving never changes that model: it makes the next version
 * as a draft. "Hoàn tác" drops the draft and keeps the version in use. The note about the expert council is always shown.
 */
function AdminEndotypeScreen() {
  const router = useRouter();
  const resource = useAdminResource(getEndotypeState);
  const { reload } = resource;
  const state: EndotypeState | null = resource.state.kind === 'ready' ? resource.state.data : null;

  // The text typed by the admin, with the data it was typed on. After a reload the data is a new object, so the typed text is
  // ignored and the fields show the saved data again.
  const [typed, setTyped] = useState<{ source: EndotypeState; texts: Texts } | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [lastAction, setLastAction] = useState<Action | null>(null);
  const reasonRef = useRef('');
  const thresholdsRef = useRef<EndotypeThresholds | null>(null);

  const saveOperation = useAdminOperation(() => {
    const thresholds = thresholdsRef.current;
    return thresholds ? saveEndotypeDraft({ thresholds, reason: reasonRef.current }) : Promise.reject(new Error('No thresholds'));
  });
  const rollbackOperation = useAdminOperation(() => rollbackEndotypeDraft({ reason: reasonRef.current }));
  const operations = { save: saveOperation, rollback: rollbackOperation };
  const busy = saveOperation.phase === 'running' || rollbackOperation.phase === 'running';

  // A success (also after a retry) loads the model again.
  const saved = saveOperation.phase === 'success';
  const rolledBack = rollbackOperation.phase === 'success';
  useEffect(() => {
    if (saved || rolledBack) {
      reload();
    }
  }, [saved, rolledBack, reload]);

  const active = state?.active;
  const draft = state?.draft ?? null;
  const base = draft ?? active;
  const texts: Texts | null = typed && typed.source === state ? typed.texts : base ? textsOf(base.thresholds) : null;

  const parsed = texts && {
    igeType1Min: parseThreshold(texts.igeType1Min),
    igeType2bMax: parseThreshold(texts.igeType2bMax),
    basophilMax: parseThreshold(texts.basophilMax),
  };
  const numbers: EndotypeThresholds | null =
    parsed && parsed.igeType1Min !== null && parsed.igeType2bMax !== null && parsed.basophilMax !== null
      ? { igeType1Min: parsed.igeType1Min, igeType2bMax: parsed.igeType2bMax, basophilMax: parsed.basophilMax }
      : null;
  function fieldError(value: number | null | undefined): string | undefined {
    return value === null || (value !== undefined && !(value > 0)) ? INVALID_TEXT : undefined;
  }
  const errors = {
    igeType1Min: fieldError(parsed?.igeType1Min),
    igeType2bMax: fieldError(parsed?.igeType2bMax),
    basophilMax: fieldError(parsed?.basophilMax),
  };
  const valid = numbers !== null && validateEndotypeThresholds(numbers) === null;
  const unchanged =
    numbers !== null &&
    active !== undefined &&
    numbers.igeType1Min === active.thresholds.igeType1Min &&
    numbers.igeType2bMax === active.thresholds.igeType2bMax &&
    numbers.basophilMax === active.thresholds.basophilMax;

  function edit(field: keyof Texts, text: string) {
    if (texts && state) {
      setTyped({ source: state, texts: { ...texts, [field]: text } });
    }
  }

  function confirm(action: Action, reason: string) {
    reasonRef.current = reason;
    if (action === 'save') {
      thresholdsRef.current = numbers;
    }
    setSheet(null);
    setLastAction(action);
    void operations[action].run();
  }

  const nextVersion = state?.nextVersion ?? '';
  // Needs designer sign-off: the status lines, the sheet titles, "Hoàn tác về …", "Bản nháp …" and "Lịch sử" are the agent's wording.
  const statusDetail: Record<Action, string> = {
    save: `Lưu mô hình endotype ${nextVersion} (nháp)`,
    rollback: `Hoàn tác mô hình endotype về ${active?.version ?? ''}`,
  };

  return (
    <AuthBackground>
      {/* The design draws no picture here, so the icon of the two cards stands in. */}
      <AdminScreenHeader
        title="Ngưỡng endotype"
        subtitle={active ? `Mô hình ${active.version} · đang dùng` : undefined}
        illustration={<AntIcon name="ExperimentOutlined" size={40} color={Colors.primary} />}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được mô hình">
          {(model) => (
            <>
              <View style={styles.card}>
                <View style={styles.cardHead}>
                  <View style={[styles.tile, { backgroundColor: Colors.primarySoft }]}>
                    <AntIcon name="ExperimentOutlined" size={16} color={Colors.primary} />
                  </View>
                  <ThemedText accessibilityRole="header" style={styles.cardTitle}>
                    CSU Type I (tự miễn IgE)
                  </ThemedText>
                </View>
                <ThresholdField
                  label="IgE toàn phần"
                  comparator=">"
                  unit="IU/mL"
                  value={texts?.igeType1Min ?? ''}
                  onChangeText={(text) => edit('igeType1Min', text)}
                  error={errors.igeType1Min}
                />
                <FixedCondition label="Anti-TPO IgE" value="dương tính" />
              </View>

              <View style={styles.card}>
                <View style={styles.cardHead}>
                  <View style={[styles.tile, { backgroundColor: Colors.peachSoft }]}>
                    <AntIcon name="ExperimentOutlined" size={16} color={Colors.peachInk} />
                  </View>
                  <ThemedText accessibilityRole="header" style={styles.cardTitle}>
                    CSU Type IIb (tự miễn IgG)
                  </ThemedText>
                </View>
                <ThresholdField
                  label="IgE toàn phần"
                  comparator="<"
                  unit="IU/mL"
                  value={texts?.igeType2bMax ?? ''}
                  onChangeText={(text) => edit('igeType2bMax', text)}
                  error={errors.igeType2bMax}
                />
                <ThresholdField
                  label="Bạch cầu ái kiềm"
                  comparator="<"
                  unit="G/L"
                  value={texts?.basophilMax ?? ''}
                  onChangeText={(text) => edit('basophilMax', text)}
                  error={errors.basophilMax}
                />
                <FixedCondition label="BAT / ASST" value="dương tính" />
              </View>

              <View style={styles.note}>
                <AntIcon name="ExclamationCircleFilled" size={16} color={Colors.warning} />
                <ThemedText style={styles.noteText}>
                  Giá trị ngưỡng là ví dụ minh hoạ, chờ hội đồng chuyên môn chốt. Đổi ngưỡng tạo mô hình version mới, có rollback.
                </ThemedText>
              </View>

              {model.draft ? (
                <View style={styles.draftRow}>
                  <StatusBadge label={`Bản nháp ${model.draft.version}`} tone="info" />
                  <ThemedText themeColor="inkSecondary" style={styles.draftText}>
                    {`Mô hình ${model.active.version} vẫn đang dùng.`}
                  </ThemedText>
                </View>
              ) : null}

              {lastAction ? <OperationStatus operation={operations[lastAction]} detail={statusDetail[lastAction]} /> : null}

              <Button
                label={`Lưu thành ${model.nextVersion} (nháp)`}
                disabled={!valid || unchanged || busy}
                onPress={() => setSheet('save')}
              />
              {model.draft ? (
                <Button label={`Hoàn tác về ${model.active.version}`} variant="secondary" disabled={busy} onPress={() => setSheet('rollback')} />
              ) : null}

              {model.history.length > 0 ? (
                <View>
                  <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.group}>
                    LỊCH SỬ
                  </ThemedText>
                  {model.history.map((item) => (
                    <View key={item.version} style={styles.historyRow}>
                      <ThemedText style={styles.historyVersion}>{item.version}</ThemedText>
                      <StatusBadge label="Đã hoàn tác" tone="neutral" />
                    </View>
                  ))}
                </View>
              ) : null}
            </>
          )}
        </AdminResourceView>
      </ScrollView>

      <AdminReasonSheet
        visible={sheet === 'save'}
        busy={busy}
        title={`Lưu thành ${nextVersion} (nháp)?`}
        message={`Mô hình ${active?.version ?? ''} vẫn đang dùng cho tới khi có bản mới được kích hoạt.`}
        confirmLabel={`Lưu ${nextVersion} (nháp)`}
        onConfirm={(reason) => confirm('save', reason)}
        onCancel={() => setSheet(null)}
      />
      <AdminReasonSheet
        visible={sheet === 'rollback'}
        destructive
        busy={busy}
        title={`Hoàn tác về ${active?.version ?? ''}?`}
        message={`Bản nháp ${draft?.version ?? ''} bị bỏ nhưng vẫn nằm trong lịch sử.`}
        confirmLabel="Hoàn tác"
        onConfirm={(reason) => confirm('rollback', reason)}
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
  card: {
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  // Design: 32 px tile, radius 10.
  tile: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    fontWeight: 600,
  },
  fixed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fixedLabel: {
    flex: 1,
    fontSize: 14,
  },
  fixedValue: {
    minWidth: 96,
    height: 40,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fixedValueText: {
    fontSize: 14,
    fontWeight: 600,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.warningSoft,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  draftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  draftText: {
    flex: 1,
    fontSize: 13,
  },
  group: {
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  historyVersion: {
    fontSize: 15,
    fontWeight: 500,
  },
});

export default mockOnlyScreen(AdminEndotypeScreen, 'Ngưỡng endotype');
