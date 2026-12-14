// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { Pressable, StyleSheet, View } from 'react-native';
//
// import type { CinduTest } from '@/doctor/api/records';
// import { AntIcon } from '@/shared/components/icons/ant-icon';
// import { AddRowButton } from '@/doctor/components/records/add-row-button';
// import { ChildFields } from '@/doctor/components/records/child-fields';
// import { ChoiceGroup, type ChoiceOption } from '@/doctor/components/records/choice-group';
// import { FieldInput } from '@/doctor/components/records/field-input';
// import { FieldRow } from '@/doctor/components/records/field-row';
// import { RecordStepScreen } from '@/doctor/components/records/record-step-screen';
// import { RecordTag } from '@/shared/components/records/record-tag';
// import { useRecordForm } from '@/doctor/components/records/use-record-form';
// import { ThemedText } from '@/shared/components/themed-text';
// import { Colors } from '@/shared/constants/theme';
//
// const YES_NO: ChoiceOption<'yes' | 'no'>[] = [
//   { value: 'yes', label: 'Có' },
//   { value: 'no', label: 'Không' },
// ];
//
// const RESULTS: ChoiceOption<'positive' | 'negative'>[] = [
//   { value: 'positive', label: 'Dương tính' },
//   { value: 'negative', label: 'Âm tính' },
// ];
//
// /** Score fields of a test: label, field in the data, upper limit shown as "/ n". */
// const SCORES: { label: string; key: 'fricScore' | 'itch' | 'pain' | 'burning'; max: number; placeholder?: string }[] = [
//   { label: 'FricScore', key: 'fricScore', max: 4 },
//   { label: 'Ngứa (NRS)', key: 'itch', max: 10 },
//   { label: 'Đau (NRS)', key: 'pain', max: 10 },
//   { label: 'Bỏng rát (NRS)', key: 'burning', max: 10, placeholder: '0–10' },
// ];
//
// /** Digits only, no more than `max`; an empty field is no score. */
// function parseScore(text: string, max: number): number | undefined {
//   const digits = text.replace(/\D/g, '').slice(0, 2);
//   return digits === '' ? undefined : Math.min(Number(digits), max);
// }
//
// /** BS-34 "B2.4 · Test kích thích CIndU" (step 3 of 9). */
// export default function CinduScreen() {
//   const router = useRouter();
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const form = useRecordForm(id, 'cindu');
//   const values = form.values;
//   const tests = values.tests ?? [];
//
//   function updateTest(testId: string, patch: Partial<CinduTest>) {
//     form.update({ tests: tests.map((test) => (test.id === testId ? { ...test, ...patch } : test)) });
//   }
//
//   function addTest() {
//     // Copy drafted by the agent: the design does not say how a new test is named. Needs designer sign-off.
//     form.update({ tests: [...tests, { id: `t-${Date.now()}`, name: `Test CIndU ${tests.length + 1}` }] });
//   }
//
//   return (
//     <RecordStepScreen
//       form={form}
//       section="B"
//       step={{ title: 'B2.4 · Test kích thích CIndU', step: 3 }}
//       onNext={() => router.push({ pathname: '/record/[id]/history', params: { id } })}>
//       <View style={styles.card}>
//         <FieldRow label="Ngừng kháng histamine trước test">
//           <ChoiceGroup
//             accessibilityLabel="Ngừng kháng histamine trước test"
//             options={YES_NO}
//             value={values.stoppedAntihistamine}
//             onChange={(stoppedAntihistamine) => form.update({ stoppedAntihistamine })}
//           />
//         </FieldRow>
//         {values.stoppedAntihistamine === 'yes' ? (
//           <ChildFields>
//             <FieldRow label="Thời gian ngừng">
//               <FieldInput
//                 accessibilityLabel="Thời gian ngừng, tính bằng ngày"
//                 width={150}
//                 value={values.stoppedFor ?? ''}
//                 onChangeText={(text) => form.update({ stoppedFor: text.replace(/\D/g, '').slice(0, 3) })}
//                 keyboardType="number-pad"
//                 suffix="ngày"
//               />
//             </FieldRow>
//           </ChildFields>
//         ) : null}
//       </View>
//
//       {tests.map((test) => (
//         <View key={test.id} style={styles.test}>
//           <View style={styles.testHead}>
//             <ThemedText style={styles.testName}>{test.name}</ThemedText>
//             <Pressable
//               accessibilityRole="button"
//               accessibilityLabel={`Xoá ${test.name}`}
//               hitSlop={8}
//               onPress={() => form.update({ tests: tests.filter((candidate) => candidate.id !== test.id) })}
//               style={styles.delete}>
//               <AntIcon name="DeleteOutlined" size={18} color={Colors.inkTertiary} />
//             </Pressable>
//           </View>
//           <ChoiceGroup
//             accessibilityLabel={`Kết quả ${test.name}`}
//             options={RESULTS}
//             value={test.result}
//             onChange={(result) => updateTest(test.id, { result })}
//           />
//           <View style={styles.grid}>
//             {SCORES.map((score) => (
//               <View key={score.key} style={styles.cell}>
//                 <FieldRow label={score.label}>
//                   <FieldInput
//                     accessibilityLabel={`${score.label} của ${test.name}`}
//                     value={test[score.key] === undefined ? '' : String(test[score.key])}
//                     onChangeText={(text) => updateTest(test.id, { [score.key]: parseScore(text, score.max) })}
//                     keyboardType="number-pad"
//                     placeholder={score.placeholder}
//                     suffix={`/ ${score.max}`}
//                   />
//                 </FieldRow>
//               </View>
//             ))}
//           </View>
//         </View>
//       ))}
//
//       {/* The design draws no content for this row (Temptest, "Âm tính"): it only shows the header (deliberate deviation). */}
//       <View accessible accessibilityLabel="Mày đay do lạnh, Temptest, âm tính" style={styles.collapsed}>
//         <ThemedText style={styles.collapsedTitle}>Mày đay do lạnh · Temptest</ThemedText>
//         <RecordTag label="Âm tính" />
//         <AntIcon name="DownOutlined" size={14} color={Colors.inkTertiary} />
//       </View>
//
//       <AddRowButton label="+ Thêm test CIndU" onPress={addTest} />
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
//   test: {
//     gap: 12,
//     padding: 14,
//     borderRadius: 16,
//     borderWidth: 1.5,
//     borderColor: Colors.primary,
//   },
//   testHead: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },
//   testName: {
//     flex: 1,
//     fontSize: 15,
//     lineHeight: 22,
//     fontWeight: 600,
//   },
//   delete: {
//     width: 32,
//     height: 32,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   grid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 14,
//   },
//   cell: {
//     flexBasis: '47%',
//     flexGrow: 1,
//   },
//   collapsed: {
//     minHeight: 44,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     paddingVertical: 12,
//     paddingHorizontal: 14,
//     borderRadius: 12,
//     backgroundColor: Colors.fillQuaternary,
//   },
//   collapsedTitle: {
//     flex: 1,
//     fontSize: 15,
//     lineHeight: 22,
//   },
// });
//
