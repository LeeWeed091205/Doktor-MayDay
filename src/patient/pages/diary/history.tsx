import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Line, Rect, Svg, Text as SvgText } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { addDays, isNoChronicRecordError, NO_CHRONIC_RECORD_MESSAGE, ymd } from '@/patient/api/home';
import {
  createUas7Cycle,
  getUas7History,
  weekdayLabel,
  type Uas7Cycle,
  type Uas7DailyPoint,
  type Uas7History,
} from '@/patient/api/uas7-history';
import { ApiError } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

const CHART_HEIGHT = 170;
const CHART_LEFT = 24;
const CHART_TOP = 8;
const CHART_BOTTOM = 22;
const MAX_SCORE = 6;
const START_DAY_CHOICES = 7;

const STATUS_COLORS: Record<Uas7Cycle['status'], string> = {
  active: Colors.primary,
  done: Colors.success,
  cancelled: Colors.inkTertiary,
};

/** Bars of the daily score (0 to 6) for the last 28 days. A day without a score is a short grey stub. */
function ScoreChart({ points, width }: { points: Uas7DailyPoint[]; width: number }) {
  const plotWidth = width - CHART_LEFT;
  const plotHeight = CHART_HEIGHT - CHART_TOP - CHART_BOTTOM;
  const slot = plotWidth / points.length;
  const barWidth = Math.max(2, slot - 3);
  const yOf = (value: number) => CHART_TOP + plotHeight * (1 - value / MAX_SCORE);

  const scored = points.filter((point) => point.total != null);
  const average = scored.length ? scored.reduce((sum, point) => sum + (point.total ?? 0), 0) / scored.length : 0;
  const summary = scored.length
    ? `Biểu đồ điểm 28 ngày qua. Có điểm ${scored.length} ngày, trung bình ${average.toFixed(1).replace('.', ',')} trên 6.`
    : 'Biểu đồ điểm 28 ngày qua. Chưa có ngày nào có điểm.';

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={summary}>
      <Svg width={width} height={CHART_HEIGHT}>
        {[0, 2, 4, 6].map((tick) => (
          <Line key={tick} x1={CHART_LEFT} x2={width} y1={yOf(tick)} y2={yOf(tick)} stroke={Colors.borderSecondary} strokeWidth={1} />
        ))}
        {[0, 2, 4, 6].map((tick) => (
          <SvgText key={`t${tick}`} x={CHART_LEFT - 6} y={yOf(tick) + 4} fontSize={11} fill={Colors.inkTertiary} textAnchor="end">
            {tick}
          </SvgText>
        ))}
        {points.map((point, index) => {
          const x = CHART_LEFT + index * slot + (slot - barWidth) / 2;
          const value = point.total ?? 0;
          const height = point.total == null ? 3 : Math.max(2, plotHeight * (value / MAX_SCORE));
          return (
            <Rect
              key={point.date}
              x={x}
              y={CHART_TOP + plotHeight - height}
              width={barWidth}
              height={height}
              rx={1.5}
              fill={point.total == null ? Colors.fill : Colors.primary}
            />
          );
        })}
        {points.map((point, index) =>
          index % 7 === 0 ? (
            <SvgText
              key={`l${point.date}`}
              x={CHART_LEFT + index * slot}
              y={CHART_HEIGHT - 6}
              fontSize={11}
              fill={Colors.inkTertiary}>
              {point.label}
            </SvgText>
          ) : null,
        )}
      </Svg>
    </View>
  );
}

/** P3: daily score chart of the last 28 days, the list of 7-day cycles and the way to start a new one. */
export default function DiaryHistoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const [history, setHistory] = useState<Uas7History | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [noRecord, setNoRecord] = useState(false);
  const [picking, setPicking] = useState(false);
  const [startDate, setStartDate] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    setLoading(true);
    getUas7History()
      .then((loaded) => {
        setNoRecord(false);
        setHistory(loaded);
      })
      .catch((error: unknown) => {
        if (isNoChronicRecordError(error)) {
          setHistory(null);
          setNoRecord(true);
        } else {
          setFailed(true);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useFocusEffect(load);

  const today = new Date();
  const choices = Array.from({ length: START_DAY_CHOICES }, (_, back) => {
    const day = addDays(today, -back);
    const label = back === 0 ? 'Hôm nay' : back === 1 ? 'Hôm qua' : weekdayLabel(day);
    return { date: ymd(day), label };
  });

  async function handleCreate() {
    if (startDate == null) return;
    setCreating(true);
    setCreateError(null);
    try {
      const created = await createUas7Cycle(startDate);
      setPicking(false);
      setStartDate(null);
      router.push({ pathname: '/diary/cycle', params: { id: created.id } });
    } catch (error) {
      setCreateError(
        isNoChronicRecordError(error)
          ? NO_CHRONIC_RECORD_MESSAGE
          : error instanceof ApiError
            ? error.message
            : 'Chưa tạo được chu kỳ. Kiểm tra kết nối mạng rồi thử lại.',
      );
    } finally {
      setCreating(false);
    }
  }

  const chartWidth = Math.max(200, windowWidth - 48);

  return (
    <AuthBackground>
      <View style={[styles.header, { marginTop: insets.top }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.back()} style={styles.back}>
          <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
        </Pressable>
        <ThemedText accessibilityRole="header" style={styles.headerTitle}>
          Lịch sử UAS7
        </ThemedText>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {loading && !history ? <ActivityIndicator color={Colors.primary} style={styles.spinner} /> : null}
        {failed ? (
          <View style={styles.failed}>
            <ThemedText style={styles.failedTitle}>Không tải được dữ liệu</ThemedText>
            <Button shape="pill" variant="secondary" label="Thử lại" onPress={load} />
          </View>
        ) : null}
        {noRecord ? (
          <View style={styles.failed}>
            <ThemedText style={styles.failedTitle}>{NO_CHRONIC_RECORD_MESSAGE}</ThemedText>
          </View>
        ) : null}
        {history ? (
          <>
            <View style={styles.block}>
              <ThemedText accessibilityRole="header" style={styles.sectionTitle}>
                Điểm 28 ngày qua
              </ThemedText>
              <ScoreChart points={history.points} width={chartWidth} />
            </View>
            <View>
              <ThemedText accessibilityRole="header" style={[styles.sectionTitle, styles.listTitle]}>
                Chu kỳ 7 ngày
              </ThemedText>
              {history.cycles.length === 0 ? (
                <ThemedText themeColor="textSecondary" style={styles.small}>
                  Chưa có chu kỳ nào.
                </ThemedText>
              ) : null}
              {history.cycles.map((cycle) => (
                <Pressable
                  key={cycle.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Chu kỳ ${cycle.rangeLabel}, ${cycle.statusLabel}, ${cycle.validDays}/7 ngày hợp lệ`}
                  onPress={() => router.push({ pathname: '/diary/cycle', params: { id: cycle.id } })}
                  style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                  <View style={styles.rowText}>
                    <ThemedText style={styles.rowTitle}>{cycle.rangeLabel}</ThemedText>
                    <ThemedText themeColor="textSecondary" style={styles.small}>
                      {cycle.validDays}/7 ngày hợp lệ
                    </ThemedText>
                  </View>
                  <ThemedText style={[styles.status, { color: STATUS_COLORS[cycle.status] }]}>{cycle.statusLabel}</ThemedText>
                  <AntIcon name="RightOutlined" size={14} color={Colors.inkTertiary} />
                </Pressable>
              ))}
            </View>
            {history.hasActiveCycle ? (
              <ThemedText themeColor="textSecondary" style={styles.small}>
                Bạn đang có một chu kỳ theo dõi. Hoàn thành hoặc huỷ chu kỳ đó trước khi tạo chu kỳ mới.
              </ThemedText>
            ) : picking ? (
              <View style={styles.panel}>
                <ThemedText style={styles.rowTitle}>Chu kỳ bắt đầu từ ngày nào?</ThemedText>
                <View accessibilityRole="radiogroup" style={styles.chips}>
                  {choices.map((choice) => {
                    const selected = startDate === choice.date;
                    return (
                      <Pressable
                        key={choice.date}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        onPress={() => setStartDate(choice.date)}
                        style={[styles.chip, selected && styles.chipSelected]}>
                        <ThemedText style={[styles.chipText, selected && styles.chipTextSelected]}>{choice.label}</ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
                {createError ? (
                  <ThemedText themeColor="error" style={styles.small}>
                    {createError}
                  </ThemedText>
                ) : null}
                <Button shape="pill" label="Tạo" loading={creating} disabled={startDate == null} onPress={handleCreate} />
                <Button
                  shape="pill"
                  variant="secondary"
                  label="Không"
                  disabled={creating}
                  onPress={() => {
                    setPicking(false);
                    setCreateError(null);
                  }}
                />
              </View>
            ) : (
              <Button shape="pill" label="Tạo chu kỳ mới" onPress={() => setPicking(true)} />
            )}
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
  block: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  listTitle: {
    marginBottom: 4,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  status: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 600,
  },
  pressed: {
    opacity: 0.85,
  },
  panel: {
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    backgroundColor: Colors.background,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
  chipTextSelected: {
    color: Colors.primary,
    fontWeight: 600,
  },
});
