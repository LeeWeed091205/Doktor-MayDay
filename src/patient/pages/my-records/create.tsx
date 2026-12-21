import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RECORD_TYPE_LABEL, recordCode, type RecordType } from '@/doctor/api/medical-records';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { createMyRecord, RecordBlockedError } from '@/patient/api/create-record';
import { getMyRecordList, openRecordOf, type MyRecordItem } from '@/patient/api/my-records';
import { ChoiceRow } from '@/patient/components/choice-row';
import { PatientQuestionIllustration } from '@/patient/components/illustrations/patient-question';
import { ScreenHeader } from '@/patient/components/lesions/screen-header';
import { TodoCard } from '@/patient/components/todo-card';
import { useLoad } from '@/patient/logic/use-load';
import { Routes } from '@/routes';
import { ApiError } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { showAlert } from '@/shared/components/ui/dialog';
import { MedicalRecordIllustration } from '@/shared/components/worklist/illustrations/medical-record';
import { Colors } from '@/shared/constants/theme';

const QUESTION = 'Bạn bị nổi mề đay hoặc phù mạch đã quá 6 tuần chưa?';

const ANSWERS: readonly { type: RecordType; label: string; explain: string }[] = [
  {
    type: 'MAN',
    label: 'Rồi, đã quá 6 tuần',
    explain: 'Bạn theo dõi bệnh bằng nhật ký triệu chứng hằng ngày và ảnh tổn thương trong app.',
  },
  {
    type: 'CAP',
    label: 'Chưa, mới bị trong 6 tuần nay',
    explain: 'Bác sĩ xem hồ sơ này trước buổi khám của bạn.',
  },
];

/**
 * Task 7.17: the patient creates their own record. One question chooses between a chronic (MAN) and an acute (CAP) record;
 * the type cannot be changed afterwards, so the screen names it and asks again. A patient has one open record at a time:
 * with one already open the screen only leads to it.
 */
export default function CreateRecordScreen() {
  const { state, reload } = useLoad(getMyRecordList);
  const [created, setCreated] = useState<{ id: string; type: RecordType }>();
  /** An open record that only the refusal of the backend revealed. */
  const [blockedBy, setBlockedBy] = useState<MyRecordItem>();
  const open = blockedBy ?? (state.kind === 'ready' ? openRecordOf(state.data) : undefined);

  if (created) {
    return <CreatedView id={created.id} type={created.type} />;
  }
  return (
    <AuthBackground>
      <ScreenHeader title="Khai báo bệnh" />
      {state.kind === 'loading' ? <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải" /> : null}
      {state.kind === 'error' ? (
        <View style={styles.content}>
          <LoadError title="Không tải được hồ sơ của bạn" error={state.error} onRetry={reload} />
        </View>
      ) : null}
      {state.kind === 'ready' && open ? <OpenRecordView record={open} /> : null}
      {state.kind === 'ready' && !open ? <QuestionView onCreated={setCreated} onBlocked={setBlockedBy} /> : null}
    </AuthBackground>
  );
}

type QuestionViewProps = {
  onCreated: (record: { id: string; type: RecordType }) => void;
  onBlocked: (record: MyRecordItem) => void;
};

function QuestionView({ onCreated, onBlocked }: QuestionViewProps) {
  const insets = useSafeAreaInsets();
  const [type, setType] = useState<RecordType>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const chosen = ANSWERS.find((answer) => answer.type === type);

  async function create(nextType: RecordType) {
    setBusy(true);
    setError('');
    try {
      onCreated({ id: await createMyRecord(nextType), type: nextType });
    } catch (caught) {
      if (caught instanceof RecordBlockedError && caught.record) {
        onBlocked(caught.record);
        return;
      }
      setError(caught instanceof ApiError ? caught.message : 'Không tạo được hồ sơ. Kiểm tra kết nối rồi thử lại.');
      setBusy(false);
    }
  }

  function confirm(nextType: RecordType) {
    showAlert(
      `Tạo hồ sơ ${RECORD_TYPE_LABEL[nextType].toLowerCase()}?`,
      'Tạo xong thì bạn không đổi được loại hồ sơ. Nếu chọn nhầm, bạn báo phòng khám.',
      [
        { text: 'Xem lại', style: 'cancel' },
        { text: 'Tạo hồ sơ', onPress: () => create(nextType) },
      ],
    );
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <PatientQuestionIllustration size={150} style={styles.picture} />
        <ThemedText accessibilityRole="header" style={styles.question}>
          {QUESTION}
        </ThemedText>
        <View accessibilityRole="radiogroup" accessibilityLabel={QUESTION} style={styles.answers}>
          {ANSWERS.map((answer) => (
            <ChoiceRow
              key={answer.type}
              label={answer.label}
              selected={answer.type === type}
              onPress={() => {
                if (busy) return;
                setType(answer.type);
                setError('');
              }}
            />
          ))}
        </View>
        {chosen ? (
          <View accessibilityLiveRegion="polite" style={styles.chosen}>
            <ThemedText themeColor="success" style={styles.chosenTitle}>
              Hồ sơ {RECORD_TYPE_LABEL[chosen.type].toLowerCase()}
            </ThemedText>
            <ThemedText themeColor="inkSecondary" style={styles.text}>
              {chosen.explain}
            </ThemedText>
          </View>
        ) : null}
        {error ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title="Chưa tạo được hồ sơ" message={error} /> : null}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button shape="pill" label="Tạo hồ sơ" disabled={!type} loading={busy} onPress={() => type && confirm(type)} />
      </View>
    </>
  );
}

function OpenRecordView({ record }: { record: MyRecordItem }) {
  const router = useRouter();
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <MedicalRecordIllustration size={150} style={styles.picture} />
      <ThemedText accessibilityRole="header" style={styles.question}>
        Bạn đang có một hồ sơ chưa đóng
      </ThemedText>
      <ThemedText themeColor="inkSecondary" style={styles.text}>
        Mỗi người chỉ có một hồ sơ mở, nên bạn chưa tạo thêm được. Hồ sơ đang mở là {recordCode(record.id)}
        {record.type ? `, ${RECORD_TYPE_LABEL[record.type].toLowerCase()}` : ''}.
      </ThemedText>
      <Button shape="pill" label="Mở hồ sơ" onPress={() => router.replace(Routes.patient.myRecord(record.id))} />
    </ScrollView>
  );
}

function CreatedView({ id, type }: { id: string; type: RecordType }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <AuthBackground>
      <ScreenHeader title="Khai báo bệnh" />
      <ScrollView contentContainerStyle={styles.content}>
        <MedicalRecordIllustration size={150} style={styles.picture} />
        <ThemedText accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.question}>
          Đã tạo hồ sơ {recordCode(id)}
        </ThemedText>
        {type === 'MAN' ? (
          <>
            <ThemedText themeColor="inkSecondary" style={styles.text}>
              Hồ sơ {RECORD_TYPE_LABEL.MAN.toLowerCase()} của bạn đã mở. Bạn làm tiếp các việc sau, theo thứ tự nào cũng được:
            </ThemedText>
            <View style={styles.answers}>
              <TodoCard
                icon="LineChartOutlined"
                title="Nhật ký UAS7"
                subtitle="Chấm sẩn phù và ngứa mỗi ngày"
                onPress={() => router.push(Routes.patient.diary)}
              />
              <TodoCard
                icon="PictureOutlined"
                title="Tổn thương da"
                subtitle="Ghi lại đợt bùng phát, vị trí và ảnh"
                onPress={() => router.push('/lesions/list')}
              />
              <TodoCard
                icon="FormOutlined"
                title="Nhật ký AAS7"
                subtitle="Dành cho ngày bị phù mạch"
                onPress={() => router.push(Routes.patient.diaryAas7)}
              />
            </View>
          </>
        ) : (
          // TODO(7.12): open the patient's declaration of the record here once that screen exists.
          <ThemedText themeColor="inkSecondary" style={styles.text}>
            Hồ sơ {RECORD_TYPE_LABEL.CAP.toLowerCase()} của bạn đã mở. Bạn mở hồ sơ để gửi ảnh tổn thương cho bác sĩ trước buổi khám.
          </ThemedText>
        )}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button shape="pill" label="Mở hồ sơ" onPress={() => router.replace(Routes.patient.myRecord(id))} />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  // Turned -8 degrees, as the pictures of the other patient screens.
  picture: {
    alignSelf: 'center',
    marginBottom: 8,
    transform: [{ rotate: '-8deg' }],
  },
  question: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  answers: {
    gap: 10,
  },
  chosen: {
    gap: 2,
    padding: 16,
    borderRadius: 18,
    backgroundColor: Colors.successSoft,
  },
  chosenTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  text: {
    fontSize: 15,
    lineHeight: 22,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
