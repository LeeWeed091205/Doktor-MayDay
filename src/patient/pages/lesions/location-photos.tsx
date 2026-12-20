import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  deletePhoto,
  formatDateTime,
  getLocation,
  lesionErrorMessage,
  listPhotos,
  STAGE_LABELS,
  type LesionPhoto,
} from '@/patient/api/lesions';
import { headerStyles, ScreenHeader } from '@/patient/components/lesions/screen-header';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

function Picture({ photo, style }: { photo: LesionPhoto; style: object }) {
  return photo.imageUrl ? (
    <Image source={{ uri: photo.imageUrl }} contentFit="cover" style={style} accessibilityLabel="Ảnh tổn thương" />
  ) : (
    <View style={[style, styles.noImage]}>
      <AntIcon name="PictureOutlined" size={28} color={Colors.inkTertiary} />
    </View>
  );
}

function scoreLine(photo: LesionPhoto): string {
  const part = (label: string, value: number | null) => `${label} ${value == null ? '-' : value}/10`;
  return `${part('Ngứa', photo.itch)} · ${part('Đau', photo.pain)} · ${part('Bỏng rát', photo.burning)}`;
}

/** P9: the photo timeline of one body location, oldest first, with a first-vs-latest comparison. */
export default function LesionLocationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ locationId?: string; episodeId?: string; name?: string }>();
  const locationId = typeof params.locationId === 'string' ? params.locationId : '';
  const episodeId = typeof params.episodeId === 'string' ? params.episodeId : '';
  const [name, setName] = useState(typeof params.name === 'string' ? params.name : 'Vị trí tổn thương');
  const [photos, setPhotos] = useState<LesionPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(() => {
    setFailed(null);
    setLoading(true);
    listPhotos(locationId)
      .then(setPhotos)
      .catch((error: unknown) => setFailed(lesionErrorMessage(error, 'Không tải được ảnh. Kiểm tra kết nối mạng rồi thử lại.')))
      .finally(() => setLoading(false));
    // The title follows an edit made on "Sửa vị trí"; the photo list above is what the screen needs, so this one may fail.
    getLocation(episodeId, locationId)
      .then((location) => {
        if (location.bodyLocation !== '') setName(location.bodyLocation);
      })
      .catch(() => undefined);
  }, [episodeId, locationId]);

  useFocusEffect(load);

  function addPhoto() {
    router.push({ pathname: '/lesions/photo', params: { episodeId, locationId } });
  }

  function editLocation() {
    router.push({ pathname: '/lesions/location-edit', params: { episodeId, locationId } });
  }

  function editPhoto(photo: LesionPhoto) {
    router.push({ pathname: '/lesions/photo', params: { episodeId, locationId, photoId: photo.id } });
  }

  function confirmDelete(photo: LesionPhoto) {
    Alert.alert('Xoá ảnh?', 'Ảnh này sẽ bị xoá và không khôi phục được.', [
      { text: 'Không', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          setActionError(null);
          try {
            await deletePhoto(photo.id);
            setPhotos((current) => current.filter((item) => item.id !== photo.id));
          } catch (error) {
            setActionError(lesionErrorMessage(error, 'Chưa xoá được ảnh. Kiểm tra kết nối mạng rồi thử lại.'));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  }

  const first = photos[0];
  const latest = photos[photos.length - 1];

  return (
    <AuthBackground>
      <ScreenHeader
        title={name}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sửa vị trí"
            onPress={editLocation}
            style={headerStyles.iconButton}>
            <AntIcon name="EditOutlined" size={20} color={Colors.primary} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        {loading && photos.length === 0 ? <ActivityIndicator color={Colors.primary} style={styles.spinner} /> : null}
        {failed ? (
          <View style={styles.gap}>
            <ThemedText style={styles.cardTitle}>{failed}</ThemedText>
            <Button shape="pill" variant="secondary" label="Thử lại" onPress={load} />
          </View>
        ) : null}
        {!loading && !failed && photos.length === 0 ? (
          <ThemedText themeColor="textSecondary" style={styles.small}>
            Chưa có ảnh nào cho vị trí này.
          </ThemedText>
        ) : null}

        {photos.length >= 2 ? (
          <View style={styles.gap}>
            <ThemedText style={styles.cardTitle}>So sánh trước/sau</ThemedText>
            <View style={styles.compare}>
              {[
                { photo: first, caption: 'Đầu tiên' },
                { photo: latest, caption: 'Mới nhất' },
              ].map(({ photo, caption }) => (
                <View key={caption} style={styles.compareItem}>
                  <Picture photo={photo} style={styles.compareImage} />
                  <ThemedText style={styles.small}>{caption}</ThemedText>
                  <ThemedText themeColor="textSecondary" style={styles.small}>
                    {formatDateTime(photo.capturedAt)}
                  </ThemedText>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {actionError ? (
          <ThemedText themeColor="error" style={styles.small}>
            {actionError}
          </ThemedText>
        ) : null}

        {photos.map((photo) => (
          <View key={photo.id} style={styles.card}>
            <Picture photo={photo} style={styles.image} />
            <View style={styles.cardBody}>
              <View style={styles.cardHead}>
                <View style={styles.flex}>
                  <ThemedText style={styles.cardTitle}>{formatDateTime(photo.capturedAt)}</ThemedText>
                  <ThemedText themeColor="primary" style={styles.small}>
                    {photo.stage ? STAGE_LABELS[photo.stage] : 'Chưa chọn giai đoạn'}
                  </ThemedText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Sửa điểm của ảnh"
                  onPress={() => editPhoto(photo)}
                  style={styles.iconButton}>
                  <AntIcon name="EditOutlined" size={18} color={Colors.primary} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Xoá ảnh"
                  disabled={busy}
                  onPress={() => confirmDelete(photo)}
                  style={styles.iconButton}>
                  <AntIcon name="DeleteOutlined" size={18} color={Colors.error} />
                </Pressable>
              </View>
              <ThemedText themeColor="textSecondary" style={styles.small}>
                {scoreLine(photo)}
              </ThemedText>
            </View>
          </View>
        ))}

        <Button shape="pill" label="Thêm ảnh" onPress={addPhoto} />
      </ScrollView>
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
  gap: {
    gap: 8,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  compare: {
    flexDirection: 'row',
    gap: 12,
  },
  compareItem: {
    flex: 1,
    gap: 2,
  },
  compareImage: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
  },
  noImage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    overflow: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  image: {
    width: '100%',
    aspectRatio: 4 / 3,
    backgroundColor: Colors.primarySoft,
  },
  cardBody: {
    gap: 4,
    padding: 12,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
