import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, StyleSheet } from 'react-native';

import { getMedicalRecord, isRecordClosed } from '@/doctor/api/medical-records';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { RecordForm } from '@/doctor/components/medical-record/record-form';
import { ScreenHeader } from '@/patient/components/lesions/screen-header';
import { useLoad } from '@/patient/logic/use-load';
import { Routes } from '@/routes';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

/**
 * Task 7.12, "Khai báo của bạn": the sections of the record's template that the patient fills in. Opened from P12, and right
 * after an acute record is created (`created=1`), where a button then leads on to the record. A closed record is read only.
 */
export default function DeclarationScreen() {
  const router = useRouter();
  const { id = '', created } = useLocalSearchParams<{ id: string; created?: string }>();
  const load = useCallback(() => getMedicalRecord(id), [id]);
  const { state, reload } = useLoad(load);
  const record = state.kind === 'ready' ? state.data : undefined;
  const closed = record ? isRecordClosed(record.status) : false;

  return (
    <AuthBackground>
      <ScreenHeader title="Khai báo của bạn" />
      {/* Expo docs (keyboard-handling): on Android the app is edge-to-edge, so set `behavior` on both platforms. */}
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {state.kind === 'loading' ? <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải" /> : null}
          {state.kind === 'error' ? <LoadError title="Không tải được hồ sơ" error={state.error} onRetry={reload} /> : null}
          {closed ? (
            <ThemedText themeColor="inkSecondary" style={styles.note}>
              Hồ sơ đã đóng, nên bạn chỉ xem lại được.
            </ThemedText>
          ) : null}
          {record && !record.templateId ? (
            <ThemedText themeColor="inkSecondary" style={styles.note}>
              Hồ sơ này không có mẫu khai báo.
            </ThemedText>
          ) : null}
          {record?.templateId ? (
            <RecordForm recordId={id} templateId={record.templateId} readOnly={closed} audience="patient" />
          ) : null}
          {record && created ? (
            <Button shape="pill" variant="secondary" label="Mở hồ sơ" onPress={() => router.replace(Routes.patient.myRecord(id))} />
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 16,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
});
