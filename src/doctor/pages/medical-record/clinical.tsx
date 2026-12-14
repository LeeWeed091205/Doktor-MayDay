// DISABLED 2026-12-14: D4 is now the clinical tab of D3 (cards open in place)
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams } from 'expo-router';
// import { useCallback, useEffect, useState } from 'react';
// import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
//
// import {
//   getMedicalRecord,
//   isRecordClosed,
//   recordCode,
//   recordSections,
//   RECORD_SECTION_LABEL,
//   RECORD_TYPE_LABEL,
//   sectionHasData,
//   type MedicalRecordDetail,
//   type RecordSection,
//   type RecordSectionKey,
// } from '@/doctor/api/medical-records';
// import { saveSection, sectionGroups } from '@/doctor/api/record-sections';
// import { LoadError } from '@/doctor/components/medical-record/load-error';
// import { SectionForm } from '@/doctor/components/medical-record/section-form';
// import { PatientHeader } from '@/doctor/components/patients/patient-header';
// import { AccordionCard } from '@/doctor/components/records/accordion-card';
// import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
// import { AuthBackground } from '@/shared/components/auth/auth-background';
// import { ThemedText } from '@/shared/components/themed-text';
// import { Colors } from '@/shared/constants/theme';
//
// const SECTION_ICON: Record<RecordSectionKey, AntIconName> = {
//   diagnosis: 'FileDoneOutlined',
//   infectionStatus: 'ExperimentOutlined',
//   previousEpisodes: 'HistoryOutlined',
//   selfHistory: 'ProfileOutlined',
//   allergyContext: 'WarningOutlined',
// };
//
// type LoadState =
//   | { kind: 'loading' }
//   | { kind: 'error'; error: unknown }
//   | { kind: 'ready'; record: MedicalRecordDetail };
//
// /**
//  * D4 "Bệnh án lâm sàng": the parts of the record for its type (CAP: chẩn đoán cấp, nhiễm trùng; MAN: chẩn đoán mạn,
//  * các đợt trước; both: tiền sử bản thân, bối cảnh dị ứng), each in a card with its own save. `section` opens one part.
//  */
// export default function ClinicalRecordScreen() {
//   const { id = '', section } = useLocalSearchParams<{ id: string; section?: string }>();
//   const [state, setState] = useState<LoadState>({ kind: 'loading' });
//   const [open, setOpen] = useState<RecordSectionKey | undefined>(section as RecordSectionKey | undefined);
//
//   const load = useCallback(() => {
//     let active = true;
//     getMedicalRecord(id)
//       .then((record) => active && setState({ kind: 'ready', record }))
//       .catch((error: unknown) => active && setState({ kind: 'error', error }));
//     return () => {
//       active = false;
//     };
//   }, [id]);
//
//   useEffect(() => load(), [load]);
//
//   // A part saved here updates the record kept by this screen, so its card shows "Đã nhập" without a reload.
//   function keepSaved(key: RecordSectionKey, saved: RecordSection) {
//     setState((prev) =>
//       prev.kind === 'ready'
//         ? { kind: 'ready', record: { ...prev.record, sections: { ...prev.record.sections, [key]: saved } } }
//         : prev,
//     );
//   }
//
//   const record = state.kind === 'ready' ? state.record : undefined;
//   const closed = record ? isRecordClosed(record.status) : false;
//   const subtitle = [recordCode(id), record?.type ? RECORD_TYPE_LABEL[record.type] : undefined].filter(Boolean).join(' · ');
//
//   return (
//     <AuthBackground>
//       <PatientHeader title="Bệnh án lâm sàng" subtitle={subtitle} />
//       <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
//         {state.kind === 'loading' ? (
//           <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải bệnh án" />
//         ) : null}
//         {state.kind === 'error' ? (
//           <LoadError
//             title="Không tải được bệnh án"
//             error={state.error}
//             onRetry={() => {
//               setState({ kind: 'loading' });
//               load();
//             }}
//           />
//         ) : null}
//         {record ? (
//           <>
//             {closed ? (
//               <ThemedText themeColor="inkSecondary" style={styles.note}>
//                 Hồ sơ đã đóng: chỉ xem, không lưu được.
//               </ThemedText>
//             ) : null}
//             <View style={styles.cards}>
//               {recordSections(record.type).map((key) => {
//                 const data = record.sections[key];
//                 return (
//                   <AccordionCard
//                     key={key}
//                     title={RECORD_SECTION_LABEL[key]}
//                     meta={sectionHasData(data) ? 'Đã nhập' : 'Chưa nhập'}
//                     icon={SECTION_ICON[key]}
//                     tone={sectionHasData(data) ? 'success' : 'purple'}
//                     expanded={open === key}
//                     onToggle={() => setOpen((prev) => (prev === key ? undefined : key))}>
//                     <SectionForm
//                       groups={sectionGroups(key, record.type)}
//                       data={data}
//                       readOnly={closed}
//                       onSave={async (body) => {
//                         const saved = await saveSection(id, key, record.type, body);
//                         keepSaved(key, saved);
//                         return saved;
//                       }}
//                     />
//                   </AccordionCard>
//                 );
//               })}
//             </View>
//           </>
//         ) : null}
//       </ScrollView>
//     </AuthBackground>
//   );
// }
//
// const styles = StyleSheet.create({
//   content: {
//     gap: 16,
//     padding: 24,
//   },
//   cards: {
//     gap: 12,
//   },
//   note: {
//     fontSize: 14,
//     lineHeight: 22,
//   },
// });
//
