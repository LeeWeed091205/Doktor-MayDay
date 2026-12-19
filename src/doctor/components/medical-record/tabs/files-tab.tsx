import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { isRecordClosed, type MedicalRecordDetail } from '@/doctor/api/medical-records';
import { deleteRecordFile, listRecordFiles, PURPOSE_MAX, uploadRecordFile, type RecordFile } from '@/doctor/api/record-files';
import { AddPhotoCard } from '@/doctor/components/medical-record/add-photo-card';
import { EmptyPhotos } from '@/shared/components/flat-records/empty-photos';
import { FileViewer, type ViewerFile } from '@/doctor/components/medical-record/file-viewer';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { PhotoItem } from '@/doctor/components/medical-record/photo-item';
import type { Purpose } from '@/shared/components/flat-records/purpose-chips';
import { RP } from '@/shared/components/flat-records/record-palette';
import { ApiError } from '@/shared/api/client';
import { ThemedText } from '@/shared/components/themed-text';
import { showAlert } from '@/shared/components/ui/dialog';
import { Colors } from '@/shared/constants/theme';

type FilesTabProps = {
  record: MedicalRecordDetail;
};

type LoadState = { kind: 'loading' } | { kind: 'ready'; files: RecordFile[] } | { kind: 'error'; error: unknown };

/** The purpose a new photo starts with. */
const DEFAULT_PURPOSE: Purpose = 'Ảnh tổn thương';

/**
 * D8, the "Tệp" tab of D3 (task 3.9): the photos attached to the record, newest first; a picture opens full size in the app.
 * The doctor takes or picks a photo, with a purpose (a quick choice or free text) and a description, and can delete one.
 * Images only: the app has no document picker, and the backend takes at most 5 MB.
 */
export function FilesTab({ record }: FilesTabProps) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [purpose, setPurpose] = useState<Purpose | undefined>(DEFAULT_PURPOSE);
  const [otherPurpose, setOtherPurpose] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string }>();
  const [viewing, setViewing] = useState<ViewerFile>();
  const closed = isRecordClosed(record.status);

  const load = useCallback(() => {
    let active = true;
    listRecordFiles(record.id)
      .then((files) => active && setState({ kind: 'ready', files }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [record.id]);

  useEffect(() => load(), [load]);

  /** Shows a picture. The storage link of the list is short-lived, so the list is read again for a fresh one. */
  function open(file: RecordFile) {
    const toViewer = (candidate: RecordFile): ViewerFile => ({
      name: candidate.name,
      description: candidate.description || candidate.purpose || candidate.name,
      purpose: candidate.description ? candidate.purpose : '',
      url: candidate.url,
      createdAt: candidate.createdAt,
    });
    setViewing(toViewer(file));
    listRecordFiles(record.id)
      .then((fresh) => {
        const found = fresh.find((candidate) => candidate.id === file.id);
        if (found) setViewing((prev) => (prev?.name === file.name ? toViewer(found) : prev));
      })
      .catch(() => undefined);
  }

  async function pick(source: 'camera' | 'library') {
    if (busy) return;
    setMessage(undefined);
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setMessage({ tone: 'error', text: 'Chưa có quyền dùng camera. Cho phép camera trong Cài đặt của điện thoại.' });
          return;
        }
      }
      // Quality below 1 keeps a phone photo under the backend's 5 MB.
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
      const result =
        source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      const asset = result.assets[0];
      setBusy(true);
      // The purpose goes to the backend as the text of the quick choice, or what the doctor typed for "Khác".
      const purposeText = (purpose === 'Khác' ? otherPurpose.trim() : (purpose ?? '')).slice(0, PURPOSE_MAX);
      await uploadRecordFile(
        record.id,
        { uri: asset.uri, fileName: asset.fileName, fileSize: asset.fileSize, mimeType: asset.mimeType, webFile: asset.file },
        purposeText,
        description,
      );
      setPurpose(DEFAULT_PURPOSE);
      setOtherPurpose('');
      setDescription('');
      setMessage({ tone: 'success', text: 'Đã tải ảnh lên.' });
      load();
    } catch (error) {
      setMessage({ tone: 'error', text: error instanceof ApiError ? error.message : 'Không tải được ảnh lên. Thử lại.' });
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete(file: RecordFile) {
    showAlert('Xoá tệp?', `"${file.purpose || file.name}" sẽ bị xoá khỏi hồ sơ.`, [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: () => {
          setMessage(undefined);
          deleteRecordFile(file.id)
            .then(load)
            .catch((error: unknown) =>
              setMessage({ tone: 'error', text: error instanceof ApiError ? error.message : 'Không xoá được tệp. Thử lại.' }),
            );
        },
      },
    ]);
  }

  /** The "⋮" of a photo: look at it or delete it. */
  function openMenu(file: RecordFile) {
    showAlert('Tuỳ chọn ảnh', file.description || file.purpose || file.name, [
      ...(file.isImage && file.url ? [{ text: 'Xem ảnh', onPress: () => open(file) }] : []),
      { text: 'Xoá ảnh', style: 'destructive' as const, onPress: () => confirmDelete(file) },
      { text: 'Đóng', style: 'cancel' as const },
    ]);
  }

  return (
    <View style={styles.tab}>
      {closed ? (
        <ThemedText themeColor="inkSecondary" style={styles.note}>
          Hồ sơ đã đóng: chỉ xem tệp, không thêm hay xoá.
        </ThemedText>
      ) : (
        <AddPhotoCard
          purpose={purpose}
          onPurpose={setPurpose}
          otherPurpose={otherPurpose}
          onOtherPurpose={setOtherPurpose}
          description={description}
          onDescription={setDescription}
          busy={busy}
          onCamera={() => void pick('camera')}
          onLibrary={() => void pick('library')}
        />
      )}
      {message ? (
        <ThemedText themeColor={message.tone === 'error' ? 'error' : 'success'} accessibilityLiveRegion="polite" style={styles.note}>
          {message.text}
        </ThemedText>
      ) : null}

      {state.kind === 'loading' ? <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải tệp" /> : null}
      {state.kind === 'error' ? (
        <LoadError
          title="Không tải được tệp"
          error={state.error}
          onRetry={() => {
            setState({ kind: 'loading' });
            load();
          }}
        />
      ) : null}
      {state.kind === 'ready' && state.files.length === 0 ? <EmptyPhotos /> : null}
      {state.kind === 'ready' && state.files.length > 0 ? (
        <View style={styles.list}>
          <View style={styles.listHead}>
            <ThemedText accessibilityRole="header" style={styles.listTitle}>
              Ảnh đã thêm
            </ThemedText>
            <ThemedText style={styles.count}>{state.files.length} ảnh</ThemedText>
          </View>
          {state.files.map((file, index) => (
            <PhotoItem
              key={file.id}
              file={file}
              index={index}
              onOpen={() => open(file)}
              onMenu={closed ? undefined : () => openMenu(file)}
            />
          ))}
        </View>
      ) : null}
      <FileViewer file={viewing} onClose={() => setViewing(undefined)} />
    </View>
  );
}

const styles = StyleSheet.create({
  tab: {
    gap: 16,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  list: {
    gap: 10,
  },
  listHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  listTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
    color: RP.ink,
  },
  count: {
    fontSize: 13,
    lineHeight: 20,
    color: '#6A6785',
  },
});
