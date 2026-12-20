import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getMyRecords, type MyRecords } from '@/patient/api/home';
import { isMyRecordList, type MyRecordList } from '@/patient/api/my-records';
import { getRecordBranch } from '@/patient/api/record';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { PatientLoadFailedIllustration } from '@/patient/components/illustrations/patient-load-failed';
import { RecordCard } from '@/patient/components/record-card';
import { MyRecordCards } from '@/patient/components/records/my-record-cards';
import { RecordRow } from '@/patient/components/record-row';
import { SkeletonRows } from '@/patient/components/skeleton-block';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { MedicalRecordIllustration } from '@/shared/components/worklist/illustrations/medical-record';
import { Colors, FontFamily } from '@/shared/constants/theme';

type State =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'empty' }
  | { kind: 'data'; records: MyRecords }
  /** With the backend (task 6.6): the records grouped from the exam history, possibly none. */
  | { kind: 'list'; list: MyRecordList };

/**
 * BN-64 "Hồ sơ của tôi" and its states: BN-71 while loading (grey rows) and when the read fails ("Thử lại"; nothing the patient
 * already typed is touched), BN-70 when there are no records yet. The record row opens the section map of the branch the patient is
 * declaring (the intake first when there is no draft); the photos and the sent records have no screen yet, so they are drawn and
 * do nothing when pressed.
 *
 * With EXPO_PUBLIC_API_URL the tab shows the patient's records from the backend instead (task 6.6), each opening P12; there is
 * no "Bắt đầu khai báo" there, since the backend does not let the patient write a declaration (BE-8).
 */
export default function RecordsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<State>({ kind: 'loading' });

  const load = useCallback(() => {
    setState({ kind: 'loading' });
    getMyRecords()
      .then((records) => {
        if (isMyRecordList(records)) setState({ kind: 'list', list: records });
        else setState(records ? { kind: 'data', records } : { kind: 'empty' });
      })
      .catch(() => setState({ kind: 'error' }));
  }, []);

  useFocusEffect(load);

  function openRecord() {
    const branch = getRecordBranch();
    router.push(branch ? { pathname: '/record/map', params: { branch } } : '/intake/identity');
  }

  return (
    <AuthBackground>
      <ScrollView
        contentContainerStyle={[styles.content, state.kind === 'data' ? styles.contentData : styles.contentState, { paddingTop: insets.top + 8 }]}>
        <ThemedText accessibilityRole="header" style={styles.title}>
          Hồ sơ của tôi
        </ThemedText>

        {state.kind === 'loading' ? <SkeletonRows /> : null}

        {state.kind === 'error' ? (
          <>
            <SkeletonRows />
            <View style={[styles.center, styles.errorCenter]}>
              <PatientLoadFailedIllustration size={195} style={styles.picture} />
              <ThemedText accessibilityRole="header" style={styles.stateTitle}>
                Không tải được dữ liệu
              </ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.stateText}>
                Kiểm tra kết nối mạng rồi thử lại. Câu trả lời đã lưu không bị mất.
              </ThemedText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Thử lại"
              onPress={load}
              style={({ pressed }) => [styles.retry, pressed && styles.pressed]}>
              <AntIcon name="ReloadOutlined" size={16} color={Colors.onPrimary} />
              <ThemedText themeColor="onPrimary" style={styles.retryText}>
                Thử lại
              </ThemedText>
            </Pressable>
          </>
        ) : null}

        {state.kind === 'empty' ? (
          <>
            <View style={[styles.center, styles.emptyCenter]}>
              <MedicalRecordIllustration size={195} style={styles.picture} />
              <ThemedText accessibilityRole="header" style={styles.stateTitle}>
                Bạn chưa có bệnh án nào
              </ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.stateText}>
                Bắt đầu khai báo để bác sĩ có thông tin trước buổi khám.
              </ThemedText>
            </View>
            <View style={styles.action}>
              <Button shape="pill" elevated label="Bắt đầu khai báo" onPress={() => router.push('/intake/identity')} />
            </View>
          </>
        ) : null}

        {state.kind === 'list' ? <MyRecordCards items={state.list.items} /> : null}

        {state.kind === 'data' ? (
          <>
            <RecordCard
              hisCode={state.records.hisCode}
              diagnosis={state.records.diagnosis}
              doctorLine={state.records.doctorLine}
            />
            <View>
              <RecordRow
                icon="FileTextOutlined"
                tile={{ background: Colors.primarySoft, ink: Colors.primary }}
                title="Bệnh án mạn tính"
                subtitle={state.records.draftLine}
                onPress={openRecord}
              />
              <RecordRow
                icon="LineChartOutlined"
                tile={{ background: Colors.peachSoft, ink: Colors.peachInk }}
                title="Nhật ký UAS7"
                subtitle={state.records.diaryLine}
                onPress={() => router.push('/diary')}
              />
              <RecordRow
                icon="PictureOutlined"
                tile={{ background: Colors.tagCyanBg, ink: Colors.tagCyanText }}
                title="Ảnh theo lần khám"
                subtitle={state.records.photosLine}
              />
              <RecordRow
                icon="CalendarOutlined"
                tile={{ background: Colors.successSoft, ink: Colors.success }}
                title="Lịch hẹn tái khám"
                subtitle={state.records.appointmentLine}
                onPress={() => router.push('/appointment')}
              />
              <RecordRow
                icon="HistoryOutlined"
                tile={{ background: Colors.fillTertiary, ink: Colors.textSecondary }}
                title="Bệnh án đã gửi"
                subtitle={state.records.sentLine}
              />
            </View>
          </>
        ) : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  contentData: {
    gap: 16,
  },
  contentState: {
    gap: 18,
  },
  title: {
    fontFamily: FontFamily.heading,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: 700,
  },
  center: {
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 8,
  },
  emptyCenter: {
    paddingTop: 48,
  },
  errorCenter: {
    paddingTop: 20,
  },
  // Design: the picture is turned -8 degrees.
  picture: {
    transform: [{ rotate: '-8deg' }],
  },
  stateTitle: {
    marginTop: 12,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    textAlign: 'center',
  },
  stateText: {
    maxWidth: 300,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
    textAlign: 'center',
  },
  action: {
    marginTop: 8,
  },
  // The "Thử lại" button of BN-71 carries a reload icon, which the shared Button cannot draw.
  retry: {
    height: 52,
    marginTop: 8,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 6,
  },
  retryText: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  pressed: {
    opacity: 0.85,
  },
});
