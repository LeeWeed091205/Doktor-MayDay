import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  deleteMedicalRecord,
  getMedicalRecord,
  recordCode,
  setRecordStatus,
  updateGeneralInfo,
  type GeneralInfoChange,
  type MedicalRecordDetail,
  type RecordStatus,
} from '@/doctor/api/medical-records';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { RecordTabs, type RecordTab } from '@/doctor/components/medical-record/record-tabs';
import { RecordStatusTag, RecordTypeTag } from '@/doctor/components/medical-record/record-tags';
import { ClinicalTab } from '@/doctor/components/medical-record/tabs/clinical-tab';
import { ExamsTab } from '@/doctor/components/medical-record/tabs/exams-tab';
import { FilesTab } from '@/doctor/components/medical-record/tabs/files-tab';
import { HomeTab } from '@/doctor/components/medical-record/tabs/home-tab';
import { OverviewTab } from '@/doctor/components/medical-record/tabs/overview-tab';
import { PatientHeader, patientHeaderStyles } from '@/doctor/components/patients/patient-header';
import { Routes } from '@/routes';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { Colors } from '@/shared/constants/theme';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; error: unknown }
  | { kind: 'ready'; record: MedicalRecordDetail };

/**
 * D3, one medical record: the patient at the top, then five tabs. Tổng quan and Bệnh án lâm sàng are this screen's;
 * Phiên khám and Tệp are filled in by tasks 3.5 and 3.9 in their own tab files.
 */
export default function MedicalRecordScreen() {
  // `name` comes from the screen that opened this one: the backend's record detail has no patient name (BE-10).
  const { id = '', name = '' } = useLocalSearchParams<{ id: string; name?: string }>();
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [tab, setTab] = useState<RecordTab>('overview');
  // An answer of an older load (the screen was focused twice quickly) must not overwrite a newer one.
  const generation = useRef(0);

  const reload = useCallback(async () => {
    const current = ++generation.current;
    try {
      const record = await getMedicalRecord(id);
      if (current === generation.current) setState({ kind: 'ready', record });
    } catch (error) {
      if (current === generation.current) setState({ kind: 'error', error });
    }
  }, [id]);

  // Reloads on every focus: D4 and the exam screens change the record behind this one.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  async function saveGeneral(change: GeneralInfoChange) {
    await updateGeneralInfo(id, change);
    await reload();
  }

  async function changeStatus(status: RecordStatus) {
    await setRecordStatus(id, status);
    await reload();
  }

  async function remove() {
    await deleteMedicalRecord(id);
    router.back();
  }

  const record = state.kind === 'ready' ? state.record : undefined;
  const subtitle = record ? `${recordCode(id)} · Mã BN ${record.patientId}` : recordCode(id);

  return (
    <AuthBackground>
      <PatientHeader
        title={record?.patientName || name || 'Hồ sơ bệnh án'}
        subtitle={subtitle}
        right={
          record ? (
            // BS-23: the patient's profile with all of their records.
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Xem hồ sơ bệnh nhân"
              onPress={() => router.push(Routes.doctor.patient(record.patientId))}
              style={patientHeaderStyles.iconSlot}>
              <AntIcon name="UserOutlined" size={22} color={Colors.text} />
            </Pressable>
          ) : undefined
        }
      />
      {record ? (
        <>
          <View style={styles.tags}>
            <RecordTypeTag type={record.type} />
            <RecordStatusTag status={record.status} />
          </View>
          <RecordTabs value={tab} onChange={setTab} />
        </>
      ) : null}
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {state.kind === 'loading' ? (
          <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải hồ sơ" />
        ) : null}
        {state.kind === 'error' ? (
          <LoadError
            title="Không tải được hồ sơ"
            error={state.error}
            onRetry={() => {
              setState({ kind: 'loading' });
              void reload();
            }}
          />
        ) : null}
        {record && tab === 'overview' ? (
          <OverviewTab record={record} onSaveGeneral={saveGeneral} onChangeStatus={changeStatus} onDelete={remove} />
        ) : null}
        {record && tab === 'clinical' ? (
          <ClinicalTab record={record} onOpen={(section) => router.push(Routes.doctor.medicalRecordClinical(id, section))} />
        ) : null}
        {record && tab === 'exams' ? <ExamsTab record={record} /> : null}
        {record && tab === 'home' ? <HomeTab record={record} /> : null}
        {record && tab === 'files' ? <FilesTab record={record} /> : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  content: {
    gap: 16,
    padding: 24,
  },
});
