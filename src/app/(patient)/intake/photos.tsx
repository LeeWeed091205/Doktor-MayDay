import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { UPLOAD_RETRIES, uploadPhotoWithRetry, type IntakePhoto } from '@/patient/api/intake';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { PatientInjuryPhotoIllustration } from '@/patient/components/illustrations/patient-injury-photo';
import { IntakeHeader } from '@/patient/components/intake-header';
import { PhotoTile } from '@/patient/components/photo-tile';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { useAutosave, useIntakeDraft } from '@/patient/logic/intake-draft';

const COLUMNS = 3;

function chunk<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    rows.push(items.slice(index, index + size));
  }
  return rows;
}

/**
 * BN-14: step 2/4, take or choose photos of the lesion. Pictures upload one by one (mock) with a progress bar. The design's
 * purple "photo_upload" tag looks like a field key left on the screen, so it is not drawn (ask the designer).
 */
export default function PhotosScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { draft, update } = useIntakeDraft();
  const [notice, setNotice] = useState<ResetNotice | null>(null);

  useAutosave(draft);

  const uploading = draft.photos.some((photo) => photo.status === 'uploading');
  const failedPhotos = draft.photos.filter((photo) => photo.status === 'failed');
  const hasFailed = failedPhotos.length > 0;

  function patchPhoto(id: string, patch: Partial<IntakePhoto>) {
    update((current) => ({ photos: current.photos.map((photo) => (photo.id === id ? { ...photo, ...patch } : photo)) }));
  }

  // BN-73: a photo is tried again up to UPLOAD_RETRIES times (with backoff) before it counts as failed.
  async function upload(id: string, uri: string) {
    try {
      await uploadPhotoWithRetry(uri, (percent) => patchPhoto(id, { progress: percent }));
      patchPhoto(id, { status: 'done', progress: 100 });
    } catch {
      patchPhoto(id, { status: 'failed' });
    }
  }

  async function addPhoto(uri: string) {
    const id = `photo-${Date.now()}`;
    update((current) => ({ photos: [...current.photos, { id, uri, status: 'uploading', progress: 0 }] }));
    await upload(id, uri);
  }

  function retryPhoto(photo: IntakePhoto) {
    patchPhoto(photo.id, { status: 'uploading', progress: 0 });
    void upload(photo.id, photo.uri);
  }

  function removePhoto(id: string) {
    update((current) => ({ photos: current.photos.filter((photo) => photo.id !== id) }));
  }

  // ASSUMPTION: BN-73 draws a "+" tile instead of the two source buttons; it asks which source to use (same Alert as the record photos).
  function chooseSource() {
    Alert.alert('Thêm ảnh', undefined, [
      { text: 'Chụp bằng camera', onPress: () => void pick('camera') },
      { text: 'Chọn từ thư viện', onPress: () => void pick('library') },
      { text: 'Huỷ', style: 'cancel' },
    ]);
  }

  // Same way as the doctor's photo screen (record/[id]/photos): camera needs permission, the library opens the system gallery.
  async function pick(source: 'camera' | 'library') {
    setNotice(null);
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          // Copy drafted by the agent: the design has no "no permission" state. Needs designer sign-off.
          setNotice({ title: 'Chưa có quyền dùng camera', message: 'Cho phép camera trong Cài đặt của điện thoại để chụp ảnh.' });
          return;
        }
      }
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (result.canceled) {
        return;
      }
      void addPhoto(result.assets[0].uri);
    } catch (error) {
      setNotice(resetNotice(error, 'Không mở được ảnh'));
    }
  }

  return (
    <AuthBackground>
      <IntakeHeader
        step="BƯỚC 2/4 · ẢNH TỔN THƯƠNG"
        progress={0.55}
        illustration={<PatientInjuryPhotoIllustration size={66} />}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText accessibilityRole="header" style={styles.title}>
          Chụp hoặc tải ảnh tổn thương của bạn lên
        </ThemedText>

        {hasFailed ? null : (
          <>
            <View style={styles.sources}>
              <SourceButton icon="CameraFilled" label="Chụp bằng camera" primary onPress={() => void pick('camera')} />
              <SourceButton icon="PictureOutlined" label="Chọn từ thư viện" onPress={() => void pick('library')} />
            </View>

            <View style={styles.tip}>
              <View style={styles.tipIcon}>
                <AntIcon name="BulbFilled" size={16} color={Colors.peachInk} />
              </View>
              <ThemedText style={styles.tipText}>
                Chụp vuông góc, đủ sáng, lấy cả vùng da lành xung quanh để so sánh kích thước.
              </ThemedText>
            </View>
          </>
        )}

        {notice ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} /> : null}

        {draft.photos.length > 0 ? (
          <View style={styles.photos}>
            {hasFailed ? null : (
              <ThemedText themeColor="inkTertiary" style={styles.photosTitle}>
                {`ĐÃ TẢI · ${draft.photos.length} ẢNH`}
              </ThemedText>
            )}
            {chunk<IntakePhoto | 'add'>(hasFailed ? [...draft.photos, 'add'] : draft.photos, COLUMNS).map((row) => (
              <View key={typeof row[0] === 'string' ? 'add-row' : row[0].id} style={styles.photoRow}>
                {row.map((cell) =>
                  cell === 'add' ? (
                    <Pressable
                      key="add"
                      accessibilityRole="button"
                      accessibilityLabel="Thêm ảnh"
                      onPress={chooseSource}
                      style={styles.addTile}>
                      <ThemedText themeColor="primary" style={styles.addGlyph}>
                        +
                      </ThemedText>
                    </Pressable>
                  ) : (
                    <PhotoTile key={cell.id} photo={cell} />
                  ),
                )}
                {/* Keeps the last row's tiles at the width of the others. */}
                {Array.from({ length: COLUMNS - row.length }, (_, index) => (
                  <View key={`gap-${index}`} style={styles.photoGap} />
                ))}
              </View>
            ))}
          </View>
        ) : null}

        {failedPhotos.map((photo) => (
          <View key={photo.id} style={styles.failCard}>
            <View style={styles.failHead}>
              <View style={styles.failIcon}>
                <AntIcon name="CloseCircleFilled" size={16} color={Colors.error} />
              </View>
              <View style={styles.failTexts}>
                {/* ASSUMPTION: the design names the photo by the body part ("lưng"); photos here have no label, so it is numbered. */}
                <ThemedText style={styles.failTitle}>
                  {`Ảnh số ${draft.photos.indexOf(photo) + 1} chưa tải lên được`}
                </ThemedText>
                <ThemedText themeColor="inkSecondary" style={styles.failText}>
                  {`Đã thử lại ${UPLOAD_RETRIES} lần. Mạng yếu hoặc ảnh quá lớn (tối đa 10 MB, JPG/PNG/HEIC).`}
                </ThemedText>
              </View>
            </View>
            <View style={styles.failActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Thử lại"
                onPress={() => retryPhoto(photo)}
                style={({ pressed }) => [styles.failButton, styles.retryButton, pressed && styles.pressed]}>
                <AntIcon name="ReloadOutlined" size={14} color={Colors.onPrimary} />
                <ThemedText themeColor="onPrimary" style={styles.failButtonText}>
                  Thử lại
                </ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Bỏ ảnh"
                onPress={() => removePhoto(photo.id)}
                style={({ pressed }) => [styles.failButton, styles.dropButton, pressed && styles.pressed]}>
                <AntIcon name="DeleteOutlined" size={14} color={Colors.error} />
                <ThemedText themeColor="error" style={styles.failButtonText}>
                  Bỏ ảnh
                </ThemedText>
              </Pressable>
            </View>
          </View>
        ))}

        {hasFailed ? (
          <View style={styles.keepGoing}>
            <View style={styles.tipIcon}>
              <AntIcon name="InfoCircleFilled" size={16} color={Colors.primary} />
            </View>
            <ThemedText style={styles.tipText}>
              Bạn vẫn có thể tiếp tục — ảnh lỗi sẽ được gửi lại khi bạn quay lại mục này.
            </ThemedText>
          </View>
        ) : null}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button shape="pill" label="Tiếp tục" disabled={uploading} onPress={() => router.push('/intake/duration')} />
      </View>
    </AuthBackground>
  );
}

function SourceButton({
  icon,
  label,
  primary = false,
  onPress,
}: {
  icon: AntIconName;
  label: string;
  primary?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.source, primary ? styles.sourcePrimary : styles.sourcePeach, pressed && styles.pressed]}>
      <AntIcon name={icon} size={28} color={primary ? Colors.onPrimary : Colors.peachInk} />
      <ThemedText themeColor={primary ? 'onPrimary' : undefined} style={[styles.sourceLabel, !primary && { color: Colors.peachInk }]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  sources: {
    flexDirection: 'row',
    gap: 12,
  },
  source: {
    flex: 1,
    minHeight: 96,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 18,
  },
  sourcePrimary: {
    backgroundColor: Colors.primary,
    // Design: 0 10px 20px -8px rgba(75,75,163,.55).
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.55,
    shadowRadius: 8,
    elevation: 6,
  },
  sourcePeach: {
    backgroundColor: Colors.peachSoft,
  },
  pressed: {
    opacity: 0.85,
  },
  sourceLabel: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.peachSoft,
  },
  tipIcon: {
    paddingTop: 2,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  photos: {
    gap: 10,
  },
  photosTitle: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  photoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  photoGap: {
    flex: 1,
  },
  addTile: {
    flex: 1,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.primaryBorder,
  },
  addGlyph: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: 500,
  },
  failCard: {
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    backgroundColor: Colors.background,
    // Design: 0 6px 14px -10px rgba(245,34,45,.18).
    shadowColor: Colors.error,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
  },
  failHead: {
    flexDirection: 'row',
    gap: 10,
  },
  failIcon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    backgroundColor: Colors.errorSoft,
  },
  failTexts: {
    flex: 1,
    gap: 2,
  },
  failTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  failText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  failActions: {
    flexDirection: 'row',
    gap: 8,
  },
  failButton: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 22,
  },
  retryButton: {
    backgroundColor: Colors.primary,
  },
  dropButton: {
    borderWidth: 1,
    borderColor: Colors.errorBorderStrong,
    backgroundColor: Colors.background,
  },
  failButtonText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
  keepGoing: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
