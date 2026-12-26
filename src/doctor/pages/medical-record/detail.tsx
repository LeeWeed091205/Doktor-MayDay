import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import {
  claimMedicalRecord,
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
import { RecordTabs, recordTabIndex, type RecordTab } from '@/doctor/components/medical-record/record-tabs';
import { RecordStatusTag } from '@/doctor/components/medical-record/record-status-tag';
import { StatusTag } from '@/shared/components/flat-records/status-tag';
import { TabTransition, type TabDirection } from '@/doctor/components/medical-record/tab-transition';
import { ClinicalTab } from '@/doctor/components/medical-record/tabs/clinical-tab';
import { ExamsTab } from '@/doctor/components/medical-record/tabs/exams-tab';
import { FormTab } from '@/doctor/components/medical-record/tabs/form-tab';
import { FilesTab } from '@/doctor/components/medical-record/tabs/files-tab';
import { HomeTab } from '@/doctor/components/medical-record/tabs/home-tab';
import { OverviewTab } from '@/doctor/components/medical-record/tabs/overview-tab';
import { getPatientProfile, type Patient } from '@/doctor/api/patients';
import { PatientHeader, patientHeaderStyles } from '@/doctor/components/patients/patient-header';
import { PatientHero } from '@/doctor/components/patients/patient-hero';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { Colors } from '@/shared/constants/theme';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; error: unknown }
  | { kind: 'ready'; record: MedicalRecordDetail };

/**
 * D3, one medical record: the patient at the top, then five tabs on a white sheet. The content slides in from the side
 * the tab lies on. Tổng quan, Bệnh án lâm sàng and Diễn biến tại nhà are on this screen; Phiên khám and Tệp are filled in
 * by tasks 3.5 and 3.9 in their own tab files.
 */
export default function MedicalRecordScreen() {
  // `name` comes from the screen that opened this one: the backend's record detail has no patient name (BE-10).
  const { id = '', name = '' } = useLocalSearchParams<{ id: string; name?: string }>();
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  // The direction goes with the tab: the content slides in from the right for a tab further along the bar.
  const [view, setView] = useState<{ tab: RecordTab; direction: TabDirection }>({ tab: 'overview', direction: 'forward' });
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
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

  // Reloads on every focus: the exam screens change the record behind this one.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  function changeTab(next: RecordTab) {
    if (next === view.tab) return;
    setView({ tab: next, direction: recordTabIndex(next) > recordTabIndex(view.tab) ? 'forward' : 'back' });
    scroller.current?.scrollTo({ y: 0, animated: false });
  }

  async function saveGeneral(change: GeneralInfoChange) {
    await updateGeneralInfo(id, change);
    await reload();
  }

  async function changeStatus(status: RecordStatus) {
    await setRecordStatus(id, status);
    await reload();
  }

  // A doctor who comes second is refused (403): the reload then shows the record as it is now.
  async function claim() {
    try {
      await claimMedicalRecord(id);
    } finally {
      await reload();
    }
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

  // The record detail has no gender, age or insurance for a doctor: they come from the patient's own profile
  // (`/doctor/patients/{id}`, with the hospital code `his_code`). Until it loads, or when it fails, the card shows what the
  // record has and the generated `BN-…` code.
  const [profile, setProfile] = useState<Patient | null>(null);
  useEffect(() => {
    if (!patientId) return;
    let active = true;
    getPatientProfile(patientId)
      .then((found) => active && setProfile(found))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [patientId]);

  const patient: Patient | undefined = record
    ? {
        ...(profile?.id === record.patientId ? profile : undefined),
        id: record.patientId,
        code: profile?.id === record.patientId ? profile.code : `BN-${record.patientId.padStart(6, '0')}`,
        name: record.patientName || name || fetchedName || profile?.name || '',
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
            {/* The same 12 px of room above as the status tag keeps for its picture, so the two boxes sit on one line. */}
            <View style={styles.codeTag}>
              <StatusTag label={`Hồ sơ ${recordCode(id)}`} tone="outline" icon="doc" fontSize={15} large />
            </View>
            <RecordStatusTag status={record.status} size="lg" />
          </View>
        </>
      ) : null}

      <View style={styles.sheet}>
        {record ? <RecordTabs value={view.tab} onChange={changeTab} /> : null}
        <ScrollView ref={scroller} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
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
          {record ? (
            <TabTransition tabKey={view.tab} direction={view.direction}>
              {view.tab === 'overview' ? (
                <OverviewTab record={record} patient={profile?.id === record.patientId ? patient : undefined} onSaveGeneral={saveGeneral} onChangeStatus={changeStatus} onClaim={claim} onDelete={remove} />
              ) : null}
              {view.tab === 'clinical' ? <ClinicalTab record={record} onSaved={keepSaved} /> : null}
              {view.tab === 'form' ? <FormTab record={record} /> : null}
              {view.tab === 'exams' ? <ExamsTab record={record} /> : null}
              {view.tab === 'home' ? <HomeTab record={record} /> : null}
              {view.tab === 'files' ? <FilesTab record={record} /> : null}
            </TabTransition>
          ) : null}
        </ScrollView>
      </View>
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
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  codeTag: {
    paddingTop: 12,
  },
  // The white sheet the tabs and their content sit on; it clips the content while it slides in.
  sheet: {
    flex: 1,
    overflow: 'hidden',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  content: {
    padding: 20,
    paddingBottom: 32,
  },
});
