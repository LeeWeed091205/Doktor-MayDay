import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FILE_PURPOSES, uploadFile } from '@/doctor/api/exams';
import { ChoiceGroup } from '@/doctor/components/records/choice-group';
import { ApiError } from '@/shared/api/client';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { TextField } from '@/shared/components/ui/text-field';
import { Colors } from '@/shared/constants/theme';

const PICK_OPTIONS = { mediaTypes: ['images'], quality: 0.7 } as const satisfies ImagePicker.ImagePickerOptions;
const PURPOSE_OPTIONS = FILE_PURPOSES.map((purpose) => ({ value: purpose.value, label: purpose.label }));

type AddFileSheetProps = {
  visible: boolean;
  recordId: string;
  onClose: () => void;
  /** The file was saved; the list reloads. */
  onUploaded: () => void;
};

function reasonOf(error: unknown): string {
  if (error instanceof ApiError && error.status === undefined) return 'Không có kết nối. Kiểm tra mạng rồi thử lại.';
  if (error instanceof ApiError) return error.message;
  return 'Chưa tải được ảnh lên. Thử lại sau ít phút.';
}

/** "Thêm ảnh" of D8: take or pick a picture, say what it is, and attach it to the record. */
export function AddFileSheet({ visible, recordId, onClose, onUploaded }: AddFileSheetProps) {
  const insets = useSafeAreaInsets();
  const [uri, setUri] = useState<string>();
  const [info, setInfo] = useState<{ mimeType?: string; fileName?: string }>({});
  const [purpose, setPurpose] = useState<string>(FILE_PURPOSES[0].value);
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  function reset() {
    setUri(undefined);
    setInfo({});
    setPurpose(FILE_PURPOSES[0].value);
    setDescription('');
    setError(undefined);
  }

  function close() {
    if (busy) return;
    reset();
    onClose();
  }

  function takePicked(result: ImagePicker.ImagePickerResult) {
    if (result.canceled || result.assets.length === 0) return;
    const asset = result.assets[0];
    setUri(asset.uri);
    setInfo({ mimeType: asset.mimeType ?? undefined, fileName: asset.fileName ?? undefined });
    setError(undefined);
  }

  async function fromCamera() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError('Ứng dụng chưa được cấp quyền dùng máy ảnh. Bật quyền trong Cài đặt hoặc chọn ảnh từ thư viện.');
      return;
    }
    takePicked(await ImagePicker.launchCameraAsync(PICK_OPTIONS));
  }

  async function fromLibrary() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Ứng dụng chưa được cấp quyền đọc thư viện ảnh. Bật quyền trong Cài đặt.');
      return;
    }
    takePicked(await ImagePicker.launchImageLibraryAsync(PICK_OPTIONS));
  }

  async function upload() {
    if (busy) return;
    if (!uri) {
      setError('Hãy chụp hoặc chọn một ảnh.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await uploadFile({ recordId, uri, ...info, purpose, description });
      reset();
      onUploaded();
      onClose();
    } catch (failure) {
      setError(reasonOf(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal transparent animationType="slide" statusBarTranslucent navigationBarTranslucent visible={visible} onRequestClose={close}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
        <Pressable accessibilityLabel="Đóng" accessibilityRole="button" onPress={close} style={styles.backdrop} />
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
          <View style={styles.handle} />
          <ThemedText accessibilityRole="header" style={styles.title}>
            Thêm ảnh vào hồ sơ
          </ThemedText>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {uri ? (
              <Image source={{ uri }} contentFit="cover" accessibilityLabel="Ảnh đã chọn" style={styles.preview} />
            ) : (
              <View style={styles.pickRow}>
                <View style={styles.pick}>
                  <Button label="Chụp ảnh" variant="secondary" shape="pill" onPress={() => void fromCamera()} />
                </View>
                <View style={styles.pick}>
                  <Button label="Chọn từ thư viện" variant="secondary" shape="pill" onPress={() => void fromLibrary()} />
                </View>
              </View>
            )}
            {uri ? (
              <Button label="Chọn ảnh khác" variant="secondary" shape="pill" disabled={busy} onPress={() => setUri(undefined)} />
            ) : null}

            <ChoiceGroup accessibilityLabel="Loại tệp" options={PURPOSE_OPTIONS} value={purpose} onChange={setPurpose} />
            <TextField label="Ghi chú" value={description} onChangeText={setDescription} placeholder="Ví dụ: cẳng tay trái, sau 1 tuần dùng thuốc" />

            {error ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title="Không tải được ảnh" message={error} /> : null}

            <View style={styles.actions}>
              <View style={styles.action}>
                <Button label="Huỷ" variant="secondary" size="cta" shape="pill" disabled={busy} onPress={close} />
              </View>
              <View style={styles.action}>
                <Button label="Tải lên" size="cta" shape="pill" loading={busy} onPress={() => void upload()} />
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.mask,
  },
  sheet: {
    maxHeight: '88%',
    gap: 12,
    paddingTop: 12,
    paddingHorizontal: 20,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Colors.background,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.fill,
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 700,
    textAlign: 'center',
  },
  content: {
    gap: 14,
    paddingBottom: 4,
  },
  pickRow: {
    flexDirection: 'row',
    gap: 10,
  },
  pick: {
    flex: 1,
  },
  preview: {
    height: 200,
    borderRadius: 16,
    backgroundColor: Colors.fillTertiary,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  action: {
    flex: 1,
  },
});
