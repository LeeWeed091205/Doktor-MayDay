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
// import { ChoiceGroup, type ChoiceOption } from '@/doctor/components/records/choice-group';
// import { FieldRow } from '@/doctor/components/records/field-row';
// import { NoteBox } from '@/doctor/components/records/note-box';
// import { RecordStepScreen } from '@/doctor/components/records/record-step-screen';
// import { useRecordForm } from '@/doctor/components/records/use-record-form';
// import { Colors } from '@/shared/constants/theme';
//
// type Main = 'csu' | 'cindu' | 'both';
//
// const MAIN: ChoiceOption<Main>[] = [
//   { value: 'csu', label: 'CSU' },
//   { value: 'cindu', label: 'CIndU' },
//   { value: 'both', label: 'CSU + CIndU' },
// ];
//
// const CSU_GROUPS: ChoiceOption<string>[] = [
//   { value: 'Type I', label: 'Type I' },
//   { value: 'Type IIb', label: 'Type IIb' },
//   { value: 'Chồng lấp Type I + Type IIb', label: 'Chồng lấp Type I + Type IIb' },
//   { value: 'Không xác định', label: 'Không xác định' },
// ];
//
// const CINDU_GROUPS: ChoiceOption<string>[] = [
//   { value: 'Chứng da vẽ nổi', label: 'Chứng da vẽ nổi' },
//   { value: 'Mày đay cholinergic', label: 'Mày đay cholinergic' },
//   { value: 'Mày đay do lạnh', label: 'Mày đay do lạnh' },
// ];
//
// const CINDU_OTHER: ChoiceOption<string>[] = [
//   { value: 'Adrenergic · Ánh sáng · Nước · Khác', label: 'Adrenergic · Ánh sáng · Nước · Khác' },
// ];
//
// /** Short names shown in the A0 preview ("CSU Type IIb + Da vẽ nổi"). */
// const SHORT: Record<string, string> = {
//   'Chứng da vẽ nổi': 'Da vẽ nổi',
//   'Mày đay cholinergic': 'Cholinergic',
//   'Mày đay do lạnh': 'Lạnh',
// };
//
// /** BS-36 "B6 · Chẩn đoán xác định" (step 6 of 9). */
// export default function DiagnosisScreen() {
//   const router = useRouter();
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const form = useRecordForm(id, 'diagnosis');
//   const values = form.values;
//   const main = values.main;
//   const showCsu = main === 'csu' || main === 'both';
//   const showCindu = main === 'cindu' || main === 'both';
//
//   const preview = [
//     showCsu ? `CSU${values.csuGroup ? ` ${values.csuGroup}` : ''}` : undefined,
//     ...(showCindu ? (values.cinduGroups ?? []).map((group) => SHORT[group] ?? group) : []),
//   ]
//     .filter(Boolean)
//     .join(' + ');
//
//   return (
//     <RecordStepScreen
//       form={form}
//       section="B"
//       step={{ title: 'B6 · Chẩn đoán xác định', step: 6 }}
//       onNext={() => router.push({ pathname: '/record/[id]/treatment', params: { id } })}>
//       <View style={styles.card}>
//         <FieldRow label="Chẩn đoán chính">
//           <ChoiceGroup
//             accessibilityLabel="Chẩn đoán chính"
//             options={MAIN}
//             value={main}
//             onChange={(next) => form.update({ main: next })}
//           />
//         </FieldRow>
//         {main ? (
//           <ChildFields>
//             {showCsu ? (
//               <FieldRow label="Phân nhóm CSU">
//                 <ChoiceGroup
//                   accessibilityLabel="Phân nhóm CSU"
//                   layout="list"
//                   options={CSU_GROUPS}
//                   value={values.csuGroup}
//                   onChange={(csuGroup) => form.update({ csuGroup })}
//                 />
//               </FieldRow>
//             ) : null}
//             {showCindu ? (
//               <>
//                 <FieldRow label="Phân nhóm CIndU chính">
//                   <CheckGroup
//                     accessibilityLabel="Phân nhóm CIndU chính"
//                     options={CINDU_GROUPS}
//                     values={values.cinduGroups ?? []}
//                     onChange={(cinduGroups) => form.update({ cinduGroups })}
//                   />
//                 </FieldRow>
//                 <FieldRow label="CIndU khác">
//                   <CheckGroup
//                     accessibilityLabel="CIndU khác"
//                     options={CINDU_OTHER}
//                     values={values.cinduOther ?? []}
//                     onChange={(cinduOther) => form.update({ cinduOther })}
//                   />
//                 </FieldRow>
//               </>
//             ) : null}
//           </ChildFields>
//         ) : null}
//       </View>
//
//       {/* The sentence is the design's; the fallback when nothing is chosen yet is drafted by the agent. */}
//       <NoteBox
//         icon="SyncOutlined"
//         text={`Mục A0 ở đầu bệnh án sẽ hiển thị “${preview || 'kết quả chẩn đoán bạn chọn'}”.`}
//       />
//     </RecordStepScreen>
//   );
// }
//
// const styles = StyleSheet.create({
//   card: {
//     gap: 18,
//     paddingVertical: 16,
//     paddingHorizontal: 14,
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: Colors.borderSecondary,
//     backgroundColor: Colors.background,
//   },
// });
//
