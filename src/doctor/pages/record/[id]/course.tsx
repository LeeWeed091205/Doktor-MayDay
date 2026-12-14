// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { useState } from 'react';
// import { StyleSheet } from 'react-native';
//
// import { AccordionCard } from '@/doctor/components/records/accordion-card';
// import { ChildFields } from '@/doctor/components/records/child-fields';
// import { ChoiceGroup, type ChoiceOption } from '@/doctor/components/records/choice-group';
// import { FieldInput } from '@/doctor/components/records/field-input';
// import { FieldRow } from '@/doctor/components/records/field-row';
// import { RecordStepScreen } from '@/doctor/components/records/record-step-screen';
// import { RecordTag } from '@/shared/components/records/record-tag';
// import { useRecordForm } from '@/doctor/components/records/use-record-form';
// import { ThemedText } from '@/shared/components/themed-text';
//
// const MANIFESTATIONS = [
//   { value: 'wheals', label: 'Chỉ sẩn phù' },
//   { value: 'angioedema', label: 'Chỉ phù mạch' },
//   { value: 'both', label: 'Sẩn phù + phù mạch' },
// ];
//
// const TRIGGERS = [
//   { value: 'random', label: 'Một cách ngẫu nhiên' },
//   { value: 'stimulus', label: 'Khi có yếu tố kích thích' },
//   { value: 'both', label: 'Cả hai: ngẫu nhiên và khi có yếu tố kích thích' },
// ];
//
// const DOMINANT = [
//   { value: 'random', label: 'Ngẫu nhiên' },
//   { value: 'stimulus', label: 'Kích thích' },
//   { value: 'equal', label: 'Tương đương' },
//   { value: 'unknown', label: 'Không rõ' },
// ];
//
// const YES_NO: ChoiceOption<'yes' | 'no'>[] = [
//   { value: 'yes', label: 'Có' },
//   { value: 'no', label: 'Không' },
// ];
//
// // Card 2.2 counts eight fields; the design draws three of them, the others only exist in the data.
// const WHEAL_SLOTS = 8;
//
// function clock(iso: string | undefined): string {
//   const date = iso ? new Date(iso) : undefined;
//   if (!date || Number.isNaN(date.getTime())) {
//     return '';
//   }
//   return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
// }
//
// /** BS-33 "B2 · Diễn biến & biểu hiện" (step 2 of 9). */
// export default function CourseScreen() {
//   const router = useRouter();
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const form = useRecordForm(id, 'course');
//   const [wheals, setWheals] = useState(true);
//   const values = form.values;
//
//   const whealCount =
//     [values.triggers, values.dominant, values.currentWheals].filter(Boolean).length +
//     Object.values(values.wheal ?? {}).filter(Boolean).length;
//   const reported = values.reportedOnsetWeeks;
//   const editedAt = clock(values.onsetEditedAt);
//
//   return (
//     <RecordStepScreen
//       form={form}
//       section="B"
//       step={{ title: 'B2 · Diễn biến & biểu hiện', step: 2 }}
//       onNext={() => router.push({ pathname: '/record/[id]/cindu', params: { id } })}>
//       <FieldRow label="Thời gian từ khi khởi phát" tag={<RecordTag label="BS chỉnh sửa" tone="cyan" />}>
//         <FieldInput
//           accessibilityLabel="Thời gian từ khi khởi phát, tính bằng tuần"
//           width={160}
//           value={values.onsetWeeks ?? ''}
//           onChangeText={(text) =>
//             form.update({ onsetWeeks: text.replace(/\D/g, '').slice(0, 3), onsetEditedAt: new Date().toISOString() })
//           }
//           keyboardType="number-pad"
//           suffix="tuần"
//         />
//       </FieldRow>
//       {reported ? (
//         <ThemedText themeColor="inkTertiary" style={styles.reported}>
//           Bệnh nhân khai {reported} tuần{editedAt ? ` · BS sửa ${editedAt}` : ''}
//         </ThemedText>
//       ) : null}
//
//       <FieldRow label="Biểu hiện trong quá trình bệnh" tag={<RecordTag label="BN tự khai" tone="purple" />}>
//         <ChoiceGroup
//           accessibilityLabel="Biểu hiện trong quá trình bệnh"
//           options={MANIFESTATIONS}
//           value={values.manifestation}
//           onChange={(manifestation) => form.update({ manifestation })}
//         />
//       </FieldRow>
//
//       <AccordionCard
//         title="2.2 · Đặc điểm sẩn phù"
//         meta={`${Math.min(whealCount, WHEAL_SLOTS)}/${WHEAL_SLOTS} trường`}
//         icon="FormOutlined"
//         expanded={wheals}
//         onToggle={() => setWheals((open) => !open)}>
//         <ChildFields>
//           <FieldRow label="Hoàn cảnh xuất hiện sẩn phù">
//             <ChoiceGroup
//               accessibilityLabel="Hoàn cảnh xuất hiện sẩn phù"
//               layout="list"
//               options={TRIGGERS}
//               value={values.triggers}
//               onChange={(triggers) => form.update({ triggers })}
//             />
//           </FieldRow>
//           {values.triggers === 'both' ? (
//             <ChildFields>
//               <FieldRow label="Trường hợp nào chiếm ưu thế?">
//                 <ChoiceGroup
//                   accessibilityLabel="Trường hợp nào chiếm ưu thế"
//                   options={DOMINANT}
//                   value={values.dominant}
//                   onChange={(dominant) => form.update({ dominant })}
//                 />
//               </FieldRow>
//             </ChildFields>
//           ) : null}
//           <FieldRow label="Hiện tại có sẩn phù" tag={<RecordTag label="BN tự khai" tone="purple" />}>
//             <ChoiceGroup
//               accessibilityLabel="Hiện tại có sẩn phù"
//               options={YES_NO}
//               value={values.currentWheals}
//               onChange={(currentWheals) => form.update({ currentWheals })}
//             />
//           </FieldRow>
//         </ChildFields>
//       </AccordionCard>
//
//       {/* The design draws no content for card 2.3 (0/7 fields): it shows its header only (deliberate deviation). */}
//       <AccordionCard title="2.3 · Đặc điểm phù mạch" meta="0/7 trường" icon="FormOutlined" disabled />
//     </RecordStepScreen>
//   );
// }
//
// const styles = StyleSheet.create({
//   reported: {
//     marginTop: -10,
//     fontSize: 12,
//     lineHeight: 18,
//   },
// });
//
