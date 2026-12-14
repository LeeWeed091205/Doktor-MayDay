// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { useState } from 'react';
// import { Pressable, StyleSheet, TextInput, View } from 'react-native';
//
// import type { StopRow } from '@/doctor/api/records';
// import { formatDobInput, isoToDob, parseDob } from '@/shared/components/patients/validate';
// import { AddRowButton } from '@/doctor/components/records/add-row-button';
// import { ChildFields } from '@/doctor/components/records/child-fields';
// import { ChoiceGroup, type ChoiceOption } from '@/doctor/components/records/choice-group';
// import { FieldInput } from '@/doctor/components/records/field-input';
// import { FieldRow } from '@/doctor/components/records/field-row';
// import { RecordStepScreen } from '@/doctor/components/records/record-step-screen';
// import { useRecordForm } from '@/doctor/components/records/use-record-form';
// import { ThemedText } from '@/shared/components/themed-text';
// import { Button } from '@/shared/components/ui/button';
// import { Colors, FontFamily } from '@/shared/constants/theme';
//
// const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
//
// const WEEKS: ChoiceOption<'4' | '8' | '12'>[] = [
//   { value: '4', label: '4 tuần' },
//   { value: '8', label: '8 tuần' },
//   { value: '12', label: '12 tuần' },
// ];
//
// const YES_NO: ChoiceOption<'yes' | 'no'>[] = [
//   { value: 'no', label: 'Không' },
//   { value: 'yes', label: 'Có' },
// ];
//
// /** yyyy-mm-dd of the device's date `weeks` weeks from today. */
// function inWeeks(weeks: number): string {
//   const date = new Date();
//   date.setDate(date.getDate() + weeks * 7);
//   return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
// }
//
// /** BS-41 "C. Tái khám & tóm tắt": the next visit, drugs to stop before it, and the summary of the visit. */
// export default function FollowUpScreen() {
//   const router = useRouter();
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const form = useRecordForm(id, 'followUp');
//   // What the doctor is typing in the date field; the saved date is shown while nothing is being typed.
//   const [dateText, setDateText] = useState<string | undefined>();
//   const [editingId, setEditingId] = useState<string | undefined>();
//   const values = form.values;
//   const stopRows = values.stopRows ?? [];
//
//   const shownDate = dateText ?? isoToDob(values.date ?? '');
//   const parsed = parseDob(shownDate);
//   const weekday = parsed ? WEEKDAYS[new Date(`${parsed}T00:00:00`).getDay()] : undefined;
//   const chosenWeeks = (['4', '8', '12'] as const).find((weeks) => parsed === inWeeks(Number(weeks)));
//
//   function changeDate(text: string) {
//     const formatted = formatDobInput(text);
//     setDateText(formatted);
//     const iso = parseDob(formatted);
//     if (iso) {
//       form.update({ date: iso });
//     } else if (formatted === '') {
//       form.update({ date: undefined });
//     }
//   }
//
//   function pickWeeks(weeks: '4' | '8' | '12') {
//     setDateText(undefined);
//     form.update({ date: inWeeks(Number(weeks)) });
//   }
//
//   function changeRow(rowId: string, patch: Partial<StopRow>) {
//     form.update({ stopRows: stopRows.map((row) => (row.id === rowId ? { ...row, ...patch } : row)) });
//   }
//
//   function addRow() {
//     const created: StopRow = { id: `s-${Date.now()}`, name: '', from: '', days: '', reason: '' };
//     form.update({ stopRows: [...stopRows, created] });
//     setEditingId(created.id);
//   }
//
//   return (
//     <RecordStepScreen
//       form={form}
//       section="C"
//       nextLabel="Rà soát & hoàn tất"
//       onNext={() => router.push({ pathname: '/record/[id]/review', params: { id } })}>
//       <View style={styles.card}>
//         <FieldRow label="Ngày hẹn tái khám">
//           <FieldInput
//             accessibilityLabel="Ngày hẹn tái khám, ngày tháng năm"
//             active
//             value={shownDate}
//             onChangeText={changeDate}
//             keyboardType="number-pad"
//             maxLength={10}
//             placeholder="dd/mm/yyyy"
//             suffix={weekday}
//             suffixIcon="CalendarOutlined"
//           />
//         </FieldRow>
//       </View>
//       <View style={styles.weeks}>
//         <ChoiceGroup accessibilityLabel="Hẹn sau bao nhiêu tuần" options={WEEKS} value={chosenWeeks} onChange={pickWeeks} />
//       </View>
//
//       <View style={styles.card}>
//         <FieldRow label="Ngừng thuốc trước lần khám sau">
//           <ChoiceGroup
//             accessibilityLabel="Ngừng thuốc trước lần khám sau"
//             options={YES_NO}
//             value={values.stopRx}
//             onChange={(stopRx) => form.update({ stopRx })}
//           />
//         </FieldRow>
//         {values.stopRx === 'yes' ? (
//           <ChildFields>
//             {stopRows.map((row) => (
//               <StopRowCard
//                 key={row.id}
//                 row={row}
//                 editing={editingId === row.id}
//                 onEdit={() => setEditingId(row.id)}
//                 onDone={() => setEditingId(undefined)}
//                 onChange={(patch) => changeRow(row.id, patch)}
//               />
//             ))}
//             <AddRowButton label="+ Thêm dòng" onPress={addRow} />
//           </ChildFields>
//         ) : null}
//         <FieldRow label="Tóm tắt buổi khám">
//           <SummaryInput value={values.summary ?? ''} onChangeText={(summary) => form.update({ summary })} />
//         </FieldRow>
//       </View>
//     </RecordStepScreen>
//   );
// }
//
// type StopRowCardProps = {
//   row: StopRow;
//   editing: boolean;
//   onEdit: () => void;
//   onDone: () => void;
//   onChange: (patch: Partial<StopRow>) => void;
// };
//
// /** One drug to stop before the next visit: "Tên thuốc" and "Từ … · n ngày · lý do". The edit form is drafted by the agent. */
// function StopRowCard({ row, editing, onEdit, onDone, onChange }: StopRowCardProps) {
//   if (editing) {
//     return (
//       <View style={styles.stopCard}>
//         <View style={styles.stopForm}>
//           <FieldRow label="Tên thuốc">
//             <FieldInput accessibilityLabel="Tên thuốc cần ngừng" value={row.name} onChangeText={(name) => onChange({ name })} active />
//           </FieldRow>
//           <FieldRow label="Ngừng từ ngày">
//             <FieldInput
//               accessibilityLabel="Ngừng từ ngày"
//               value={row.from}
//               onChangeText={(text) => onChange({ from: formatDobInput(text) })}
//               keyboardType="number-pad"
//               maxLength={10}
//               placeholder="dd/mm/yyyy"
//             />
//           </FieldRow>
//           <FieldRow label="Số ngày">
//             <FieldInput accessibilityLabel="Số ngày ngừng" value={row.days} onChangeText={(days) => onChange({ days })} />
//           </FieldRow>
//           <FieldRow label="Lý do">
//             <FieldInput accessibilityLabel="Lý do ngừng thuốc" value={row.reason} onChangeText={(reason) => onChange({ reason })} />
//           </FieldRow>
//           <Button label="Xong" variant="secondary" shape="pill" onPress={onDone} />
//         </View>
//       </View>
//     );
//   }
//
//   return (
//     <Pressable accessibilityRole="button" accessibilityLabel={`Sửa ${row.name || 'dòng ngừng thuốc'}`} onPress={onEdit} style={styles.stopCard}>
//       <ThemedText style={styles.stopName}>{row.name || 'Thuốc chưa đặt tên'}</ThemedText>
//       <ThemedText themeColor="inkSecondary" style={styles.stopLine}>
//         {['Từ ' + (row.from || '—'), row.days, row.reason].filter(Boolean).join(' · ')}
//       </ThemedText>
//     </Pressable>
//   );
// }
//
// /** Multi-line field of the summary (BS-41): grey fill, radius 12, 96 high at least. */
// function SummaryInput({ value, onChangeText }: { value: string; onChangeText: (text: string) => void }) {
//   const [focused, setFocused] = useState(false);
//   return (
//     <View style={[styles.area, focused && styles.areaFocused]}>
//       <TextInput
//         accessibilityLabel="Tóm tắt buổi khám"
//         multiline
//         textAlignVertical="top"
//         placeholderTextColor={Colors.inkTertiary}
//         selectionColor={Colors.primary}
//         value={value}
//         onChangeText={onChangeText}
//         onFocus={() => setFocused(true)}
//         onBlur={() => setFocused(false)}
//         style={styles.areaInput}
//       />
//     </View>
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
//   weeks: {
//     marginTop: -6,
//   },
//   stopCard: {
//     gap: 2,
//     paddingVertical: 10,
//     paddingHorizontal: 14,
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: Colors.borderSecondary,
//   },
//   stopForm: {
//     gap: 12,
//     paddingVertical: 4,
//   },
//   stopName: {
//     fontSize: 15,
//     lineHeight: 22,
//     fontWeight: 600,
//   },
//   stopLine: {
//     fontSize: 13,
//     lineHeight: 20,
//   },
//   area: {
//     minHeight: 96,
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: 'transparent',
//     backgroundColor: Colors.fillQuaternary,
//   },
//   areaFocused: {
//     borderColor: Colors.primary,
//     backgroundColor: Colors.primarySoft,
//   },
//   areaInput: {
//     minHeight: 94,
//     paddingVertical: 12,
//     paddingHorizontal: 14,
//     fontSize: 16,
//     lineHeight: 24,
//     fontFamily: FontFamily.body,
//     color: Colors.text,
//   },
// });
//
