// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import * as ImagePicker from 'expo-image-picker';
// import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
// import { useCallback, useState } from 'react';
// import { StyleSheet, View } from 'react-native';
//
// import { listPhotos, retryPhoto, uploadPhoto, type Photo } from '@/doctor/api/attachments';
// import { ApiError } from '@/shared/api/client';
// import { getRecord, type MedicalRecord } from '@/doctor/api/records';
// import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
// import { AttachmentError, AttachmentLoading } from '@/doctor/components/attachments/attachment-states';
// import { PhotoPickerBar } from '@/doctor/components/attachments/photo-picker-bar';
// import { PhotoTile } from '@/doctor/components/attachments/photo-tile';
// import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
// import { RecordActionBar } from '@/doctor/components/records/record-action-bar';
// import { RecordHeader } from '@/doctor/components/records/record-header';
// import { RecordPatientBar } from '@/doctor/components/records/record-patient-bar';
// import { RecordScreen } from '@/doctor/components/records/record-screen';
// import { SaveChip } from '@/doctor/components/records/save-chip';
// import { SectionChips } from '@/doctor/components/records/section-chips';
//
// type LoadState =
//   | { kind: 'loading' }
//   | { kind: 'ready'; record: MedicalRecord; now: Date }
//   | { kind: 'error'; error: unknown };
//
// const COLUMNS = 2;
//
// function uploadNotice(error: unknown): ResetNotice {
//   // Copy drafted by the agent: the design has no message for a refused photo.
//   if (error instanceof ApiError && error.status === 413) {
//     return { title: 'Ảnh quá lớn', message: 'Mỗi ảnh tối đa 10 MB. Chọn ảnh nhỏ hơn rồi thử lại.' };
//   }
//   if (error instanceof ApiError && error.status === 415) {
//     return { title: 'Định dạng chưa hỗ trợ', message: 'Chỉ nhận ảnh JPG, PNG hoặc HEIC.' };
//   }
//   return resetNotice(error, 'Không tải được ảnh');
// }
//
// /** BS-39 "D. Ảnh": photos of the record, with "Chụp ảnh" and "Thư viện" to add more. A photo that is done opens BS-40. */
// export default function PhotosScreen() {
//   const router = useRouter();
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const [state, setState] = useState<LoadState>({ kind: 'loading' });
//   const [photos, setPhotos] = useState<Photo[]>([]);
//   // The photo being sent now: it has no server copy yet, so it is drawn from here until the upload ends.
//   const [sending, setSending] = useState<Photo | undefined>();
//   const [busy, setBusy] = useState(false);
//   const [notice, setNotice] = useState<ResetNotice | undefined>();
//   const [draftSavedAt, setDraftSavedAt] = useState<string | undefined>();
//
//   const load = useCallback(() => {
//     let active = true;
//     Promise.all([getRecord(id), listPhotos(id)])
//       .then(([record, list]) => {
//         if (active) {
//           setPhotos(list);
//           setState({ kind: 'ready', record, now: new Date() });
//         }
//       })
//       .catch((error: unknown) => active && setState({ kind: 'error', error }));
//     return () => {
//       active = false;
//     };
//   }, [id]);
//
//   // Loads on every focus, so a photo opened on BS-40 or a retry shows its latest state when the doctor comes back.
//   useFocusEffect(load);
//
//   function handleRetryLoad() {
//     setState({ kind: 'loading' });
//     load();
//   }
//
//   async function reloadPhotos() {
//     try {
//       setPhotos(await listPhotos(id));
//     } catch (error) {
//       setNotice(resetNotice(error, 'Không tải được danh sách ảnh'));
//     }
//   }
//
//   async function pick(source: 'camera' | 'library') {
//     setNotice(undefined);
//     setBusy(true);
//     try {
//       if (source === 'camera') {
//         const permission = await ImagePicker.requestCameraPermissionsAsync();
//         if (!permission.granted) {
//           // Copy drafted by the agent.
//           setNotice({
//             title: 'Chưa có quyền dùng camera',
//             message: 'Cho phép camera trong Cài đặt của điện thoại để chụp ảnh.',
//           });
//           return;
//         }
//       }
//       // The library needs no permission here: the picker opens the system gallery (the package asks for one on iOS 10 only).
//       const result =
//         source === 'camera'
//           ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
//           : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
//       if (result.canceled) {
//         return;
//       }
//       const asset = result.assets[0];
//       const now = new Date();
//       setSending({
//         id: 'sending',
//         caption: 'Ảnh mới',
//         source: 'doctor',
//         sentAt: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
//         status: 'uploading',
//         progress: 0,
//         uri: asset.uri,
//         linkedField: '',
//         lesionEpisode: '',
//       });
//       try {
//         await uploadPhoto(
//           id,
//           { uri: asset.uri, fileName: asset.fileName, fileSize: asset.fileSize, mimeType: asset.mimeType },
//           (percent) => setSending((photo) => (photo ? { ...photo, progress: percent } : photo)),
//         );
//       } finally {
//         setSending(undefined);
//         await reloadPhotos();
//       }
//     } catch (error) {
//       setNotice(uploadNotice(error));
//     } finally {
//       setBusy(false);
//     }
//   }
//
//   async function handleRetryPhoto(photoId: string) {
//     setNotice(undefined);
//     try {
//       await retryPhoto(id, photoId);
//     } catch (error) {
//       setNotice(uploadNotice(error));
//     } finally {
//       await reloadPhotos();
//     }
//   }
//
//   if (state.kind !== 'ready') {
//     return (
//       <RecordScreen header={<RecordHeader title="Bệnh án mày đay mạn" subtitle={id} />}>
//         {state.kind === 'loading' ? (
//           <AttachmentLoading />
//         ) : (
//           <AttachmentError
//             title="Không tải được ảnh của bệnh án"
//             status={state.error instanceof ApiError ? state.error.status : undefined}
//             traceId={state.error instanceof Error && 'traceId' in state.error ? String(state.error.traceId) : undefined}
//             onRetry={handleRetryLoad}
//           />
//         )}
//       </RecordScreen>
//     );
//   }
//
//   const { record, now } = state;
//   const cells = sending ? [...photos, sending] : photos;
//   const rows: Photo[][] = [];
//   for (let index = 0; index < cells.length; index += COLUMNS) {
//     rows.push(cells.slice(index, index + COLUMNS));
//   }
//
//   return (
//     <RecordScreen
//       header={
//         <RecordHeader
//           title="Bệnh án mày đay mạn"
//           subtitle={`${record.recordId} · ${record.templateName}`}
//           right={<SaveChip status="saved" savedAt={draftSavedAt ?? record.savedAt} />}
//         />
//       }
//       patientBar={<RecordPatientBar patient={record.patient} now={now} badge={record.status} />}
//       chips={<SectionChips active="D" />}
//       footer={
//         <RecordActionBar
//           nextLabel="Tiếp tục"
//           // Photos are stored when they are uploaded, so there is nothing to send: the chip only shows the time of the press.
//           onDraft={() => setDraftSavedAt(new Date().toISOString())}
//           onNext={() => router.push({ pathname: '/record/[id]/follow-up', params: { id } })}
//         />
//       }>
//       <PhotoPickerBar busy={busy} onCamera={() => void pick('camera')} onLibrary={() => void pick('library')} />
//       {notice ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} /> : null}
//       <View style={styles.grid}>
//         {rows.map((row, rowIndex) => (
//           <View key={rowIndex} style={styles.row}>
//             {row.map((photo) => (
//               <PhotoTile
//                 key={photo.id}
//                 photo={photo}
//                 onOpen={() => router.push({ pathname: '/record/[id]/photos/[photoId]', params: { id, photoId: photo.id } })}
//                 onRetry={() => void handleRetryPhoto(photo.id)}
//               />
//             ))}
//             {row.length < COLUMNS ? <View style={styles.spacer} /> : null}
//           </View>
//         ))}
//       </View>
//     </RecordScreen>
//   );
// }
//
// const styles = StyleSheet.create({
//   grid: {
//     gap: 12,
//   },
//   row: {
//     flexDirection: 'row',
//     gap: 12,
//   },
//   spacer: {
//     flex: 1,
//   },
// });
//
