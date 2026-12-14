// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { StyleSheet, View } from 'react-native';
//
// import { CheckGroup } from '@/doctor/components/records/check-group';
// import { ChildFields } from '@/doctor/components/records/child-fields';
// import type { ChoiceOption } from '@/doctor/components/records/choice-group';
// import { FieldInput } from '@/doctor/components/records/field-input';
// import { FieldRow } from '@/doctor/components/records/field-row';
// import { NoteBox } from '@/doctor/components/records/note-box';
// import { RecordStepScreen } from '@/doctor/components/records/record-step-screen';
// import { useRecordForm } from '@/doctor/components/records/use-record-form';
// import { ThemedText } from '@/shared/components/themed-text';
//
// /** The only group that opens drug fields in the design. */
// const H1 = 'Kháng histamine H1 thế hệ 2';
//
// const GROUPS: ChoiceOption<string>[] = [
//   { value: H1, label: H1 },
//   { value: 'Điều trị sinh học / điều trị đích', label: 'Điều trị sinh học / điều trị đích' },
//   { value: 'Thuốc ức chế miễn dịch', label: 'Thuốc ức chế miễn dịch' },
//   { value: 'Corticosteroid toàn thân', label: 'Corticosteroid toàn thân' },
//   { value: 'Điều trị khác', label: 'Điều trị khác' },
// ];
//
// /** BS-36b "B7 · Điều trị" (step 7 of 9): treatment groups and the prescription. */
// export default function TreatmentScreen() {
//   const router = useRouter();
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const form = useRecordForm(id, 'treatment');
//   const values = form.values;
//   const groups = values.groups ?? [];
//   // The prescription needs at least one drug: with the H1 group ticked, its drug name is required to go on.
//   const missingDrug = groups.includes(H1) && !(values.drugName ?? '').trim();
//
//   return (
//     <RecordStepScreen
//       form={form}
//       section="B"
//       step={{ title: 'B7 · Điều trị', step: 7 }}
//       nextDisabled={missingDrug}
//       onNext={() => router.push({ pathname: '/record/[id]/follow-up', params: { id } })}>
//       <ThemedText style={styles.label}>Nhóm điều trị</ThemedText>
//       <View style={styles.groups}>
//         <CheckGroup
//           accessibilityLabel="Nhóm điều trị"
//           options={GROUPS}
//           values={groups}
//           onChange={(next) => form.update({ groups: next })}
//           renderChildren={(group) =>
//             group === H1 ? (
//               <ChildFields>
//                 <FieldRow label="Tên thuốc">
//                   <FieldInput
//                     accessibilityLabel="Tên thuốc"
//                     value={values.drugName ?? ''}
//                     onChangeText={(drugName) => form.update({ drugName })}
//                     placeholder="Ví dụ: Bilastine 20 mg"
//                     active
//                   />
//                 </FieldRow>
//                 <View style={styles.pair}>
//                   <View style={styles.cell}>
//                     <FieldRow label="Liều dùng">
//                       <FieldInput
//                         accessibilityLabel="Liều dùng"
//                         value={values.drugDose ?? ''}
//                         onChangeText={(drugDose) => form.update({ drugDose })}
//                       />
//                     </FieldRow>
//                   </View>
//                   <View style={styles.cell}>
//                     <FieldRow label="Thời gian">
//                       <FieldInput
//                         accessibilityLabel="Thời gian dùng, tính bằng tuần"
//                         value={values.drugWeeks ?? ''}
//                         onChangeText={(text) => form.update({ drugWeeks: text.replace(/\D/g, '').slice(0, 3) })}
//                         keyboardType="number-pad"
//                         suffix="tuần"
//                       />
//                     </FieldRow>
//                   </View>
//                 </View>
//               </ChildFields>
//             ) : null
//           }
//         />
//       </View>
//       <NoteBox icon="InfoCircleOutlined" tone="neutral" text="Đơn thuốc cần ít nhất 1 thuốc. Nhóm chưa chọn sẽ không mở ô nhập." />
//     </RecordStepScreen>
//   );
// }
//
// const styles = StyleSheet.create({
//   label: {
//     fontSize: 14,
//     lineHeight: 22,
//     fontWeight: 500,
//   },
//   groups: {
//     marginTop: -8,
//   },
//   pair: {
//     flexDirection: 'row',
//     gap: 14,
//   },
//   cell: {
//     flex: 1,
//     minWidth: 0,
//   },
// });
//
