import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  DraftConflictError,
  getTemplateDetail,
  openDraft,
  resolveDraftConflict,
  type DraftConflict,
  type DraftSession,
} from '@/admin/api/templates';
import { ConflictFieldCard, type ConflictChoice } from '@/admin/components/conflict-field-card';
import { DIFF_KIND_LABEL } from '@/admin/components/diff-row';
import { MONO_FONT } from '@/admin/components/detail-field';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminSheetFrame } from '@/admin/components/reason-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { StatusTag } from '@/admin/components/user-row';
import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { Routes } from '@/routes';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

type DraftData = { session: DraftSession; conflict: DraftConflict | null };

const KIND_TONE = { add: 'success', edit: 'gold', remove: 'error' } as const;

/**
 * AD-37 "Bản nháp · xung đột chỉnh sửa". The draft is read with a revision (optimistic lock by version). When the server is
 * ahead, a sheet lists the fields both people changed and asks which one to keep; "Áp dụng và tiếp tục sửa" sends the choices
 * with the revision they were made against, and if the server moved again nothing is written and the new conflict is shown.
 *
 * ASSUMPTION [Inference]: the choice of each field starts on the server version, which is the one the design shows selected.
 * Mobile does not edit fields (AD-32 moves editing to the web), so "tiếp tục sửa" continues with the chosen draft and the list;
 * the entries to AD-35 and AD-33 from here are not drawn in the SPEC. Needs designer sign-off, with "Không tải được bản nháp"
 * and "So sánh với v2.1" (agent's wording). The sentence "Khoá lạc quan theo version, không ghi đè ngầm." is outside the frame.
 */
function AdminDraftScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => openDraft(id), [id]);
  const resource = useAdminResource(load);
  const data: DraftData | undefined = resource.state.kind === 'ready' ? resource.state.data : undefined;
  // A conflict found after "Áp dụng" (someone saved again) replaces the one that was read with the draft.
  const [newerConflict, setNewerConflict] = useState<DraftConflict | null>(null);
  const [choices, setChoices] = useState<Record<string, ConflictChoice>>({});
  const conflict = newerConflict ?? data?.conflict ?? null;
  // The sheet is a native Modal, so it stays above whatever opens over this screen: show it only while the screen is focused.
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const newerConflictRef = useRef(false);

  const apply = useAdminOperation(async () => {
    if (!conflict) {
      return 'applied' as const;
    }
    try {
      const picked: Record<string, ConflictChoice> = {};
      for (const field of conflict.fields) {
        picked[field.name] = choices[field.name] ?? 'theirs';
      }
      await resolveDraftConflict(id, { seenRevision: conflict.serverRevision, choices: picked });
      return 'applied' as const;
    } catch (error) {
      if (error instanceof DraftConflictError) {
        newerConflictRef.current = true;
        setNewerConflict(error.conflict);
        setChoices({});
        return 'conflict' as const;
      }
      throw error;
    }
  });

  async function handleApply() {
    newerConflictRef.current = false;
    if (!(await apply.run())) {
      return;
    }
    // After "applied" the conflict is gone; after "conflict" the new one is on the screen and the hook goes back to idle.
    if (newerConflictRef.current) {
      apply.reset();
      return;
    }
    setNewerConflict(null);
    resource.reload();
  }

  async function openCompare() {
    let from = 'v2.1';
    try {
      from = (await getTemplateDetail(id)).current?.version ?? from;
    } catch {
      // Keep the default of the mock data.
    }
    router.push(Routes.admin.templateCompare(id, from, data?.session.version ?? 'v2.2'));
  }

  const version = data?.session.version ?? '';

  return (
    <AuthBackground>
      <AdminScreenHeader title={data ? `Bản nháp ${version}` : 'Bản nháp'} subtitle="Danh sách trường" onBack={() => router.back()} />

      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView resource={resource} emptyTitle="Không có bản nháp" errorTitle="Không tải được bản nháp">
          {(draft) => (
            <>
              <View style={conflict ? styles.dimmed : undefined}>
                {draft.session.fields.map((field) => (
                  <View
                    key={field.name}
                    accessible
                    accessibilityLabel={`${DIFF_KIND_LABEL[field.change]} ${field.name}: ${field.summary}`}
                    style={styles.fieldRow}>
                    <View style={styles.fieldText}>
                      <ThemedText style={styles.fieldName}>{field.name}</ThemedText>
                      <ThemedText themeColor="textSecondary" style={styles.fieldSummary}>
                        {field.summary}
                      </ThemedText>
                    </View>
                    <StatusTag label={DIFF_KIND_LABEL[field.change]} tone={KIND_TONE[field.change]} />
                  </View>
                ))}
              </View>
              {conflict ? null : <OperationStatus operation={apply} detail={`Áp dụng bản nháp ${version}`} />}
            </>
          )}
        </AdminResourceView>
      </ScrollView>

      {data && !conflict ? (
        <View style={[styles.footer, { paddingBottom: 8 + insets.bottom }]}>
          <Button label={`Xuất bản ${version}`} shape="pill" onPress={() => router.push(Routes.admin.templatePublish(id))} />
          <Button
            label="So sánh với v2.1"
            variant="secondary"
            shape="pill"
            onPress={() => {
              void openCompare();
            }}
          />
        </View>
      ) : null}

      {/* Back leaves the draft without writing anything: the conflict has no "cancel" button in the design, but the system Back must not trap the admin. */}
      <AdminSheetFrame visible={conflict !== null && focused} onRequestClose={() => router.back()}>
        {conflict ? (
          <>
            <View style={styles.headRow}>
              <View style={styles.headIcon}>
                <AntIcon name="SwapOutlined" size={16} color={Colors.warning} />
              </View>
              <ThemedText accessibilityRole="header" style={styles.headTitle}>
                Người khác vừa lưu bản nháp này
              </ThemedText>
            </View>
            <ThemedText themeColor="textSecondary" style={styles.headText}>
              {`${conflict.savedBy} lưu lúc ${conflict.savedAt}. Bạn mở bản từ ${conflict.openedAt}. Trường bị trùng: ${conflict.fields
                .map((field) => field.name)
                .join(', ')}.`}
            </ThemedText>
            {conflict.fields.map((field) => (
              <ConflictFieldCard
                key={field.name}
                field={field}
                savedBy={conflict.savedBy}
                choice={choices[field.name] ?? 'theirs'}
                onChoose={(next) => setChoices((current) => ({ ...current, [field.name]: next }))}
              />
            ))}
            <OperationStatus operation={apply} detail={`Áp dụng bản nháp ${version}`} />
            <Button
              label="Áp dụng và tiếp tục sửa"
              shape="pill"
              loading={apply.phase === 'running'}
              disabled={apply.phase === 'running'}
              onPress={() => {
                void handleApply();
              }}
            />
          </>
        ) : null}
      </AdminSheetFrame>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  // Design: the list behind the sheet is at 55 % opacity.
  dimmed: {
    opacity: 0.55,
  },
  fieldRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  fieldText: {
    flex: 1,
  },
  fieldName: {
    fontFamily: MONO_FONT,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  fieldSummary: {
    fontSize: 13,
    lineHeight: 19,
  },
  footer: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  // Design: 32 px, radius 10, soft orange fill.
  headIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.warningSoft,
  },
  headTitle: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  headText: {
    fontSize: 14,
    lineHeight: 21,
  },
});

export default mockOnlyScreen(AdminDraftScreen, 'Bản nháp');
