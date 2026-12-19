import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { addAnswerImage, listAnswerImages, removeAnswerImage, type AnswerImage, type FormQuestion } from '@/doctor/api/record-forms';
import { RP } from '@/shared/components/flat-records/record-palette';
import { ApiError } from '@/shared/api/client';
import { reachableMedia } from '@/shared/api/media-url';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { showAlert } from '@/shared/components/ui/dialog';

type AnswerImagesProps = {
  recordId: string;
  question: Pick<FormQuestion, 'id' | 'kind'>;
  /** Row id of the saved answer; undefined until the question has one. */
  answerId?: number;
  /** What is typed in the question so far (a text-with-photo question keeps it when its row is made). */
  text: string;
  readOnly: boolean;
  /** The answer row exists now (it was made for the first photo). */
  onAnswerId: (answerId: number) => void;
};

/** The photos of an image question (`/answer-images`): thumbnails with a remove button, and "Thư viện" and "Chụp ảnh". */
export function AnswerImages({ recordId, question, answerId, text, readOnly, onAnswerId }: AnswerImagesProps) {
  const [images, setImages] = useState<AnswerImage[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (answerId === undefined) {
      return;
    }
    let active = true;
    listAnswerImages(answerId)
      .then((list) => active && setImages(list))
      // The photos are a bonus of the question: when they cannot be read the form still works.
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [answerId]);

  async function add(source: 'camera' | 'library') {
    try {
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
      const result =
        source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      const asset = result.assets[0];
      setBusy(true);
      const id = await addAnswerImage(
        recordId,
        question,
        text,
        { uri: asset.uri, fileName: asset.fileName, fileSize: asset.fileSize, mimeType: asset.mimeType, webFile: asset.file },
        answerId,
      );
      onAnswerId(id);
      setImages(await listAnswerImages(id));
    } catch (error) {
      showAlert('Không thêm được ảnh', error instanceof ApiError ? error.message : 'Thử lại sau.');
    } finally {
      setBusy(false);
    }
  }

  function remove(image: AnswerImage) {
    showAlert('Gỡ ảnh khỏi câu trả lời?', 'Tệp vẫn còn trong tab "Tệp" của hồ sơ.', [
      { text: 'Giữ lại', style: 'cancel' },
      {
        text: 'Gỡ ảnh',
        style: 'destructive',
        onPress: () => {
          removeAnswerImage(image.id)
            .then(() => setImages((current) => current.filter((candidate) => candidate.id !== image.id)))
            .catch((error: unknown) => showAlert('Không gỡ được ảnh', error instanceof ApiError ? error.message : 'Thử lại sau.'));
        },
      },
    ]);
  }

  return (
    <View style={styles.wrap}>
      {images.length > 0 ? (
        <View style={styles.grid}>
          {images.map((image) => (
            <View key={image.id} style={styles.thumb}>
              {failed[image.id] || !image.url ? (
                <AntIcon name="PictureOutlined" size={22} color={RP.greyText} />
              ) : (
                <Image
                  source={reachableMedia(image.url)}
                  style={styles.photo}
                  contentFit="cover"
                  accessibilityLabel={image.name || 'Ảnh đính kèm'}
                  onError={() => setFailed((current) => ({ ...current, [image.id]: true }))}
                />
              )}
              {readOnly ? null : (
                <Pressable accessibilityRole="button" accessibilityLabel="Gỡ ảnh" onPress={() => remove(image)} style={styles.remove}>
                  <AntIcon name="CloseOutlined" size={11} color="#FFFFFF" />
                </Pressable>
              )}
            </View>
          ))}
        </View>
      ) : null}
      {readOnly ? (
        images.length === 0 ? (
          <ThemedText themeColor="inkTertiary" style={styles.hint}>
            Chưa có ảnh.
          </ThemedText>
        ) : null
      ) : busy ? (
        <ActivityIndicator color={RP.purple} accessibilityLabel="Đang tải ảnh lên" />
      ) : (
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={() => void add('library')} style={styles.action}>
            <AntIcon name="PictureOutlined" size={15} color={RP.purple} />
            <ThemedText style={styles.actionText}>Thư viện</ThemedText>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => void add('camera')} style={styles.action}>
            <AntIcon name="CameraOutlined" size={15} color={RP.purple} />
            <ThemedText style={styles.actionText}>Chụp ảnh</ThemedText>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: {
    width: 76,
    height: 76,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: RP.grey,
  },
  photo: { width: 76, height: 76 },
  remove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(31,29,61,0.72)',
  },
  actions: { flexDirection: 'row', gap: 8 },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: RP.chipBorder,
    backgroundColor: '#FFFFFF',
  },
  actionText: { fontSize: 14, lineHeight: 20, fontWeight: 600, color: RP.chipText },
  hint: { fontSize: 13, lineHeight: 20 },
});
