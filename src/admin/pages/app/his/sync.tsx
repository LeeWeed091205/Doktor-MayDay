import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  DEFAULT_HIS_SYNC_RANGE,
  getHisSyncJob,
  HIS_SYNC_SCOPE_LABEL,
  startHisSync,
  stopHisSync,
  type HisSyncJob,
  type HisSyncScope,
} from '@/admin/api/his';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminReasonSheet } from '@/admin/components/reason-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { SyncProgressBlock } from '@/admin/components/sync-progress';
import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { FilterChip } from '@/shared/components/ui/filter-chip';
import { Colors } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

const SCOPES: HisSyncScope[] = ['admin', 'lab', 'appointments'];
// Design (AD-61): "Hành chính" and "Cận lâm sàng" are chosen, "Lịch hẹn" is not.
const DEFAULT_SCOPE: HisSyncScope[] = ['admin', 'lab'];
const POLL_MS = 1000;

type Sheet = 'start' | 'stop';

/** A date box of AD-61. ASSUMPTION [Inference]: display only, the design draws no date picker (see the SUMMARY). */
function DateBox({ label, value }: { label: string; value: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.dateField}>
      <ThemedText themeColor="inkSecondary" style={styles.dateLabel}>
        {label}
      </ThemedText>
      <View style={styles.dateBox}>
        <ThemedText numberOfLines={1} style={styles.dateValue}>
          {value}
        </ThemedText>
        <ThemedText themeColor="inkTertiary" style={styles.dateCaret}>
          ▾
        </ThemedText>
      </View>
    </View>
  );
}

/**
 * AD-61 "Đồng bộ thủ công": choose the scope, start a run (reason required), watch its progress and stop it (reason required).
 * The run lives in `his.ts`, so leaving the screen and coming back shows the same run; while it runs the screen asks for the
 * state every second and keeps the old numbers when a poll fails.
 */
function AdminHisSyncScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(getHisSyncJob);
  // `undefined`: nothing newer than the first load. A started, stopped or polled job replaces it.
  const [live, setLive] = useState<HisSyncJob | null | undefined>(undefined);
  const loaded = resource.state.kind === 'ready' ? resource.state.data : null;
  const job = live !== undefined ? live : loaded;
  const running = job?.status === 'running';

  const [scope, setScope] = useState<HisSyncScope[]>(DEFAULT_SCOPE);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const reasonRef = useRef('');
  const jobIdRef = useRef('');

  const startOperation = useAdminOperation(async () => {
    const started = await startHisSync({ range: DEFAULT_HIS_SYNC_RANGE, scope, reason: reasonRef.current });
    setLive(started);
    return started;
  });
  const stopOperation = useAdminOperation(async () => {
    const stopped = await stopHisSync({ jobId: jobIdRef.current, reason: reasonRef.current });
    setLive(stopped);
    return stopped;
  });
  const busy = startOperation.phase === 'running' || stopOperation.phase === 'running';

  // While a run is in progress, ask for its state every second. `active` stops an answer from landing after the screen is gone.
  useEffect(() => {
    if (!running) {
      return;
    }
    let active = true;
    const timer = setInterval(() => {
      getHisSyncJob()
        .then((next) => {
          if (active) {
            setLive(next);
          }
        })
        .catch(() => {
          // A failed poll keeps the numbers that are on screen.
        });
    }, POLL_MS);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [running]);

  function toggleScope(item: HisSyncScope) {
    setScope((current) => (current.includes(item) ? current.filter((value) => value !== item) : [...current, item]));
  }

  function confirm(reason: string) {
    reasonRef.current = reason;
    if (sheet === 'start') {
      setSheet(null);
      void startOperation.run();
    } else if (sheet === 'stop' && job) {
      jobIdRef.current = job.jobId;
      setSheet(null);
      void stopOperation.run();
    }
  }

  const shownScope = running && job ? job.scope : scope;

  return (
    <AuthBackground>
      <AdminScreenHeader title="Đồng bộ thủ công" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Needs designer sign-off: "Không tải được lần đồng bộ" is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được lần đồng bộ">
          {() => (
            <>
              <View style={styles.dates}>
                <DateBox label="Từ" value={DEFAULT_HIS_SYNC_RANGE.from} />
                <DateBox label="Đến" value={DEFAULT_HIS_SYNC_RANGE.to} />
              </View>

              <View style={styles.scopeBlock}>
                <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.group}>
                  PHẠM VI
                </ThemedText>
                <View style={styles.chips}>
                  {SCOPES.map((item) => (
                    <FilterChip
                      key={item}
                      label={HIS_SYNC_SCOPE_LABEL[item]}
                      selected={shownScope.includes(item)}
                      disabled={running || busy}
                      onPress={() => toggleScope(item)}
                    />
                  ))}
                </View>
              </View>

              {job ? <SyncProgressBlock job={job} /> : null}

              {running ? (
                <View style={styles.info}>
                  <AntIcon name="InfoCircleFilled" size={16} color={Colors.primary} />
                  {/* SPEC text. ASSUMPTION: the admin app has no Thông báo screen yet and this screen sends none (see the SUMMARY). */}
                  <ThemedText style={styles.infoText}>Có thể rời màn này. Kết quả báo trong Thông báo khi hoàn tất.</ThemedText>
                </View>
              ) : null}

              {/* Needs designer sign-off: the three status lines are the agent's wording. */}
              <OperationStatus operation={startOperation} detail="Đồng bộ thủ công HIS" />
              <OperationStatus operation={stopOperation} detail="Dừng đồng bộ HIS" />
            </>
          )}
        </AdminResourceView>
      </ScrollView>

      {resource.state.kind === 'ready' ? (
        <View style={[styles.actionBar, { paddingBottom: 8 + insets.bottom }]}>
          {running ? (
            <Button label="Dừng đồng bộ" shape="pill" variant="secondary" disabled={busy} onPress={() => setSheet('stop')} />
          ) : (
            // Needs designer sign-off: the design draws only the running state, so this button is the agent's addition.
            <Button
              label="Bắt đầu đồng bộ"
              shape="pill"
              disabled={busy || scope.length === 0}
              onPress={() => setSheet('start')}
            />
          )}
        </View>
      ) : null}

      <AdminReasonSheet
        visible={sheet !== null}
        destructive={sheet === 'stop'}
        busy={busy}
        // Needs designer sign-off: both sheet titles and the confirm label are the agent's wording.
        title={sheet === 'stop' ? 'Dừng đồng bộ?' : 'Bắt đầu đồng bộ thủ công'}
        confirmLabel={sheet === 'stop' ? 'Dừng đồng bộ' : 'Bắt đầu đồng bộ'}
        onConfirm={confirm}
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
  dates: {
    flexDirection: 'row',
    gap: 12,
  },
  dateField: {
    flex: 1,
    gap: 6,
  },
  dateLabel: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 500,
  },
  // Design: min height 48, radius 12, 1 px border, padding 0 14.
  dateBox: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
  },
  dateValue: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontVariant: ['tabular-nums'],
  },
  dateCaret: {
    fontSize: 14,
    lineHeight: 14,
  },
  scopeBlock: {
    gap: 8,
  },
  group: {
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  info: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  actionBar: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(AdminHisSyncScreen, 'Đồng bộ thủ công');
