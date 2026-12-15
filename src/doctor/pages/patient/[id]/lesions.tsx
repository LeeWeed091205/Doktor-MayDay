// DISABLED 2026-12-14: BS-25 lesions is now a card on the 'Diễn biến tại nhà' tab of D3
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams } from 'expo-router';
// import { useCallback, useEffect, useState } from 'react';
// import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
//
// import { getPatient, type Patient } from '@/doctor/api/patients';
// import { resetNotice } from '@/shared/auth/reset-error';
// import { AuthBackground } from '@/shared/components/auth/auth-background';
// import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
// import { AntIcon } from '@/shared/components/icons/ant-icon';
// import { BottomActionBar } from '@/doctor/components/patients/bottom-action-bar';
// import { LesionGrid } from '@/doctor/components/patients/lesion-grid';
// import { PatientHeader } from '@/doctor/components/patients/patient-header';
// import { ThemedText } from '@/shared/components/themed-text';
// import { Button } from '@/shared/components/ui/button';
// import { formatDate } from '@/doctor/components/worklist/format';
// import { Colors } from '@/shared/constants/theme';
//
// type LoadState = { kind: 'loading' } | { kind: 'ready'; patient: Patient } | { kind: 'error'; error: unknown };
//
// /** BS-25: lesion episode and progress photos of a patient, read only. */
// export default function PatientLesionsScreen() {
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const [state, setState] = useState<LoadState>({ kind: 'loading' });
//   const [siteIndex, setSiteIndex] = useState(0);
//
//   const load = useCallback(() => {
//     let active = true;
//     getPatient(id)
//       .then((patient) => active && setState({ kind: 'ready', patient }))
//       .catch((error: unknown) => active && setState({ kind: 'error', error }));
//     return () => {
//       active = false;
//     };
//   }, [id]);
//
//   useEffect(() => load(), [load]);
//
//   function handleRetry() {
//     setState({ kind: 'loading' });
//     load();
//   }
//
//   const subtitle = state.kind === 'ready' ? `${state.patient.name} · ${state.patient.code}` : undefined;
//   const sites = state.kind === 'ready' ? (state.patient.lesionSites ?? []) : [];
//   const site = sites[Math.min(siteIndex, Math.max(sites.length - 1, 0))];
//   const episode = state.kind === 'ready' ? state.patient.lesionEpisode : undefined;
//
//   return (
//     <AuthBackground>
//       <PatientHeader title="Tổn thương" subtitle={subtitle} />
//
//       {state.kind === 'loading' ? (
//         <View style={styles.centered}>
//           <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải tổn thương" />
//         </View>
//       ) : null}
//
//       {state.kind === 'error' ? (
//         <View style={styles.errorBox}>
//           {/* Copy drafted by the agent: the design has no load-error state for BS-25. Needs designer sign-off. */}
//           <AuthNoticeCard tone="error" icon="CloseCircleFilled" {...resetNotice(state.error, 'Không tải được tổn thương')} />
//           <Button label="Thử lại" shape="pill" onPress={handleRetry} />
//         </View>
//       ) : null}
//
//       {state.kind === 'ready' ? (
//         <>
//           <ScrollView contentContainerStyle={styles.content}>
//             {episode && site ? (
//               <>
//                 <View style={styles.episode}>
//                   <ThemedText themeColor="onPrimary" style={styles.episodeKicker}>
//                     Đợt hiện tại
//                   </ThemedText>
//                   <ThemedText themeColor="onPrimary" style={styles.episodeTitle}>
//                     Đợt {formatDate(episode.startedAt)} – nay
//                   </ThemedText>
//                   <ThemedText themeColor="onPrimary" style={styles.episodeMeta}>
//                     {episode.photoCount} ảnh mốc
//                     {episode.peakScore !== undefined ? ` · Điểm cao nhất ${episode.peakScore}/10` : ''}
//                   </ThemedText>
//                 </View>
//
//                 <View style={styles.section}>
//                   <ThemedText accessibilityRole="header" style={styles.sectionTitle}>
//                     Vị trí
//                   </ThemedText>
//                   <View style={styles.sites}>
//                     {sites.map((candidate, index) => {
//                       const selected = candidate === site;
//                       return (
//                         <Pressable
//                           key={candidate.name}
//                           accessibilityRole="radio"
//                           accessibilityState={{ selected }}
//                           onPress={() => setSiteIndex(index)}
//                           style={[styles.site, selected ? styles.siteSelected : styles.siteIdle]}>
//                           <ThemedText
//                             themeColor={selected ? 'onPrimary' : 'primary'}
//                             style={styles.siteLabel}>
//                             {candidate.name}
//                           </ThemedText>
//                         </Pressable>
//                       );
//                     })}
//                   </View>
//                 </View>
//
//                 <View style={styles.section}>
//                   <ThemedText accessibilityRole="header" style={styles.sectionTitle}>
//                     Mốc tiến triển · {site.name}
//                   </ThemedText>
//                   <LesionGrid milestones={site.milestones} />
//                 </View>
//               </>
//             ) : (
//               // Copy drafted by the agent: the design always shows an episode. Needs designer sign-off.
//               <ThemedText themeColor="inkSecondary" style={styles.empty}>
//                 Chưa có đợt tổn thương nào.
//               </ThemedText>
//             )}
//
//             <View style={styles.note}>
//               <AntIcon name="InfoCircleOutlined" size={16} color={Colors.inkTertiary} />
//               <ThemedText themeColor="inkSecondary" style={styles.noteText}>
//                 Đợt tổn thương do bệnh nhân tạo trên app. Bác sĩ xem và gắn ảnh vào bệnh án, chưa tạo hoặc xoá đợt.
//               </ThemedText>
//             </View>
//           </ScrollView>
//           {/* The button has no destination until phase doctor-medical-record (user choice 2026-12-08). */}
//           <BottomActionBar label="Gắn ảnh vào bệnh án đang mở" variant="secondary" />
//         </>
//       ) : null}
//     </AuthBackground>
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
//     paddingTop: 4,
//     paddingHorizontal: 24,
//   },
//   content: {
//     gap: 16,
//     paddingTop: 4,
//     paddingHorizontal: 24,
//     paddingBottom: 24,
//   },
//   episode: {
//     gap: 6,
//     padding: 16,
//     borderRadius: 16,
//     backgroundColor: Colors.primary,
//   },
//   episodeKicker: {
//     fontSize: 13,
//     lineHeight: 20,
//     opacity: 0.9,
//   },
//   episodeTitle: {
//     fontSize: 18,
//     lineHeight: 26,
//     fontWeight: 600,
//   },
//   episodeMeta: {
//     fontSize: 14,
//     lineHeight: 20,
//     opacity: 0.95,
//   },
//   section: {
//     gap: 8,
//   },
//   sectionTitle: {
//     fontSize: 16,
//     lineHeight: 24,
//     fontWeight: 600,
//   },
//   sites: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 8,
//   },
//   site: {
//     height: 44,
//     justifyContent: 'center',
//     paddingHorizontal: 16,
//     borderRadius: 22,
//   },
//   siteSelected: {
//     backgroundColor: Colors.primary,
//   },
//   siteIdle: {
//     borderWidth: 2,
//     borderColor: Colors.primary,
//   },
//   siteLabel: {
//     fontSize: 16,
//     lineHeight: 24,
//     fontWeight: 600,
//   },
//   note: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 8,
//     paddingVertical: 12,
//     paddingHorizontal: 14,
//     borderRadius: 12,
//     backgroundColor: Colors.fillQuaternary,
//   },
//   noteText: {
//     flex: 1,
//     fontSize: 13,
//     lineHeight: 20,
//   },
//   empty: {
//     fontSize: 14,
//     lineHeight: 21,
//   },
// });
//
