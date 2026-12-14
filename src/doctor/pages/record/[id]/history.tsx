// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { useState } from 'react';
// import { Pressable, StyleSheet, View } from 'react-native';
//
// import type { PreviousTreatment } from '@/doctor/api/records';
// import { AccordionCard } from '@/doctor/components/records/accordion-card';
// import { AddRowButton } from '@/doctor/components/records/add-row-button';
// import { DrugRow } from '@/doctor/components/records/drug-row';
// import { FieldInput } from '@/doctor/components/records/field-input';
// import { FieldRow } from '@/doctor/components/records/field-row';
// import { RecordStepScreen } from '@/doctor/components/records/record-step-screen';
// import { useRecordForm } from '@/doctor/components/records/use-record-form';
// import { ThemedText } from '@/shared/components/themed-text';
//
// /** Digits only, at most `length` of them. */
// function digits(text: string, length: number): string {
//   return text.replace(/\D/g, '').slice(0, length);
// }
//
// /** BS-35 "B3–5 · Bệnh sử, khám, cận lâm sàng" (step 4 of 9); it also shows the save-error chip of the design. */
// export default function HistoryScreen() {
//   const router = useRouter();
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const form = useRecordForm(id, 'history');
//   const [treatmentsOpen, setTreatmentsOpen] = useState(true);
//   const [examOpen, setExamOpen] = useState(true);
//   const [editingId, setEditingId] = useState<string | undefined>();
//   const values = form.values;
//   const treatments = values.previousTreatments ?? [];
//
//   function changeTreatment(treatmentId: string, patch: Partial<PreviousTreatment>) {
//     form.update({
//       previousTreatments: treatments.map((treatment) => (treatment.id === treatmentId ? { ...treatment, ...patch } : treatment)),
//     });
//   }
//
//   function addTreatment() {
//     const created: PreviousTreatment = { id: `rx-${Date.now()}`, name: '', perDay: '', weeks: '', adherence: '', response: '' };
//     form.update({ previousTreatments: [...treatments, created] });
//     setEditingId(created.id);
//   }
//
//   return (
//     <RecordStepScreen
//       form={form}
//       section="B"
//       step={{ title: 'B3–5 · Bệnh sử, khám, cận lâm sàng', step: 4 }}
//       contentTone="layout"
//       onNext={() => router.push({ pathname: '/record/[id]/diagnosis', params: { id } })}>
//       {/* The design draws no content for 3.1 and 5: they show their header only (deliberate deviation). */}
//       <AccordionCard title="3.1 · Bệnh sử các đợt trước" meta="Xong" icon="HistoryOutlined" tone="warning" disabled />
//
//       <AccordionCard
//         title="3.2 · Điều trị trước đó"
//         meta={`${treatments.length} thuốc`}
//         icon="HistoryOutlined"
//         tone="warning"
//         expanded={treatmentsOpen}
//         onToggle={() => setTreatmentsOpen((open) => !open)}>
//         {treatments.map((treatment) => (
//           <DrugRow
//             key={treatment.id}
//             treatment={treatment}
//             editing={editingId === treatment.id}
//             onEdit={() => setEditingId(treatment.id)}
//             onDone={() => setEditingId(undefined)}
//             onChange={(patch) => changeTreatment(treatment.id, patch)}
//           />
//         ))}
//         <AddRowButton label="+ Thêm thuốc đã dùng" onPress={addTreatment} />
//       </AccordionCard>
//
//       <AccordionCard
//         title="4 · Khám thực thể"
//         icon="MedicineBoxOutlined"
//         tone="success"
//         expanded={examOpen}
//         onToggle={() => setExamOpen((open) => !open)}>
//         <View style={styles.grid}>
//           <View style={styles.cellPulse}>
//             <FieldRow label="Mạch">
//               <FieldInput
//                 accessibilityLabel="Mạch, lần mỗi phút"
//                 value={values.pulse ?? ''}
//                 onChangeText={(text) => form.update({ pulse: digits(text, 3) })}
//                 keyboardType="number-pad"
//                 suffix="lần/phút"
//               />
//             </FieldRow>
//           </View>
//           <View style={styles.cellWide}>
//             <FieldRow label="Huyết áp">
//               <View style={styles.bp}>
//                 <View style={styles.bpFieldNarrow}>
//                   <FieldInput
//                     accessibilityLabel="Huyết áp tâm thu"
//                     value={values.bpSystolic ?? ''}
//                     onChangeText={(text) => form.update({ bpSystolic: digits(text, 3) })}
//                     keyboardType="number-pad"
//                   />
//                 </View>
//                 <ThemedText themeColor="inkTertiary">/</ThemedText>
//                 <View style={styles.bpFieldWide}>
//                   <FieldInput
//                     accessibilityLabel="Huyết áp tâm trương, mmHg"
//                     value={values.bpDiastolic ?? ''}
//                     onChangeText={(text) => form.update({ bpDiastolic: digits(text, 3) })}
//                     keyboardType="number-pad"
//                     suffix="mmHg"
//                   />
//                 </View>
//               </View>
//             </FieldRow>
//           </View>
//         </View>
//       </AccordionCard>
//
//       {/* The card stays a closed accordion; the doctor reads the values on BS-38 (the design draws no content for 5). */}
//       <Pressable
//         accessibilityRole="link"
//         accessibilityLabel="Mở kết quả xét nghiệm"
//         onPress={() => router.push({ pathname: '/record/[id]/lab-results', params: { id } })}>
//         <AccordionCard title="5 · Cận lâm sàng" meta="Từ HIS · 12 chỉ số" icon="ExperimentOutlined" tone="cyan" disabled />
//       </Pressable>
//     </RecordStepScreen>
//   );
// }
//
// const styles = StyleSheet.create({
//   grid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 14,
//   },
//   // ASSUMPTION [Unverified]: the design's column split is not known. "Mạch" keeps a fixed width that fits "lần/phút";
//   // "Huyết áp" takes the rest so "mmHg" stays on one line.
//   cellPulse: {
//     width: 132,
//   },
//   // Wraps below "Mạch" on a screen too narrow for both, so neither field is squeezed.
//   cellWide: {
//     flex: 1,
//     minWidth: 180,
//   },
//   bpFieldNarrow: {
//     width: 64,
//   },
//   bpFieldWide: {
//     flex: 1,
//     minWidth: 100,
//   },
//   bp: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//   },
// });
//
