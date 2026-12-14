// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { StyleSheet, View } from 'react-native';
//
// import { AccordionCard } from '@/doctor/components/records/accordion-card';
// import { FieldInput } from '@/doctor/components/records/field-input';
// import { FieldRow } from '@/doctor/components/records/field-row';
// import { RecordStepScreen } from '@/doctor/components/records/record-step-screen';
// import { RecordTag } from '@/shared/components/records/record-tag';
// import { useRecordForm } from '@/doctor/components/records/use-record-form';
// import { AntIcon } from '@/shared/components/icons/ant-icon';
// import { ThemedText } from '@/shared/components/themed-text';
// import { formatDate } from '@/doctor/components/worklist/format';
// import { Colors } from '@/shared/constants/theme';
//
// /** BS-32 "A. Hành chính": the patient's data from the HIS (read only) and the doctor's own occupation field. */
// export default function AdministrativeScreen() {
//   const router = useRouter();
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const form = useRecordForm(id, 'administrative');
//   const record = form.record;
//
//   // A record that came without HIS rows shows what the record itself knows about the patient.
//   const rows =
//     record?.hisFields ??
//     (record
//       ? [
//           { label: 'Họ và tên', value: record.patient.name },
//           { label: 'Ngày sinh', value: formatDate(record.patient.birthDate) || '—' },
//           { label: 'Giới tính', value: record.patient.gender || '—' },
//         ]
//       : []);
//
//   return (
//     <RecordStepScreen
//       form={form}
//       section="A"
//       contentTone="layout"
//       onNext={() => router.push({ pathname: '/record/[id]/course', params: { id } })}>
//       <View style={styles.card}>
//         <View style={styles.cardHead}>
//           <View style={styles.tile}>
//             <AntIcon name="IdcardOutlined" size={16} color={Colors.primary} />
//           </View>
//           <ThemedText style={styles.cardTitle}>A1 · Hành chính</ThemedText>
//           <RecordTag label="Từ HIS" tone="blue" />
//         </View>
//
//         <View style={styles.rows}>
//           {rows.map((row, index) => (
//             <View key={row.label} style={[styles.row, index === rows.length - 1 && styles.rowLast]}>
//               <ThemedText themeColor="inkSecondary" style={styles.rowLabel}>
//                 {row.label}
//               </ThemedText>
//               <ThemedText style={styles.rowValue}>{row.value}</ThemedText>
//             </View>
//           ))}
//         </View>
//
//         <View style={styles.sync}>
//           <AntIcon name="SyncOutlined" size={12} color={Colors.inkTertiary} />
//           <ThemedText themeColor="inkTertiary" style={styles.syncText}>
//             Đồng bộ HIS lúc {record?.hisSyncedAt ?? '—'} · Sửa tại HIS
//           </ThemedText>
//         </View>
//
//         <FieldRow label="Nghề nghiệp" tag={<RecordTag label="BS chỉnh sửa" tone="cyan" />}>
//           <FieldInput
//             accessibilityLabel="Nghề nghiệp"
//             value={form.values.occupation ?? ''}
//             onChangeText={(text) => form.update({ occupation: text })}
//             suffixIcon="DownOutlined"
//           />
//         </FieldRow>
//       </View>
//
//       {/* The design draws no content for this card ("Chờ chốt phạm vi"): it shows its header only (deliberate deviation). */}
//       <AccordionCard title="A2 · Chẩn đoán tuyến trước & BHYT" meta="Chờ chốt phạm vi" icon="SafetyCertificateOutlined" tone="cyan" disabled />
//     </RecordStepScreen>
//   );
// }
//
// const styles = StyleSheet.create({
//   card: {
//     gap: 16,
//     paddingHorizontal: 14,
//     paddingBottom: 16,
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: Colors.borderSecondary,
//     backgroundColor: Colors.background,
//   },
//   cardHead: {
//     minHeight: 52,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 10,
//   },
//   tile: {
//     width: 32,
//     height: 32,
//     alignItems: 'center',
//     justifyContent: 'center',
//     borderRadius: 10,
//     backgroundColor: Colors.primarySoft,
//   },
//   cardTitle: {
//     flex: 1,
//     fontSize: 16,
//     lineHeight: 24,
//     fontWeight: 600,
//   },
//   rows: {
//     paddingHorizontal: 14,
//     paddingVertical: 2,
//     borderRadius: 12,
//     backgroundColor: Colors.fillQuaternary,
//   },
//   row: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     gap: 12,
//     paddingVertical: 9,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.borderSecondary,
//   },
//   rowLast: {
//     borderBottomWidth: 0,
//   },
//   rowLabel: {
//     fontSize: 14,
//     lineHeight: 21,
//   },
//   rowValue: {
//     flexShrink: 1,
//     fontSize: 14,
//     lineHeight: 21,
//     fontWeight: 500,
//     textAlign: 'right',
//   },
//   sync: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//   },
//   syncText: {
//     fontSize: 12,
//     lineHeight: 18,
//   },
// });
//
