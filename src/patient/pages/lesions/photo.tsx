import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import {
  createPhoto,
  formatDateTime,
  getPhoto,
  lesionErrorMessage,
  STAGE_LABELS,
  toOffsetDateTime,
  updatePhoto,
  type LesionStage,
} from '@/patient/api/lesions';
import { BnChip } from '@/patient/components/bn-chip';
import { NrsPicker } from '@/patient/components/lesions/nrs-picker';
import { ScreenHeader } from '@/patient/components/lesions/screen-header';
import { ApiError } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

const STAGES: readonly LesionStage[] = ['start', 'peak', 'normal'];
const PICK_OPTIONS = { mediaTypes: ['images'], quality: 0.7 } as const satisfies ImagePicker.ImagePickerOptions;

/** P10: add a photo of one location (camera or library) with its stage and scores, or edit the scores (`photoId`). */
export default function LesionPhotoScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ episodeId?: string; locationId?: string; photoId?: string }>();
  const episodeId = typeof params.episodeId === 'string' ? params.episodeId : '';
  const locationId = typeof params.locationId === 'string' ? params.locationId : '';
  const photoId = typeof params.photoId === 'string' && params.photoId !== '' ? params.photoId : null;

  const [uri, setUri] = useState<string | null>(null);
  // Type and name of the picked file: a multipart part whose type does not match the file fails on Android.
  const [fileInfo, setFileInfo] = useState<{ mimeType?: string; fileName?: string }>({});
  const [stage, setStage] = useState<LesionStage | null>(null);
  const [itch, setItch] = useState<number | null>(null);
  const [pain, setPain] = useState<number | null>(null);
  const [burning, setBurning] = useState<number | null>(null);
  const [capturedAt, setCapturedAt] = useState(() => new Date());
  const [loading, setLoading] = useState(photoId != null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (photoId == null) return;
    let active = true;
    getPhoto(locationId, photoId)
      .then((photo) => {
        if (!active) return;
        setUri(photo.imageUrl);
        setStage(photo.stage);
        setItch(photo.itch);
        setPain(photo.pain);
        setBurning(photo.burning);
        if (photo.capturedAt) {
          const date = new Date(photo.capturedAt);
          if (!Number.isNaN(date.getTime())) setCapturedAt(date);
        }
      })
      .catch((e: unknown) => active && setError(lesionErrorMessage(e, 'Không tải được ảnh.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [photoId, locationId]);

  function takePicked(result: ImagePicker.ImagePickerResult) {
    if (result.canceled || result.assets.length === 0) return;
    const asset = result.assets[0];
    setUri(asset.uri);
    setFileInfo({ mimeType: asset.mimeType ?? undefined, fileName: asset.fileName ?? undefined });
    setCapturedAt(new Date());
    setError(null);
  }

  async function handleCamera() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError('Ứng dụng chưa được cấp quyền dùng máy ảnh. Hãy bật quyền trong Cài đặt hoặc chọn ảnh từ thư viện.');
      return;
    }
    takePicked(await ImagePicker.launchCameraAsync(PICK_OPTIONS));
  }

  async function handleLibrary() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Ứng dụng chưa được cấp quyền đọc thư viện ảnh. Hãy bật quyền trong Cài đặt.');
      return;
    }
    takePicked(await ImagePicker.launchImageLibraryAsync(PICK_OPTIONS));
  }

  async function handleSave() {
    if (busy) return;
    if (photoId == null && uri == null) {
      setError('Hãy chụp hoặc chọn một ảnh.');
      return;
    }
    if (stage == null || itch == null || pain == null || burning == null) {
      setError('Hãy chọn giai đoạn và chấm đủ 3 điểm ngứa, đau, bỏng rát.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const scores = { stage, itch, pain, burning, capturedAt };
      if (photoId == null && uri != null) await createPhoto({ ...scores, ...fileInfo, episodeId, locationId, uri });
      else if (photoId != null) await updatePhoto(photoId, scores);
      router.back();
    } catch (e) {
      // Shown in the Metro log, so a failed upload can be traced to its step and backend code.
      console.warn('[lesions] save photo failed', e instanceof ApiError ? { status: e.status, code: e.code, errorKey: e.errorKey, message: e.message } : e);
      setError(lesionErrorMessage(e, 'Chưa lưu được. Kiểm tra kết nối mạng rồi thử lại.'));
      setBusy(false);
    }
  }

  return (
    <AuthBackground>
      <ScreenHeader title={photoId == null ? 'Thêm ảnh' : 'Sửa điểm của ảnh'} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content}>
          {loading ? <ActivityIndicator color={Colors.primary} style={styles.spinner} /> : null}
          {!loading ? (
            <>
              {uri ? <Image source={{ uri }} contentFit="cover" style={styles.preview} accessibilityLabel="Ảnh đã chọn" /> : null}
              {photoId == null ? (
                <View style={styles.actions}>
                  <View style={styles.flex}>
                    <Button shape="pill" variant="secondary" label="Chụp ảnh" disabled={busy} onPress={handleCamera} />
                  </View>
                  <View style={styles.flex}>
                    <Button shape="pill" variant="secondary" label="Chọn từ thư viện" disabled={busy} onPress={handleLibrary} />
                  </View>
                </View>
              ) : null}
              <ThemedText themeColor="textSecondary" style={styles.small}>
                Thời điểm chụp: {formatDateTime(toOffsetDateTime(capturedAt))}
              </ThemedText>

              <ThemedText style={styles.label}>Giai đoạn</ThemedText>
              <View style={styles.chips}>
                {STAGES.map((item) => (
                  <BnChip key={item} label={STAGE_LABELS[item]} selected={stage === item} onPress={() => setStage(item)} />
                ))}
              </View>
              <NrsPicker label="Ngứa" value={itch} onChange={setItch} />
              <NrsPicker label="Đau" value={pain} onChange={setPain} />
              <NrsPicker label="Bỏng rát" value={burning} onChange={setBurning} />

              {error ? (
                <ThemedText themeColor="error" style={styles.small}>
                  {error}
                </ThemedText>
              ) : null}
              {busy ? <ActivityIndicator color={Colors.primary} /> : null}
              <Button shape="pill" label={busy ? 'Đang lưu…' : 'Lưu'} loading={busy} onPress={handleSave} />
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  spinner: {
    padding: 24,
  },
  preview: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 16,
    backgroundColor: Colors.primarySoft,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  label: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
});
