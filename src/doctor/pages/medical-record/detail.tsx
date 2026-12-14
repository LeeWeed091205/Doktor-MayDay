import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import {
  deleteMedicalRecord,
  getMedicalRecord,
  getPatientName,
  recordCode,
  RECORD_TYPE_LABEL,
  setRecordStatus,
  updateGeneralInfo,
  type GeneralInfoChange,
  type MedicalRecordDetail,
  type RecordSection,
  type RecordSectionKey,
  type RecordStatus,
} from '@/doctor/api/medical-records';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { RecordTabs, type RecordTab } from '@/doctor/components/medical-record/record-tabs';
import { RecordStatusTag } from '@/doctor/components/medical-record/record-tags';
import { ClinicalTab } from '@/doctor/components/medical-record/tabs/clinical-tab';
import { ExamsTab } from '@/doctor/components/medical-record/tabs/exams-tab';
import { FilesTab } from '@/doctor/components/medical-record/tabs/files-tab';
import { HomeTab } from '@/doctor/components/medical-record/tabs/home-tab';
import { OverviewTab } from '@/doctor/components/medical-record/tabs/overview-tab';
import type { Patient } from '@/doctor/api/patients';
import { PatientHeader, patientHeaderStyles } from '@/doctor/components/patients/patient-header';
import { PatientHero } from '@/doctor/components/patients/patient-hero';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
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

  // A part saved in the clinical tab updates the record kept here, so its card shows "Đã nhập" without a reload.
  function keepSaved(key: RecordSectionKey, saved: RecordSection) {
    setState((prev) =>
      prev.kind === 'ready'
        ? { kind: 'ready', record: { ...prev.record, sections: { ...prev.record.sections, [key]: saved } } }
        : prev,
    );
  }

  async function remove() {
    await deleteMedicalRecord(id);
    router.back();
  }

  const record = state.kind === 'ready' ? state.record : undefined;

  // Opened without the name (a link or a notification): read it from the patient's records.
  const [fetchedName, setFetchedName] = useState('');
  const needsName = record !== undefined && !record.patientName && !name;
  const patientId = record?.patientId;
  useEffect(() => {
    if (!needsName || !patientId) return;
    let active = true;
    getPatientName(patientId)
      .then((found) => active && setFetchedName(found))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [needsName, patientId]);

  // The backend's record detail has no gender, age or insurance for a doctor (BE-3), so the card shows what it has.
  const patient: Patient | undefined = record
    ? {
        id: record.patientId,
        code: `BN-${record.patientId.padStart(6, '0')}`,
        name: record.patientName || name || fetchedName,
        diseases: record.type ? [RECORD_TYPE_LABEL[record.type]] : undefined,
      }
    : undefined;

  return (
    <AuthBackground>
      <PatientHeader
        title="Hồ sơ bệnh nhân"
        serif
        right={
          // The phone icon has no behaviour in the design (display only).
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={patientHeaderStyles.iconSlot}>
            <AntIcon name="PhoneOutlined" size={22} color={Colors.text} />
          </View>
        }
      />
      {record && patient ? (
        <>
          <View style={styles.hero}>
            <PatientHero patient={patient} now={new Date()} />
          </View>
          <View style={styles.tags}>
            <ThemedText themeColor="inkSecondary" style={styles.recordCode}>
              Hồ sơ {recordCode(id)}
            </ThemedText>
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
          <ClinicalTab record={record} onSaved={keepSaved} />
        ) : null}
        {record && tab === 'exams' ? <ExamsTab record={record} /> : null}
        {record && tab === 'home' ? <HomeTab record={record} /> : null}
        {record && tab === 'files' ? <FilesTab record={record} /> : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingTop: 4,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  recordCode: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
  content: {
    gap: 16,
    padding: 24,
  },
});
