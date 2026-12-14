// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { useCallback, useEffect, useState } from 'react';
// import { ActivityIndicator, StyleSheet, View } from 'react-native';
//
// import { getPatient, type Patient } from '@/doctor/api/patients';
// import { createRecord, listTemplates, type RecordPatient, type RecordTemplate } from '@/doctor/api/records';
// import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
// import { AuthBackground } from '@/shared/components/auth/auth-background';
// import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
// import { AntIcon } from '@/shared/components/icons/ant-icon';
// import { genderLabel } from '@/doctor/components/patients/format';
// import { RecordActionBar } from '@/doctor/components/records/record-action-bar';
// import { RecordHeader } from '@/doctor/components/records/record-header';
// import { RecordPatientBar } from '@/doctor/components/records/record-patient-bar';
// import { RecordScreen } from '@/doctor/components/records/record-screen';
// import { TemplateCard } from '@/doctor/components/records/template-card';
// import { ThemedText } from '@/shared/components/themed-text';
// import { Button } from '@/shared/components/ui/button';
// import { Colors } from '@/shared/constants/theme';
//
// type LoadState =
//   | { kind: 'loading' }
//   | { kind: 'ready'; patient: Patient; templates: RecordTemplate[]; now: Date }
//   | { kind: 'error'; error: unknown };
//
// function toRecordPatient(patient: Patient): RecordPatient {
//   return {
//     patientId: patient.id,
//     code: patient.code,
//     name: patient.name,
//     gender: genderLabel(patient.gender),
//     birthDate: patient.birthDate.slice(0, 10),
//   };
// }
//
// /** BS-30: choose the template and create a new record for a patient (`patientId` comes from the patient profile). */
// export default function NewRecordScreen() {
//   const router = useRouter();
//   const { patientId } = useLocalSearchParams<{ patientId: string }>();
//   const [state, setState] = useState<LoadState>({ kind: 'loading' });
//   const [selected, setSelected] = useState<string | undefined>();
//   const [creating, setCreating] = useState(false);
//   const [notice, setNotice] = useState<ResetNotice | undefined>();
//
//   const load = useCallback(() => {
//     let active = true;
//     Promise.all([getPatient(patientId), listTemplates()])
//       .then(([patient, templates]) => active && setState({ kind: 'ready', patient, templates, now: new Date() }))
//       .catch((error: unknown) => active && setState({ kind: 'error', error }));
//     return () => {
//       active = false;
//     };
//   }, [patientId]);
//
//   useEffect(() => load(), [load]);
//
//   function handleRetry() {
//     setState({ kind: 'loading' });
//     load();
//   }
//
//   async function handleCreate() {
//     if (state.kind !== 'ready') {
//       return;
//     }
//     // The first template that can be used is chosen until the doctor taps another one (as in the design).
//     const templateId = selected ?? state.templates.find((template) => template.available)?.id;
//     if (!templateId) {
//       return;
//     }
//     setCreating(true);
//     setNotice(undefined);
//     try {
//       const record = await createRecord(state.patient.id, templateId);
//       router.replace({ pathname: '/record/[id]', params: { id: record.recordId } });
//     } catch (error) {
//       // Copy drafted by the agent: the design has no failure state for BS-30. Needs designer sign-off.
//       setNotice(resetNotice(error, 'Không thể tạo bệnh án'));
//     } finally {
//       setCreating(false);
//     }
//   }
//
//   if (state.kind !== 'ready') {
//     return (
//       <AuthBackground>
//         <RecordHeader title="Tạo bệnh án mới" subtitle="Bước chuẩn bị" icon="close" />
//         {state.kind === 'loading' ? (
//           <View style={styles.centered}>
//             <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải" />
//           </View>
//         ) : (
//           <View style={styles.errorBox}>
//             {/* Copy drafted by the agent: the design has no load-error state for BS-30. Needs designer sign-off. */}
//             <AuthNoticeCard tone="error" icon="CloseCircleFilled" {...resetNotice(state.error, 'Không tải được mẫu bệnh án')} />
//             <Button label="Thử lại" shape="pill" onPress={handleRetry} />
//           </View>
//         )}
//       </AuthBackground>
//     );
//   }
//
//   const chosen = selected ?? state.templates.find((template) => template.available)?.id;
//
//   return (
//     <RecordScreen
//       gap={20}
//       header={<RecordHeader title="Tạo bệnh án mới" subtitle="Bước chuẩn bị" icon="close" />}
//       patientBar={<RecordPatientBar patient={toRecordPatient(state.patient)} now={state.now} badge="no-record" />}
//       footer={<RecordActionBar nextLabel="Tạo bệnh án" loading={creating} onNext={handleCreate} />}>
//       <ThemedText accessibilityRole="header" style={styles.title}>
//         Chọn mẫu bệnh án
//       </ThemedText>
//       <View accessibilityRole="radiogroup" style={styles.templates}>
//         {state.templates.map((template) => (
//           <TemplateCard
//             key={template.id}
//             template={template}
//             selected={template.id === chosen}
//             onPress={() => setSelected(template.id)}
//           />
//         ))}
//       </View>
//       <View style={styles.note}>
//         <View style={styles.noteIcon}>
//           <AntIcon name="InfoCircleOutlined" size={16} color={Colors.primary} />
//         </View>
//         <ThemedText style={styles.noteText}>
//           Mã hồ sơ do hệ thống tự sinh. Hồ sơ mới ở trạng thái Chờ nhận, sau khi tạo bạn được gán làm bác sĩ phụ trách.
//         </ThemedText>
//       </View>
//       {notice ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} /> : null}
//     </RecordScreen>
//   );
// }
//
// const styles = StyleSheet.create({
//   centered: {
//     flex: 1,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   errorBox: {
//     gap: 12,
//     paddingTop: 16,
//     paddingHorizontal: 24,
//   },
//   title: {
//     fontSize: 20,
//     lineHeight: 28,
//     fontWeight: 600,
//   },
//   templates: {
//     gap: 12,
//   },
//   note: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 8,
//     paddingVertical: 10,
//     paddingHorizontal: 14,
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: Colors.primaryBorder,
//     backgroundColor: Colors.primarySoft,
//   },
//   noteIcon: {
//     paddingTop: 2,
//   },
//   noteText: {
//     flex: 1,
//     fontSize: 13,
//     lineHeight: 20,
//   },
// });
//
