// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { useCallback, useEffect, useState } from 'react';
// import { StyleSheet, View } from 'react-native';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';
//
// import { getPhoto, listPhotos, type Photo } from '@/doctor/api/attachments';
// import { ApiError } from '@/shared/api/client';
// import { AiCard } from '@/doctor/components/attachments/ai-card';
// import { AttachmentError, AttachmentLoading } from '@/doctor/components/attachments/attachment-states';
// import { PhotoSurface } from '@/doctor/components/attachments/photo-tile';
// import { RecordHeader } from '@/doctor/components/records/record-header';
// import { RecordScreen } from '@/doctor/components/records/record-screen';
// import { ThemedText } from '@/shared/components/themed-text';
// import { Button } from '@/shared/components/ui/button';
//
// type LoadState =
//   | { kind: 'loading' }
//   | { kind: 'ready'; photo: Photo; position: number; total: number }
//   | { kind: 'error'; error: unknown };
//
// /** BS-40 "Chi tiết ảnh": the photo, where it is linked and the AI suggestion. The three buttons are display only. */
// export default function PhotoDetailScreen() {
//   const router = useRouter();
//   const insets = useSafeAreaInsets();
//   const { id, photoId } = useLocalSearchParams<{ id: string; photoId: string }>();
//   const [state, setState] = useState<LoadState>({ kind: 'loading' });
//
//   const load = useCallback(() => {
//     let active = true;
//     Promise.all([getPhoto(id, photoId), listPhotos(id)])
//       .then(([photo, list]) => {
//         if (active) {
//           setState({ kind: 'ready', photo, position: list.findIndex((item) => item.id === photo.id) + 1, total: list.length });
//         }
//       })
//       .catch((error: unknown) => active && setState({ kind: 'error', error }));
//     return () => {
//       active = false;
//     };
//   }, [id, photoId]);
//
//   useEffect(() => load(), [load]);
//
//   function handleRetry() {
//     setState({ kind: 'loading' });
//     load();
//   }
//
//   if (state.kind !== 'ready') {
//     const notFound = state.kind === 'error' && state.error instanceof ApiError && state.error.status === 404;
//     return (
//       <RecordScreen header={<RecordHeader title="Chi tiết ảnh" subtitle={id} />}>
//         {state.kind === 'loading' ? (
//           <AttachmentLoading />
//         ) : (
//           <>
//             <AttachmentError
//               title={notFound ? 'Không tìm thấy ảnh' : 'Không tải được ảnh'}
//               status={state.error instanceof ApiError ? state.error.status : undefined}
//               traceId={state.error instanceof Error && 'traceId' in state.error ? String(state.error.traceId) : undefined}
//               onRetry={handleRetry}
//             />
//             <Button label="Quay lại" variant="secondary" shape="pill" onPress={() => router.back()} />
//           </>
//         )}
//       </RecordScreen>
//     );
//   }
//
//   const { photo, position, total } = state;
//   const origin = photo.source === 'patient' ? 'BN gửi' : 'BS chụp';
//
//   return (
//     <RecordScreen
//       header={<RecordHeader title={photo.caption} subtitle={`Ảnh ${position}/${total} · ${origin} ${photo.sentAt}`} />}
//       // The picture sits between the header and the scrolling part, with 16 px sides (the slot is the one of the chips).
//       chips={
//         <View style={styles.picture}>
//           <PhotoSurface uri={photo.uri} style={styles.surface} />
//         </View>
//       }
//       footer={
//         // No fill and no border, like the other button bars: the page gradient shows through.
//         <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
//           <Button label="Tháo khỏi trường này" variant="secondary" shape="pill" />
//         </View>
//       }>
//       <View style={styles.facts}>
//         <View style={styles.fact}>
//           <ThemedText themeColor="inkTertiary" style={styles.factText}>
//             Gắn với trường
//           </ThemedText>
//           <ThemedText style={[styles.factText, styles.factValue]}>{photo.linkedField}</ThemedText>
//         </View>
//         <View style={styles.fact}>
//           <ThemedText themeColor="inkTertiary" style={styles.factText}>
//             Đợt tổn thương
//           </ThemedText>
//           <ThemedText style={[styles.factText, styles.factValue]}>{photo.lesionEpisode}</ThemedText>
//         </View>
//       </View>
//       <AiCard />
//     </RecordScreen>
//   );
// }
//
// const styles = StyleSheet.create({
//   picture: {
//     paddingHorizontal: 16,
//   },
//   surface: {
//     width: '100%',
//     aspectRatio: 4 / 3,
//   },
//   facts: {
//     gap: 6,
//   },
//   fact: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     gap: 12,
//   },
//   factText: {
//     fontSize: 14,
//     lineHeight: 22,
//   },
//   factValue: {
//     flexShrink: 1,
//     fontWeight: 500,
//     textAlign: 'right',
//   },
//   bar: {
//     paddingTop: 12,
//     paddingHorizontal: 24,
//   },
// });
//
