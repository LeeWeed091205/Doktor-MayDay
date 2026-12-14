import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  CONTEXT_OPTIONS,
  createLocation,
  deleteLocation,
  formatDateTime,
  getEpisode,
  lesionErrorMessage,
  listLocations,
  locationErrorMessage,
  OTHER_CONTEXT,
  type LesionEpisode,
  type LesionLocation,
} from '@/patient/api/lesions';
import {
  BodyMap,
  bodyLocationName,
  parseBodyLocation,
  SIDE_LABELS,
  type BodySide,
} from '@/patient/components/lesions/body-map';
import { headerStyles, ScreenHeader } from '@/patient/components/lesions/screen-header';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

function contextText(episode: LesionEpisode): string | null {
  if (episode.occurrenceContext == null) return null;
  if (episode.occurrenceContext === OTHER_CONTEXT) return episode.otherOccurrenceContext ?? 'Khác';
  return CONTEXT_OPTIONS.find((option) => option.value === episode.occurrenceContext)?.label ?? episode.occurrenceContext;
}

/** P8: one episode with its body map and the list of its locations. */
export default function LesionEpisodeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const episodeId = typeof id === 'string' ? id : '';
  const [episode, setEpisode] = useState<LesionEpisode | null>(null);
  const [locations, setLocations] = useState<LesionLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState<string | null>(null);
  const [side, setSide] = useState<BodySide>('front');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(() => {
    setFailed(null);
    setLoading(true);
    Promise.all([getEpisode(episodeId), listLocations(episodeId)])
      .then(([loadedEpisode, loadedLocations]) => {
        setEpisode(loadedEpisode);
        setLocations(loadedLocations);
      })
      .catch((error: unknown) => setFailed(lesionErrorMessage(error, 'Không tải được dữ liệu. Kiểm tra kết nối mạng rồi thử lại.')))
      .finally(() => setLoading(false));
  }, [episodeId]);

  useFocusEffect(load);

  const marked = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const location of locations) {
      const parsed = parseBodyLocation(location.bodyLocation);
      if (parsed && parsed.side === side) counts[parsed.label] = (counts[parsed.label] ?? 0) + 1;
    }
    return counts;
  }, [locations, side]);

  function openLocation(location: LesionLocation) {
    router.push({
      pathname: '/lesions/location/[locationId]',
      params: { locationId: location.id, episodeId, name: location.bodyLocation },
    });
  }

  function handleRegion(label: string) {
    const name = bodyLocationName(label, side);
    const existing = locations.find((item) => item.bodyLocation === name);
    if (existing) {
      openLocation(existing);
      return;
    }
    if (busy) return;
    Alert.alert(`Thêm vị trí ${label.toLowerCase()}?`, `Vị trí: ${name}`, [
      { text: 'Không', style: 'cancel' },
      {
        text: 'Thêm',
        onPress: async () => {
          setBusy(true);
          setActionError(null);
          try {
            const created = await createLocation(episodeId, name);
            setLocations((current) => [...current, created]);
          } catch (error) {
            setActionError(locationErrorMessage(error, 'Chưa thêm được vị trí. Kiểm tra kết nối mạng rồi thử lại.'));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  }

  function confirmDelete(location: LesionLocation) {
    Alert.alert('Xoá vị trí?', location.bodyLocation, [
      { text: 'Không', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          setActionError(null);
          try {
            await deleteLocation(location.id);
            setLocations((current) => current.filter((item) => item.id !== location.id));
          } catch (error) {
            setActionError(locationErrorMessage(error, 'Chưa xoá được. Kiểm tra kết nối mạng rồi thử lại.'));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  }

  return (
    <AuthBackground>
      <ScreenHeader
        title="Đợt tổn thương"
        right={
          episode ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sửa đợt tổn thương"
              onPress={() => router.push({ pathname: '/lesions/edit', params: { id: episodeId } })}
              style={headerStyles.iconButton}>
              <AntIcon name="EditOutlined" size={20} color={Colors.primary} />
            </Pressable>
          ) : null
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        {loading && !episode ? <ActivityIndicator color={Colors.primary} style={styles.spinner} /> : null}
        {failed ? (
          <View style={styles.gap}>
            <ThemedText style={styles.rowTitle}>{failed}</ThemedText>
            <Button shape="pill" variant="secondary" label="Thử lại" onPress={load} />
          </View>
        ) : null}
        {episode ? (
          <>
            <View style={styles.summary}>
              <ThemedText style={styles.name}>{episode.name}</ThemedText>
              {episode.onsetAt ? (
                <ThemedText themeColor="primary" style={styles.small}>
                  Bắt đầu: {formatDateTime(episode.onsetAt)}
                </ThemedText>
              ) : null}
              {contextText(episode) ? (
                <ThemedText themeColor="textSecondary" style={styles.small}>
                  Hoàn cảnh: {contextText(episode)}
                </ThemedText>
              ) : null}
            </View>

            <ThemedText style={styles.rowTitle}>Chạm vào vùng cơ thể để thêm vị trí</ThemedText>
            <View accessibilityRole="radiogroup" style={styles.toggle}>
              {(['front', 'back'] as const).map((value) => (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: side === value }}
                  accessibilityLabel={`Mặt ${SIDE_LABELS[value]}`}
                  onPress={() => setSide(value)}
                  style={[styles.toggleItem, side === value && styles.toggleItemOn]}>
                  <ThemedText themeColor={side === value ? 'onPrimary' : 'text'} style={styles.rowTitle}>
                    {value === 'front' ? 'Trước' : 'Sau'}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
            <BodyMap side={side} marked={marked} onPressRegion={handleRegion} />

            {actionError ? (
              <ThemedText themeColor="error" style={styles.small}>
                {actionError}
              </ThemedText>
            ) : null}

            <ThemedText style={styles.rowTitle}>Vị trí đã ghi ({locations.length})</ThemedText>
            {locations.length === 0 ? (
              <ThemedText themeColor="textSecondary" style={styles.small}>
                Chưa có vị trí nào.
              </ThemedText>
            ) : null}
            {locations.map((location) => (
              <View key={location.id} style={styles.locationRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${location.bodyLocation}, xem ảnh`}
                  onPress={() => openLocation(location)}
                  onLongPress={() => confirmDelete(location)}
                  style={({ pressed }) => [styles.locationMain, pressed && styles.pressed]}>
                  <ThemedText style={styles.rowTitle}>{location.bodyLocation}</ThemedText>
                  <AntIcon name="RightOutlined" size={14} color={Colors.inkTertiary} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Xoá vị trí ${location.bodyLocation}`}
                  disabled={busy}
                  onPress={() => confirmDelete(location)}
                  style={headerStyles.iconButton}>
                  <AntIcon name="DeleteOutlined" size={18} color={Colors.error} />
                </Pressable>
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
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
  summary: {
    gap: 2,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    backgroundColor: Colors.primarySoft,
  },
  name: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  rowTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  toggle: {
    flexDirection: 'row',
    gap: 8,
  },
  toggleItem: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  toggleItemOn: {
    borderColor: 'transparent',
    backgroundColor: Colors.primary,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  locationMain: {
    flex: 1,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pressed: {
    opacity: 0.85,
  },
});
