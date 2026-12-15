import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Pressable, StyleSheet, View } from 'react-native';

import { isRecordClosed, type MedicalRecordDetail } from '@/doctor/api/medical-records';
import { deleteRecordFile, listRecordFiles, PURPOSE_MAX, uploadRecordFile, type RecordFile } from '@/doctor/api/record-files';
import { formatMoment } from '@/doctor/components/medical-record/dates';
import { LoadError } from '@/doctor/components/medical-record/load-error';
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

function FileRow({ file, onDelete }: { file: RecordFile; onDelete?: () => void }) {
  const meta = [formatMoment(file.createdAt || null), sizeText(file.size)].filter(Boolean).join(' · ');
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Mở ${file.name}`}
        disabled={!file.url}
        onPress={() => void Linking.openURL(file.url)}
        style={styles.thumb}>
        {file.isImage && file.url ? (
          <Image source={{ uri: file.url }} style={styles.thumbImage} accessibilityIgnoresInvertColors />
        ) : (
          <AntIcon name="FileTextOutlined" size={24} color={Colors.primary} />
        )}
      </Pressable>
      <View style={styles.rowText}>
        <ThemedText numberOfLines={1} style={styles.rowTitle}>
          {file.purpose || file.name}
        </ThemedText>
        {file.description ? (
          <ThemedText themeColor="inkSecondary" numberOfLines={2} style={styles.rowMeta}>
            {file.description}
          </ThemedText>
        ) : null}
        {meta ? (
          <ThemedText themeColor="inkTertiary" style={styles.rowMeta}>
            {meta}
          </ThemedText>
        ) : null}
      </View>
      {onDelete ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Xoá ${file.name}`} hitSlop={12} onPress={onDelete}>
          <AntIcon name="DeleteOutlined" size={18} color={Colors.error} />
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * D8, the "Tệp" tab of D3 (task 3.9): the photos attached to the record, newest first, opened full size in the browser.
 * The doctor takes or picks a photo, with an optional purpose and description, and can delete one. Images only: the app
 * has no document picker, and the backend takes at most 5 MB.
 */
export function FilesTab({ record }: FilesTabProps) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [purpose, setPurpose] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string }>();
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
        <ThemedText themeColor="inkSecondary" style={styles.note}>
          Hồ sơ chưa có tệp nào.
        </ThemedText>
      ) : null}
      {state.kind === 'ready'
        ? state.files.map((file) => (
            <FileRow key={file.id} file={file} onDelete={closed ? undefined : () => confirmDelete(file)} />
          ))
        : null}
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
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: Colors.fillQuaternary,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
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
    fontWeight: 600,
  },
  rowMeta: {
    fontSize: 13,
    lineHeight: 20,
  },
});
