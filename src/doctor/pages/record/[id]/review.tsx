// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { useState } from 'react';
// import { Pressable, StyleSheet, View } from 'react-native';
//
// import { completeRecord, type MedicalRecord } from '@/doctor/api/records';
// import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
// import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
// import { AntIcon } from '@/shared/components/icons/ant-icon';
// import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
// import { CheckGroup } from '@/doctor/components/records/check-group';
// import { RecordStepScreen } from '@/doctor/components/records/record-step-screen';
// import { useRecordForm } from '@/doctor/components/records/use-record-form';
// import { ThemedText } from '@/shared/components/themed-text';
// import { formatDate } from '@/doctor/components/worklist/format';
// import { Colors, Radius } from '@/shared/constants/theme';
//
// type ReviewRoute = '/record/[id]/diagnosis' | '/record/[id]/treatment' | '/record/[id]/lab-order' | '/record/[id]/follow-up';
//
// type ReviewRow = { key: string; label: string; value: string; icon: AntIconName; route?: ReviewRoute };
//
// const CONFIRM = [{ value: 'confirmed', label: 'Tôi đã kiểm tra nội dung. Sau khi hoàn tất, bệnh án chuyển sang chỉ đọc.' }];
//
// const EMPTY = 'Chưa điền';
//
// function diagnosisText(record: MedicalRecord): string {
//   const main = record.diagnosis?.main;
//   if (!main) {
//     return EMPTY;
//   }
//   const parts = [
//     main === 'cindu' ? undefined : `CSU${record.diagnosis?.csuGroup ? ` ${record.diagnosis.csuGroup}` : ''}`,
//     ...(main === 'csu' ? [] : (record.diagnosis?.cinduGroups ?? [])),
//   ].filter(Boolean);
//   return parts.join(' + ') || EMPTY;
// }
//
// function treatmentText(record: MedicalRecord): string {
//   const treatment = record.treatment;
//   if (!treatment?.drugName) {
//     return EMPTY;
//   }
//   return `${treatment.drugName}${treatment.drugDose ? ` × ${treatment.drugDose}` : ''}${treatment.drugWeeks ? ` · ${treatment.drugWeeks} tuần` : ''}`;
// }
//
// function followUpText(record: MedicalRecord): string {
//   const followUp = record.followUp;
//   if (!followUp?.date) {
//     return EMPTY;
//   }
//   const first = followUp.stopRx === 'yes' ? followUp.stopRows?.[0] : undefined;
//   const stop = first?.name ? ` · ngừng ${first.name.split(' ')[0]}${first.days ? ` ${first.days} trước` : ''}` : '';
//   return `${formatDate(followUp.date)}${stop}`;
// }
//
// /** BS-42 "Rà soát trước khi hoàn tất": what the doctor wrote, the optional fields left empty, and the confirmation. */
// export default function ReviewScreen() {
//   const router = useRouter();
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const form = useRecordForm(id, 'review');
//   const [submitting, setSubmitting] = useState(false);
//   const [notice, setNotice] = useState<ResetNotice | undefined>();
//   const record = form.record;
//   const confirmed = form.values.confirmed === true;
//
//   const rows: ReviewRow[] = record
//     ? [
//         { key: 'diagnosis', label: 'Chẩn đoán', value: diagnosisText(record), icon: 'FileDoneOutlined', route: '/record/[id]/diagnosis' },
//         { key: 'treatment', label: 'Đơn thuốc', value: treatmentText(record), icon: 'MedicineBoxOutlined', route: '/record/[id]/treatment' },
//         // The summary text is the record's `labSummary`; "Sửa" opens the lab order screen (BS-37).
//         { key: 'lab', label: 'Xét nghiệm', value: record.labSummary ?? 'Chưa có chỉ định', icon: 'ExperimentOutlined', route: '/record/[id]/lab-order' },
//         { key: 'followUp', label: 'Tái khám', value: followUpText(record), icon: 'CalendarOutlined', route: '/record/[id]/follow-up' },
//       ]
//     : [];
//
//   async function handleComplete() {
//     setSubmitting(true);
//     setNotice(undefined);
//     try {
//       await completeRecord(id);
//       router.replace({ pathname: '/record/[id]/completed', params: { id } });
//     } catch (error) {
//       // Copy drafted by the agent: the design has no failure state for completing. Needs designer sign-off.
//       setNotice(resetNotice(error, 'Không thể hoàn tất bệnh án'));
//     } finally {
//       setSubmitting(false);
//     }
//   }
//
//   return (
//     <RecordStepScreen
//       form={form}
//       title="Rà soát bệnh án"
//       subtitle={id}
//       hideDraft
//       nextLabel="Hoàn tất bệnh án"
//       nextDisabled={!confirmed}
//       nextLoading={submitting}
//       onNext={handleComplete}>
//       {rows.map((row) => (
//         <View key={row.key} style={styles.row}>
//           <View style={styles.tile}>
//             <AntIcon name={row.icon} size={18} color={Colors.primary} />
//           </View>
//           <View style={styles.rowText}>
//             <ThemedText themeColor="inkTertiary" style={styles.rowLabel}>
//               {row.label}
//             </ThemedText>
//             <ThemedText style={styles.rowValue}>{row.value}</ThemedText>
//           </View>
//           {row.route ? (
//             <Pressable
//               accessibilityRole="button"
//               accessibilityLabel={`Sửa ${row.label}`}
//               hitSlop={8}
//               onPress={() => router.push({ pathname: row.route as ReviewRoute, params: { id } })}
//               style={styles.link}>
//               <ThemedText themeColor="primary" style={styles.linkText}>
//                 Sửa
//               </ThemedText>
//             </Pressable>
//           ) : null}
//         </View>
//       ))}
//
//       <View style={styles.missing}>
//         <View style={styles.missingHead}>
//           <View style={styles.missingTile}>
//             <AntIcon name="ExclamationCircleFilled" size={16} color={Colors.warning} />
//           </View>
//           <ThemedText style={styles.missingTitle}>2 trường tuỳ chọn còn trống</ThemedText>
//         </View>
//         {/* B2.5 (DLQI) has no screen in the design, so only the AAS7 line leads somewhere (agent choice by delegation 2026-12-08). */}
//         <View style={styles.missingRow}>
//           <ThemedText themeColor="inkSecondary" style={styles.missingLabel}>
//             B2.5 · Điểm DLQI
//           </ThemedText>
//         </View>
//         <View style={styles.missingRow}>
//           <ThemedText themeColor="inkSecondary" style={styles.missingLabel}>
//             B2.3 · Điểm AAS7
//           </ThemedText>
//           <Pressable
//             accessibilityRole="button"
//             accessibilityLabel="Đi tới B2.3 Điểm AAS7"
//             hitSlop={8}
//             onPress={() => router.push({ pathname: '/record/[id]/course', params: { id } })}>
//             <ThemedText themeColor="primary" style={styles.linkText}>
//               Đi tới
//             </ThemedText>
//           </Pressable>
//         </View>
//       </View>
//
//       <CheckGroup
//         accessibilityLabel="Xác nhận đã kiểm tra"
//         options={CONFIRM}
//         values={confirmed ? ['confirmed'] : []}
//         onChange={(values) => form.update({ confirmed: values.includes('confirmed') })}
//       />
//
//       {notice ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} /> : null}
//     </RecordStepScreen>
//   );
// }
//
// const styles = StyleSheet.create({
//   row: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 12,
//     paddingVertical: 12,
//     paddingHorizontal: 14,
//     borderRadius: 14,
//     borderWidth: 1,
//     borderColor: Colors.borderSecondary,
//   },
//   tile: {
//     width: 36,
//     height: 36,
//     alignItems: 'center',
//     justifyContent: 'center',
//     borderRadius: 10,
//     backgroundColor: Colors.primarySoft,
//   },
//   rowText: {
//     flex: 1,
//   },
//   rowLabel: {
//     fontSize: 13,
//     lineHeight: 20,
//   },
//   rowValue: {
//     fontSize: 15,
//     lineHeight: 22,
//     fontWeight: 500,
//   },
//   link: {
//     minHeight: 36,
//     justifyContent: 'center',
//   },
//   linkText: {
//     fontSize: 14,
//     lineHeight: 22,
//     fontWeight: 600,
//   },
//   // Design: 0 6px 14px -10px rgba(250,140,22,.18), 0 1px 3px -1px rgba(20,20,60,.05).
//   missing: {
//     gap: 6,
//     paddingVertical: 12,
//     paddingHorizontal: 14,
//     borderRadius: Radius.card,
//     borderWidth: 1,
//     borderColor: Colors.warningBorder,
//     backgroundColor: Colors.background,
//     shadowColor: Colors.warning,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.18,
//     shadowRadius: 8,
//     elevation: 1,
//   },
//   missingHead: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//   },
//   missingTile: {
//     width: 32,
//     height: 32,
//     alignItems: 'center',
//     justifyContent: 'center',
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: Colors.warningBorder,
//     backgroundColor: Colors.warningSoft,
//   },
//   missingTitle: {
//     flex: 1,
//     fontSize: 14,
//     lineHeight: 22,
//     fontWeight: 600,
//   },
//   missingRow: {
//     minHeight: 32,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },
//   missingLabel: {
//     fontSize: 14,
//     lineHeight: 22,
//   },
// });
//
