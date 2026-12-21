import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getDiaryWeek, isNoChronicRecordError, NO_CHRONIC_RECORD_MESSAGE, type DiaryWeek } from '@/patient/api/home';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { DayStrip } from '@/patient/components/day-strip';
import { ScoreRing } from '@/patient/components/score-ring';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { DAY_KEYS, DAY_NAMES, dayState } from '@/patient/logic/uas7';

/** BN-62: the week of the UAS7 diary: score, the seven days, a late-entry offer for a forgotten day, earlier weeks. */
export default function DiaryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [week, setWeek] = useState<DiaryWeek | null>(null);
  const [failed, setFailed] = useState(false);
  const [noRecord, setNoRecord] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getDiaryWeek()
      .then((loaded) => {
        setNoRecord(false);
        setWeek(loaded);
      })
      .catch((error: unknown) => {
        if (isNoChronicRecordError(error)) {
          setWeek(null);
          setNoRecord(true);
        } else {
          setFailed(true);
        }
      });
  }, []);

  // Read again when the screen comes back into view, so a day saved on BN-61 shows here at once.
  useFocusEffect(load);

  // Only a day the backend still takes: not before the start of the active cycle (BE-12).
  const missedKey = week
    ? DAY_KEYS.find(
        (key, index) => index >= (week.backfillFrom ?? 0) && dayState(week.entries[key], index, week.todayIndex) === 'missed',
      )
    : undefined;

  return (
    <AuthBackground>
      <View style={[styles.header, { marginTop: insets.top }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.back()} style={styles.back}>
          <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
        </Pressable>
        <ThemedText accessibilityRole="header" style={styles.headerTitle}>
          Nhật ký UAS7
        </ThemedText>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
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
        {week ? (
          <>
            <ScoreRing score={week.score} weekLabel={week.weekLabel} level={week.levelLabel} sentToDoctor={week.sentToDoctor} />
            <View style={styles.block}>
              <ThemedText accessibilityRole="header" style={styles.sectionTitle}>
                Tuần này
              </ThemedText>
              <DayStrip
                entries={week.entries}
                todayIndex={week.todayIndex}
                onSelectDay={(day) => router.push({ pathname: '/diary/day', params: { day } })}
              />
            </View>
            {missedKey ? (
              <View style={styles.notice}>
                <View style={styles.noticeTop}>
                  <View style={styles.noticeTile}>
                    <AntIcon name="ClockCircleFilled" size={16} color={Colors.warning} />
                  </View>
                  <View style={styles.noticeText}>
                    <ThemedText style={styles.noticeTitle}>Bạn quên điền {DAY_NAMES[missedKey]}</ThemedText>
                    <ThemedText themeColor="textSecondary" style={styles.noticeBody}>
                      Được điền bù cho ngày hôm trước. Sau đó ngày này tính là thiếu.
                    </ThemedText>
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Điền bù ${DAY_NAMES[missedKey]}`}
                  onPress={() => router.push({ pathname: '/diary/day', params: { day: missedKey } })}
                  style={({ pressed }) => [styles.noticeButton, pressed && styles.pressed]}>
                  <ThemedText style={styles.noticeButtonText}>Điền bù {DAY_NAMES[missedKey]}</ThemedText>
                </Pressable>
              </View>
            ) : null}
            <View>
              <ThemedText accessibilityRole="header" style={[styles.sectionTitle, styles.previousTitle]}>
                Các tuần trước
              </ThemedText>
              {week.previousWeeks.map((previous) => (
                <View key={previous.range} style={styles.previousRow}>
                  <ThemedText style={styles.previousRange}>{previous.range}</ThemedText>
                  <ThemedText themeColor="textSecondary" style={styles.previousLevel}>
                    {previous.levelLabel}
                  </ThemedText>
                  <ThemedText themeColor="primary" style={styles.previousScore}>
                    {previous.score}
                  </ThemedText>
                </View>
              ))}
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push('/diary/history')}
                style={({ pressed }) => [styles.historyLink, pressed && styles.pressed]}>
                <ThemedText themeColor="primary" style={styles.historyLinkText}>
                  Xem lịch sử và chu kỳ UAS7
                </ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push('/diary/aas7')}
                style={({ pressed }) => [styles.historyLink, pressed && styles.pressed]}>
                <ThemedText themeColor="primary" style={styles.historyLinkText}>
                  Bị sưng phù? Ghi nhật ký AAS7
                </ThemedText>
              </Pressable>
            </View>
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
    paddingBottom: 16,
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
  notice: {
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.background,
    shadowColor: Colors.warningCardShadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 7,
    elevation: 2,
  },
  noticeTop: {
    flexDirection: 'row',
    gap: 10,
  },
  noticeTile: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.warningSoft,
  },
  noticeText: {
    flex: 1,
  },
  noticeTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  noticeBody: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  noticeButton: {
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.warningDashed,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeButtonText: {
    color: Colors.warning,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
  pressed: {
    opacity: 0.85,
  },
  historyLink: {
    minHeight: 44,
    justifyContent: 'center',
  },
  historyLinkText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
  previousTitle: {
    marginBottom: 4,
  },
  previousRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  previousRange: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  previousLevel: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  previousScore: {
    minWidth: 44,
    textAlign: 'right',
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
  },
});
