import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { DESCRIPTION_MAX } from '@/doctor/components/medical-record/add-photo-card';
import { FileViewer, type ViewerFile } from '@/doctor/components/medical-record/file-viewer';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { PhotoItem } from '@/doctor/components/medical-record/photo-item';
import { deleteMyFile, listMyFiles, uploadMyFile, type MyRecordFile } from '@/patient/api/my-records';
import { useLoad } from '@/patient/logic/use-load';
import { ApiError } from '@/shared/api/client';
import { HardButton } from '@/shared/components/flat-records/hard-button';
import { RP } from '@/shared/components/flat-records/record-palette';
import { ThemedText } from '@/shared/components/themed-text';
import { showAlert } from '@/shared/components/ui/dialog';
import { TextField } from '@/shared/components/ui/text-field';
import { Colors } from '@/shared/constants/theme';

function toViewer(file: MyRecordFile): ViewerFile {
  return {
    name: file.name,
    description: file.description || file.purpose || file.name,
    purpose: file.description ? file.purpose : '',
    url: file.url,
    createdAt: file.createdAt,
  };
}

/**
 * "Ảnh và tệp" of P12 (task 6.8): the files of the record, newest first, read again each time the screen opens because their
 * links live about 15 minutes. The patient adds a photo (camera or library, at most 5 MB) with an optional note, and can
 * delete the photos they sent; the doctor's files are read only. The thumbnails and the full view are the doctor's.
 */
export function RecordFiles({ recordId, closed }: { recordId: string; closed: boolean }) {
  const load = useCallback(() => listMyFiles(recordId), [recordId]);
  const { state, reload } = useLoad(load);
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string }>();
  const [viewing, setViewing] = useState<ViewerFile>();

  /** Shows a picture, with a fresh link from the list. */
  function open(file: MyRecordFile) {
    setViewing(toViewer(file));
    listMyFiles(recordId)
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
      await uploadMyFile(
        recordId,
        { uri: asset.uri, fileName: asset.fileName, fileSize: asset.fileSize, mimeType: asset.mimeType, webFile: asset.file },
        description,
      );
      setDescription('');
      setMessage({ tone: 'success', text: 'Đã gửi ảnh cho bác sĩ.' });
      reload();
    } catch (error) {
      setMessage({ tone: 'error', text: error instanceof ApiError ? error.message : 'Không gửi được ảnh. Thử lại.' });
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete(file: MyRecordFile) {
    showAlert('Xoá ảnh?', 'Ảnh sẽ bị xoá khỏi hồ sơ, bác sĩ cũng không xem được nữa.', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: () => {
          setMessage(undefined);
          deleteMyFile(file)
            .then(reload)
            .catch((error: unknown) =>
              setMessage({ tone: 'error', text: error instanceof ApiError ? error.message : 'Không xoá được ảnh. Thử lại.' }),
            );
        },
      },
    ]);
  }

  /** The "⋮" of one of the patient's own photos: look at it or delete it. */
  function openMenu(file: MyRecordFile) {
    showAlert('Tuỳ chọn ảnh', file.description || file.name, [
      ...(file.isImage && file.url ? [{ text: 'Xem ảnh', onPress: () => open(file) }] : []),
      { text: 'Xoá ảnh', style: 'destructive' as const, onPress: () => confirmDelete(file) },
      { text: 'Đóng', style: 'cancel' as const },
    ]);
  }

  return (
    <View style={styles.section}>
      {closed ? (
        <ThemedText themeColor="inkSecondary" style={styles.note}>
          Hồ sơ đã đóng: chỉ xem ảnh, không gửi thêm.
        </ThemedText>
      ) : (
        <View style={styles.add}>
          <TextField
            label="Ghi chú cho bác sĩ (không bắt buộc)"
            placeholder="Ví dụ: nổi mẩn ở cẳng tay sáng nay"
            value={description}
            onChangeText={(text) => setDescription(text.slice(0, DESCRIPTION_MAX))}
            maxLength={DESCRIPTION_MAX}
            editable={!busy}
          />
          <View style={styles.actions}>
            <HardButton label="Chụp ảnh" icon="camera" variant="solid" loading={busy} disabled={busy} onPress={() => void pick('camera')} />
            <HardButton label="Chọn ảnh" icon="image" variant="outline" phase={1} disabled={busy} onPress={() => void pick('library')} />
          </View>
          <ThemedText themeColor="inkTertiary" style={styles.hint}>
            Ảnh tối đa 5 MB. Bạn chỉ xoá được ảnh do chính mình gửi.
          </ThemedText>
        </View>
      )}
      {message ? (
        <ThemedText themeColor={message.tone === 'error' ? 'error' : 'success'} accessibilityLiveRegion="polite" style={styles.note}>
          {message.text}
        </ThemedText>
      ) : null}

      {state.kind === 'loading' ? <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải ảnh" /> : null}
      {state.kind === 'error' ? <LoadError title="Không tải được ảnh và tệp" error={state.error} onRetry={reload} /> : null}
      {state.kind === 'ready' && state.data.length === 0 ? (
        <ThemedText themeColor="inkTertiary" style={styles.note}>
          Hồ sơ chưa có ảnh nào.
        </ThemedText>
      ) : null}
      {state.kind === 'ready' && state.data.length > 0 ? (
        <View style={styles.list}>
          <ThemedText style={styles.count}>{state.data.length} ảnh</ThemedText>
          {state.data.map((file, index) => (
            <PhotoItem
              key={file.id}
              file={file}
              index={index}
              onOpen={() => open(file)}
              onMenu={file.own && !closed ? () => openMenu(file) : undefined}
            />
          ))}
        </View>
      ) : null}
      <FileViewer file={viewing} onClose={() => setViewing(undefined)} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 14,
  },
  add: {
    gap: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  hint: {
    fontSize: 13,
    lineHeight: 18,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  list: {
    gap: 10,
  },
  count: {
    fontSize: 13,
    lineHeight: 20,
    color: RP.patientCode,
  },
});
