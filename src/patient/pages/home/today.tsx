import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  getDiaryWeek,
  getLatestScreening,
  getTodayOverview,
  isNoChronicRecordError,
  NO_CHRONIC_RECORD_MESSAGE,
  type DiaryWeek,
  type LatestScreening,
  type TodayOverview,
} from '@/patient/api/home';
import { getMyRecordList, openRecordOf } from '@/patient/api/my-records';
import { getRecordBranch } from '@/patient/api/record';
import { ApiError, getApiBaseUrl } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { PatientDiaryIllustration } from '@/patient/components/illustrations/patient-diary';
import { DayStrip } from '@/patient/components/day-strip';
import { TodoCard } from '@/patient/components/todo-card';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { MedicalRecordIllustration } from '@/shared/components/worklist/illustrations/medical-record';
import { Colors, FontFamily } from '@/shared/constants/theme';
import { Routes } from '@/routes';
import { getCurrentSession } from '@/shared/auth/session';

/** "Chào buổi sáng / trưa / chiều / tối" by the hour of the phone's clock. */
function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 11) {
    return 'Chào buổi sáng';
  }
  if (hour < 14) {
    return 'Chào buổi trưa';
  }
  return hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
}

/** "Nguyễn Thị M." gives "NM": the first letter of the first and of the last word. */
function initials(name: string): string {
  const words = name.replace(/\./g, '').split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return '';
  }
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
}

/**
 * Whether the patient may create a record (task 7.17). An open acute record also leaves the diary without one, so the list is
 * read. The card is extra: when the read fails it stays away.
 */
async function hasNoOpenRecord(): Promise<boolean> {
  try {
    return openRecordOf(await getMyRecordList()) === undefined;
  } catch (error) {
    console.warn('[today] getMyRecordList failed', error);
    return false;
  }
}

/** BN-60: the "Hôm nay" tab. Greeting, the diary card with the week, and the things to do. */
export default function TodayScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const name = getCurrentSession()?.patientName ?? '';
  const [week, setWeek] = useState<DiaryWeek | null>(null);
  const [overview, setOverview] = useState<TodayOverview | null>(null);
  const [screening, setScreening] = useState<LatestScreening | null>(null);
  const [failed, setFailed] = useState(false);
  /** No chronic (MAN) record yet: the diary card gives way to a note, the rest of the tab still shows. */
  const [noRecord, setNoRecord] = useState(false);
  /** With the backend: no open record of either type, so the patient can create one (task 7.17). */
  const [canDeclare, setCanDeclare] = useState(false);
  /** The diary read failed for another reason: only its card shows the error, the rest of the tab still shows. */
  const [diaryError, setDiaryError] = useState<string | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    setDiaryError(null);
    // Each section fails on its own: a diary error (e.g. an older deployed backend) must not hide the rest of the tab.
    const diary = getDiaryWeek()
      .then((nextWeek) => ({ week: nextWeek as DiaryWeek | null, error: null as string | null }))
      .catch((error: unknown) => {
        if (isNoChronicRecordError(error)) {
          return { week: null, error: null };
        }
        console.warn('[today] getDiaryWeek failed', error);
        const code = error instanceof ApiError && (error.errorKey ?? error.code) ? ` (${error.errorKey ?? error.code})` : '';
        const message = error instanceof Error && error.message ? error.message : 'Không tải được nhật ký.';
        return { week: null, error: `${message}${code}` };
      });
    // The warning is extra: when its read fails the rest of the tab still shows, just without it.
    const latestScreening = getLatestScreening().catch((error: unknown) => {
      console.warn('[today] getLatestScreening failed', error);
      return null;
    });
    // Task 6.4: the backend has no declaration progress or appointment, so with it the overview stays empty and its cards hide.
    const todayOverview = getApiBaseUrl() ? Promise.resolve(null) : getTodayOverview();
    Promise.all([diary, todayOverview, latestScreening])
      .then(([nextDiary, nextOverview, nextScreening]) => {
        setWeek(nextDiary.week);
        setDiaryError(nextDiary.error);
        const noChronicRecord = nextDiary.week === null && nextDiary.error === null;
        setNoRecord(noChronicRecord);
        setOverview(nextOverview);
        setScreening(nextScreening);
        return noChronicRecord && getApiBaseUrl() ? hasNoOpenRecord() : false;
      })
      .then(setCanDeclare)
      .catch((error: unknown) => {
        console.warn('[today] load failed', error);
        setFailed(true);
      });
  }, []);

  // Read again whenever the tab comes back into view, so a day saved on BN-61 shows here at once.
  useFocusEffect(load);

  function openRecord() {
    const branch = getRecordBranch();
    router.push(branch ? { pathname: '/record/map', params: { branch } } : '/intake/identity');
  }

  const todayKeyDone = week?.scoredToday ?? false;

  return (
    <AuthBackground>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <ThemedText style={styles.avatarText}>{initials(name)}</ThemedText>
          </View>
          <View style={styles.headerText}>
            <ThemedText themeColor="inkTertiary" style={styles.hello}>
              {greeting(new Date())}
            </ThemedText>
            <ThemedText accessibilityRole="header" style={styles.name}>
              {name}
            </ThemedText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Gọi hotline cấp cứu"
            onPress={() => router.push('/emergency')}
            style={styles.phone}>
            <AntIcon name="PhoneFilled" size={20} color={Colors.error} />
          </Pressable>
        </View>

        {failed ? (
          <View style={styles.failed}>
            <ThemedText style={styles.failedTitle}>Không tải được dữ liệu</ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.failedText}>
              Kiểm tra kết nối mạng rồi thử lại.
            </ThemedText>
            <Button shape="pill" variant="secondary" label="Thử lại" onPress={load} />
          </View>
        ) : null}

        {screening?.atRisk ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cảnh báo nguy cơ phản vệ, mở màn cấp cứu"
            onPress={() => router.push('/emergency')}
            style={({ pressed }) => [styles.alert, pressed && styles.pressed]}>
            <View style={styles.alertIcon}>
              <AntIcon name="ExclamationCircleFilled" size={20} color={Colors.error} />
            </View>
            <View style={styles.alertBody}>
              <ThemedText style={styles.failedTitle}>Lần sàng lọc gần nhất có nguy cơ phản vệ</ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.failedText}>
                {screening.dateLabel ? `Ngày ${screening.dateLabel}. ` : ''}
                {screening.emergencyPhone
                  ? `Nếu khó thở, sưng môi hoặc họng, gọi ngay ${screening.emergencyPhone}.`
                  : 'Nếu khó thở, sưng môi hoặc họng, gọi cấp cứu ngay.'}
              </ThemedText>
            </View>
            <AntIcon name="RightOutlined" size={14} color={Colors.error} />
          </Pressable>
        ) : null}

        {noRecord ? (
          <View style={styles.failed}>
            <ThemedText style={styles.failedTitle}>Nhật ký UAS7</ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.failedText}>
              {NO_CHRONIC_RECORD_MESSAGE}
            </ThemedText>
          </View>
        ) : null}

        {diaryError ? (
          <View style={styles.failed}>
            <ThemedText style={styles.failedTitle}>Không tải được nhật ký UAS7</ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.failedText}>
              {diaryError}
            </ThemedText>
            <Button shape="pill" variant="secondary" label="Thử lại" onPress={load} />
          </View>
        ) : null}

        {week ? (
          <View style={styles.hero}>
            <View pointerEvents="none" style={styles.heroClip}>
              <View style={styles.heroCircle} />
            </View>
            <View pointerEvents="none" style={styles.heroPicture}>
              <PatientDiaryIllustration size={180} />
            </View>
            <View style={styles.heroTitle}>
              <ThemedText themeColor="onPrimary" style={styles.heroSmall}>
                UAS7 · Ngày {week.dayNumber}/7
              </ThemedText>
              <ThemedText accessibilityRole="header" themeColor="onPrimary" style={styles.heroHeadline}>
                {todayKeyDone ? 'Hôm nay bạn đã điền nhật ký' : 'Hôm nay bạn chưa điền nhật ký'}
              </ThemedText>
            </View>
            <View style={styles.heroStrip}>
              <DayStrip entries={week.entries} todayIndex={week.todayIndex} />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={todayKeyDone ? 'Xem nhật ký tuần' : 'Điền nhật ký hôm nay'}
              onPress={() => router.push(todayKeyDone ? '/diary' : '/diary/day')}
              style={({ pressed }) => [styles.heroButton, pressed && styles.pressed]}>
              <ThemedText themeColor="primary" style={styles.heroButtonText}>
                {todayKeyDone ? 'Xem nhật ký tuần' : 'Điền nhật ký hôm nay'}
              </ThemedText>
            </Pressable>
          </View>
        ) : null}

        {overview || (getApiBaseUrl() && !failed) ? (
          <View style={styles.todos}>
            <ThemedText accessibilityRole="header" style={styles.todosTitle}>
              Việc cần làm
            </ThemedText>
            {overview ? (
              <>
                <Pressable accessibilityRole="button" accessibilityLabel="Bệnh án mạn tính" onPress={openRecord} style={styles.record}>
                  <View style={styles.recordPicture}>
                    <MedicalRecordIllustration size={66} />
                  </View>
                  <View style={styles.recordBody}>
                    <View style={styles.recordRow}>
                      <ThemedText style={styles.recordTitle}>Bệnh án mạn tính</ThemedText>
                      <ThemedText themeColor="primary" style={styles.recordCount}>
                        {overview.recordDone}/{overview.recordTotal}
                      </ThemedText>
                    </View>
                    <View
                      accessibilityRole="progressbar"
                      accessibilityValue={{ min: 0, max: overview.recordTotal, now: overview.recordDone }}
                      style={styles.track}>
                      <LinearGradient
                        colors={[Colors.primary, Colors.accent]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={[styles.fill, { width: `${Math.round((overview.recordDone / overview.recordTotal) * 100)}%` }]}
                      />
                    </View>
                  </View>
                </Pressable>
                <TodoCard
                  icon="CalendarOutlined"
                  title="Trả lời B.9 trước tái khám"
                  subtitle={overview.appointmentLine}
                  onPress={() => router.push('/appointment')}
                />
              </>
            ) : null}
            {canDeclare ? (
              <TodoCard
                icon="FormOutlined"
                title="Khai báo bệnh"
                subtitle="Trả lời một câu để tạo hồ sơ trước buổi khám"
                onPress={() => router.push(Routes.patient.newRecord)}
              />
            ) : null}
            <TodoCard
              icon="PictureOutlined"
              title="Tổn thương da"
              subtitle="Ghi lại đợt bùng phát, vị trí và ảnh"
              onPress={() => router.push('/lesions/list')}
            />
          </View>
        ) : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.peachSoft,
  },
  avatarText: {
    color: Colors.peachInk,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  hello: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
  name: {
    fontFamily: FontFamily.heading,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 700,
  },
  phone: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.errorSoft,
  },
  failed: {
    gap: 8,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    backgroundColor: Colors.errorSoft,
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    backgroundColor: Colors.errorSoft,
  },
  alertIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  alertBody: {
    flex: 1,
    gap: 2,
  },
  failedTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  failedText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  // Design: the picture hangs 44 px above the card, so the card starts 40 px lower than the rhythm of the screen.
  hero: {
    marginTop: 40,
    gap: 14,
    padding: 18,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    // Design: 0 12px 24px -10px rgba(75,75,163,.6).
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 8,
  },
  heroClip: {
    ...StyleSheet.absoluteFill,
    borderRadius: 24,
    overflow: 'hidden',
  },
  heroCircle: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: Colors.accent,
    opacity: 0.9,
  },
  heroPicture: {
    position: 'absolute',
    right: -26,
    top: -44,
    zIndex: 1,
    transform: [{ rotate: '12deg' }],
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
  },
  heroTitle: {
    gap: 2,
    zIndex: 2,
  },
  heroSmall: {
    fontSize: 13,
    lineHeight: 19,
    opacity: 0.9,
  },
  heroHeadline: {
    maxWidth: 180,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
  heroStrip: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: Colors.background,
  },
  // `alignItems: 'stretch'` + centred text: the label fills the button, so Android does not cut its last word
  // ("Điền nhật ký hôm nay" showed as "... hôm"). Same fix as the role tabs and BnToggle.
  heroButton: {
    height: 52,
    borderRadius: 26,
    alignItems: 'stretch',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  heroButtonText: {
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  pressed: {
    opacity: 0.85,
  },
  todos: {
    gap: 10,
  },
  todosTitle: {
    fontSize: 17,
    lineHeight: 26,
    fontWeight: 600,
  },
  record: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  // Design: a 66 px picture turned 10 degrees that sticks out 8 px of the card.
  recordPicture: {
    margin: -8,
    marginLeft: 0,
    transform: [{ rotate: '10deg' }],
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  recordBody: {
    flex: 1,
    gap: 6,
  },
  recordRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  recordTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  recordCount: {
    fontSize: 13,
    lineHeight: 22,
    fontWeight: 600,
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: Colors.fillTertiary,
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
});
