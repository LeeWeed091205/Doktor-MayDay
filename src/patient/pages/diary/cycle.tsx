import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isNoChronicRecordError, NO_CHRONIC_RECORD_MESSAGE } from '@/patient/api/home';
import {
  getUas7CycleDetail,
  saveUas7CycleDay,
  setUas7CycleStatus,
  type Uas7CycleDay,
  type Uas7CycleDetail,
} from '@/patient/api/uas7-history';
import { ChipGrid, ScoreChoiceRow } from '@/patient/components/score-choice';
import { ApiError } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { ITCH_OPTIONS, PAPULE_OPTIONS, type Rating } from '@/patient/logic/uas7';

const STATUS_COLORS = {
  active: Colors.primary,
  done: Colors.success,
  cancelled: Colors.inkTertiary,
} as const;

function errorMessage(error: unknown, fallback: string): string {
  if (isNoChronicRecordError(error)) return NO_CHRONIC_RECORD_MESSAGE;
  return error instanceof ApiError ? error.message : fallback;
}

/** P4: one 7-day cycle: its total, the seven days (editable once they have come) and finishing or cancelling the cycle. */
export default function DiaryCycleScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const cycleId = typeof id === 'string' ? id : '';
  const [detail, setDetail] = useState<Uas7CycleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [papules, setPapules] = useState<Rating | undefined>();
  const [itch, setItch] = useState<Rating | undefined>();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<'done' | 'cancelled' | null>(null);

  const load = useCallback(() => {
    setFailed(null);
    setLoading(true);
    getUas7CycleDetail(cycleId)
      .then(setDetail)
      .catch((error: unknown) => setFailed(errorMessage(error, 'Không tải được dữ liệu')))
      .finally(() => setLoading(false));
  }, [cycleId]);

  // Same pattern as the other diary screens: read on focus, so a day saved elsewhere shows on return.
  useFocusEffect(load);

  function startEdit(day: Uas7CycleDay) {
    setEditing(day.date);
    setPapules(day.entry?.papules);
    setItch(day.entry?.itch);
    setActionError(null);
  }

  async function handleSave(date: string) {
    if (papules === undefined || itch === undefined) return;
    setBusy(true);
    setActionError(null);
    try {
      setDetail(await saveUas7CycleDay(cycleId, date, { papules, itch }));
      setEditing(null);
    } catch (error) {
      setActionError(errorMessage(error, 'Chưa lưu được. Kiểm tra kết nối mạng rồi thử lại.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleStatus(status: 'done' | 'cancelled') {
    setBusy(true);
    setActionError(null);
    try {
      await setUas7CycleStatus(cycleId, status);
      setConfirming(null);
      setEditing(null);
      load();
    } catch (error) {
      setActionError(errorMessage(error, 'Chưa đổi được trạng thái. Kiểm tra kết nối mạng rồi thử lại.'));
      setConfirming(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthBackground>
      <View style={[styles.header, { marginTop: insets.top }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.back()} style={styles.back}>
          <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
        </Pressable>
        <ThemedText accessibilityRole="header" style={styles.headerTitle}>
          Chu kỳ UAS7
        </ThemedText>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {loading && !detail ? <ActivityIndicator color={Colors.primary} style={styles.spinner} /> : null}
        {failed ? (
          <View style={styles.failed}>
            <ThemedText style={styles.failedTitle}>{failed}</ThemedText>
            <Button shape="pill" variant="secondary" label="Thử lại" onPress={load} />
          </View>
        ) : null}
        {detail ? (
          <>
            <View style={styles.summary}>
              <View style={styles.summaryText}>
                <ThemedText style={styles.range}>{detail.cycle.rangeLabel}</ThemedText>
                <ThemedText style={[styles.status, { color: STATUS_COLORS[detail.cycle.status] }]}>
                  {detail.cycle.statusLabel}
                </ThemedText>
                <ThemedText themeColor="textSecondary" style={styles.small}>
                  Mức độ {detail.levelLabel.toLowerCase()}
                </ThemedText>
              </View>
              <View accessible accessibilityLabel={`Tổng điểm ${detail.total} trên 42`} style={styles.total}>
                <ThemedText themeColor="primary" style={styles.totalValue}>
                  {detail.total}
                </ThemedText>
                <ThemedText themeColor="textSecondary" style={styles.small}>
                  / 42
                </ThemedText>
              </View>
            </View>

            <View>
              {detail.days.map((day) => {
                const isEditing = editing === day.date;
                const future = !day.editable && day.entry == null && detail.cycle.status === 'active';
                const text = day.entry
                  ? `HSS ${day.entry.papules} · ISS ${day.entry.itch} · ${day.total ?? 0} điểm`
                  : future
                    ? 'Chưa đến'
                    : 'Chưa điền';
                return (
                  <View key={day.date} style={styles.dayBlock}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Ngày ${day.dayNumber}, ${day.label}, ${text}`}
                      accessibilityState={{ disabled: !day.editable }}
                      disabled={!day.editable}
                      onPress={() => (isEditing ? setEditing(null) : startEdit(day))}
                      style={({ pressed }) => [styles.dayRow, pressed && styles.pressed]}>
                      <View style={styles.dayText}>
                        <ThemedText style={styles.dayLabel}>{day.label}</ThemedText>
                        <ThemedText themeColor="textSecondary" style={styles.small}>
                          {text}
                        </ThemedText>
                      </View>
                      {day.editable ? <AntIcon name={isEditing ? 'UpOutlined' : 'EditOutlined'} size={16} color={Colors.primary} /> : null}
                    </Pressable>
                    {isEditing ? (
                      <View style={styles.editor}>
                        <ThemedText style={styles.dayLabel}>Số sẩn phù</ThemedText>
                        <View accessibilityRole="radiogroup" style={styles.options}>
                          {PAPULE_OPTIONS.map((option) => (
                            <ScoreChoiceRow
                              key={option.value}
                              label={option.label}
                              points={option.value}
                              selected={papules === option.value}
                              onPress={() => setPapules(option.value)}
                            />
                          ))}
                        </View>
                        <ThemedText style={styles.dayLabel}>Mức độ ngứa</ThemedText>
                        <ChipGrid
                          accessibilityLabel={`Mức độ ngứa ${day.label}`}
                          options={ITCH_OPTIONS}
                          value={itch}
                          onChange={setItch}
                        />
                        <Button
                          shape="pill"
                          label="Lưu"
                          loading={busy}
                          disabled={papules === undefined || itch === undefined}
                          onPress={() => handleSave(day.date)}
                        />
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>

            {actionError ? (
              <ThemedText themeColor="error" style={styles.small}>
                {actionError}
              </ThemedText>
            ) : null}

            {detail.cycle.status === 'active' ? (
              confirming ? (
                <View style={styles.confirm}>
                  <ThemedText style={styles.dayLabel}>Bạn chắc chắn?</ThemedText>
                  <Button
                    shape="pill"
                    variant={confirming === 'cancelled' ? 'destructive' : 'primary'}
                    label="Xác nhận"
                    loading={busy}
                    onPress={() => handleStatus(confirming)}
                  />
                  <Button shape="pill" variant="secondary" label="Không" disabled={busy} onPress={() => setConfirming(null)} />
                </View>
              ) : (
                <View style={styles.confirm}>
                  <Button
                    shape="pill"
                    label="Hoàn thành chu kỳ"
                    onPress={() => {
                      setActionError(null);
                      setConfirming('done');
                    }}
                  />
                  <Button
                    shape="pill"
                    variant="secondary"
                    label="Huỷ chu kỳ"
                    onPress={() => {
                      setActionError(null);
                      setConfirming('cancelled');
                    }}
                  />
                </View>
              )
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 8,
    paddingRight: 16,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
  content: {
    gap: 16,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  spinner: {
    padding: 24,
  },
  failed: {
    gap: 8,
    padding: 16,
  },
  failedTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    backgroundColor: Colors.primarySoft,
  },
  summaryText: {
    flex: 1,
  },
  range: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  status: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  total: {
    alignItems: 'center',
  },
  totalValue: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: 700,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  dayBlock: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  dayRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dayText: {
    flex: 1,
  },
  dayLabel: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  pressed: {
    opacity: 0.85,
  },
  editor: {
    gap: 10,
    paddingBottom: 14,
  },
  options: {
    gap: 8,
  },
  confirm: {
    gap: 10,
  },
});
