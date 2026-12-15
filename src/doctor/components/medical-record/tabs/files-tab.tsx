import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, View } from 'react-native';

import { isRecordClosed, recordCode, type MedicalRecordDetail } from '@/doctor/api/medical-records';
import { deleteRecordFile, listRecordFiles, PURPOSE_MAX, uploadRecordFile, type RecordFile } from '@/doctor/api/record-files';
import { formatMoment } from '@/doctor/components/medical-record/dates';
import { FileViewer, type ViewerFile } from '@/doctor/components/medical-record/file-viewer';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { TabEmpty } from '@/doctor/components/medical-record/tab-empty';
import { ApiError } from '@/shared/api/client';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { TextField } from '@/shared/components/ui/text-field';
import { Colors } from '@/shared/constants/theme';

type FilesTabProps = {
  record: MedicalRecordDetail;
};

type LoadState = { kind: 'loading' } | { kind: 'ready'; files: RecordFile[] } | { kind: 'error'; error: unknown };

function sizeText(bytes: number | null): string {
  if (bytes == null) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

function FileRow({ file, onOpen, onDelete }: { file: RecordFile; onOpen: () => void; onDelete?: () => void }) {
  const meta = [formatMoment(file.createdAt || null), sizeText(file.size)].filter(Boolean).join(' · ');
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole={file.isImage ? 'button' : undefined}
        accessibilityLabel={`Xem ${file.name}`}
        disabled={!file.isImage || !file.url}
        onPress={onOpen}
        style={styles.thumb}>
        {file.isImage && file.url ? (
          <Image source={{ uri: file.url }} style={styles.thumbImage} accessibilityIgnoresInvertColors />
        ) : (
          <AntIcon name="FileTextOutlined" size={24} color={Colors.primary} />
        )}
      </Pressable>
      <Pressable
        accessibilityRole={file.isImage ? 'button' : undefined}
        disabled={!file.isImage || !file.url}
        onPress={onOpen}
        style={styles.rowText}>
        <ThemedText numberOfLines={1} style={styles.rowTitle}>
          {file.description || file.purpose || file.name}
        </ThemedText>
        {file.purpose && file.description ? (
          <View style={styles.pill}>
            <ThemedText themeColor="primary" style={styles.pillText}>
              {file.purpose}
            </ThemedText>
          </View>
        ) : null}
        {meta ? (
          <ThemedText themeColor="inkTertiary" style={styles.rowMeta}>
            {meta}
          </ThemedText>
        ) : null}
      </Pressable>
      {onDelete ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Xoá ${file.name}`} hitSlop={12} onPress={onDelete} style={styles.delete}>
          <AntIcon name="DeleteOutlined" size={18} color={Colors.error} />
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * D8, the "Tệp" tab of D3 (task 3.9): the photos attached to the record, newest first; a picture opens full size in the app.
 * The doctor takes or picks a photo, with an optional purpose and description, and can delete one. Images only: the app
 * has no document picker, and the backend takes at most 5 MB.
 */
export function FilesTab({ record }: FilesTabProps) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [purpose, setPurpose] = useState('');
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
      await uploadRecordFile(
        record.id,
        { uri: asset.uri, fileName: asset.fileName, fileSize: asset.fileSize, mimeType: asset.mimeType, webFile: asset.file },
        purpose,
        description,
      );
      setPurpose('');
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
    Alert.alert('Xoá tệp?', `"${file.purpose || file.name}" sẽ bị xoá khỏi hồ sơ.`, [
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

  return (
    <View style={styles.tab}>
      {closed ? (
        <ThemedText themeColor="inkSecondary" style={styles.note}>
          Hồ sơ đã đóng: chỉ xem tệp, không thêm hay xoá.
        </ThemedText>
      ) : (
        <View style={styles.upload}>
          <View style={styles.uploadHead}>
            <View style={styles.uploadTile}>
              <AntIcon name="PictureOutlined" size={16} color={Colors.tagNewText} />
            </View>
            <ThemedText accessibilityRole="header" style={styles.uploadTitle}>
              Thêm ảnh vào hồ sơ
            </ThemedText>
          </View>
          <TextField
            label="Mục đích (không bắt buộc)"
            placeholder="Ví dụ: Ảnh tổn thương, Kết quả xét nghiệm"
            value={purpose}
            onChangeText={setPurpose}
            maxLength={PURPOSE_MAX}
            editable={!busy}
          />
          <TextField label="Mô tả (không bắt buộc)" value={description} onChangeText={setDescription} multiline editable={!busy} />
          <View style={styles.actions}>
            <View style={styles.action}>
              <Button label="Chụp ảnh" shape="pill" loading={busy} disabled={busy} onPress={() => void pick('camera')} />
            </View>
            <View style={styles.action}>
              <Button label="Chọn ảnh" shape="pill" variant="secondary" disabled={busy} onPress={() => void pick('library')} />
            </View>
          </View>
          <ThemedText themeColor="inkTertiary" style={styles.hint}>
            Ảnh tối đa 5 MB.
          </ThemedText>
        </View>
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
      {state.kind === 'ready' && state.files.length === 0 ? (
        <TabEmpty
          icon="PictureOutlined"
          title="Chưa có tệp"
          text={`Hồ sơ ${recordCode(record.id)} chưa có ảnh hay tài liệu nào.`}
        />
      ) : null}
      {state.kind === 'ready'
        ? state.files.map((file) => (
            <FileRow key={file.id} file={file} onOpen={() => open(file)} onDelete={closed ? undefined : () => confirmDelete(file)} />
          ))
        : null}
      <FileViewer file={viewing} onClose={() => setViewing(undefined)} />
    </View>
  );
}

const styles = StyleSheet.create({
  tab: {
    gap: 12,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  hint: {
    fontSize: 13,
    lineHeight: 20,
  },
  upload: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  uploadHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  uploadTile: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: Colors.tagNewBg,
  },
  uploadTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  action: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  thumbImage: {
    width: 56,
    height: 56,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 700,
  },
  rowMeta: {
    fontSize: 13,
    lineHeight: 20,
  },
  pill: {
    alignSelf: 'flex-start',
    paddingVertical: 1,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: Colors.primarySoft,
  },
  pillText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
  delete: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: Colors.errorSoft,
  },
});
