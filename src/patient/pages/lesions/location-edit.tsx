import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { getLocation, listLocations, locationErrorMessage, updateLocation } from '@/patient/api/lesions';
import {
  BodyMap,
  bodyLocationName,
  parseBodyLocation,
  SIDE_LABELS,
  type BodySide,
} from '@/patient/components/lesions/body-map';
import { ScreenHeader } from '@/patient/components/lesions/screen-header';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

/** Task 6.3: move one location to another body part on the body map, e.g. after a wrong tap when it was added. */
export default function LesionLocationEditScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ locationId?: string; episodeId?: string }>();
  const locationId = typeof params.locationId === 'string' ? params.locationId : '';
  const episodeId = typeof params.episodeId === 'string' ? params.episodeId : '';

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [side, setSide] = useState<BodySide>('front');
  const [picked, setPicked] = useState<{ label: string; side: BodySide } | null>(null);
  /** Kept when the stored text is not "<vùng> (trước|sau)", so saving without a new pick does not lose it. */
  const [originalName, setOriginalName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getLocation(episodeId, locationId)
      .then((location) => {
        if (!active) return;
        setOriginalName(location.bodyLocation);
        const parsed = parseBodyLocation(location.bodyLocation);
        if (parsed) {
          setSide(parsed.side);
          setPicked(parsed);
        }
      })
      .catch((e: unknown) => active && setLoadError(locationErrorMessage(e, 'Không tải được vị trí tổn thương.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [episodeId, locationId]);

  const bodyLocation = picked ? bodyLocationName(picked.label, picked.side) : originalName;
  const marked = useMemo<Record<string, number>>(
    () => (picked && picked.side === side ? { [picked.label]: 1 } : {}),
    [picked, side],
  );

  function pickRegion(label: string) {
    setPicked({ label, side });
    setError(null);
  }

  async function handleSave() {
    if (bodyLocation.trim() === '') {
      setError('Hãy chạm vào một vùng trên hình cơ thể.');
      return;
    }
    if (bodyLocation === originalName) {
      router.back();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // The episode screen opens a location by its name, so two locations must not share one.
      const others = await listLocations(episodeId);
      if (others.some((item) => item.id !== locationId && item.bodyLocation === bodyLocation)) {
        setError(`Đợt này đã có vị trí ${bodyLocation}. Hãy chọn vùng khác.`);
        setBusy(false);
        return;
      }
      await updateLocation(locationId, bodyLocation);
      router.back();
    } catch (e) {
      setError(locationErrorMessage(e, 'Chưa lưu được. Kiểm tra kết nối mạng rồi thử lại.'));
      setBusy(false);
    }
  }

  return (
    <AuthBackground>
      <ScreenHeader title="Sửa vị trí" />
      <ScrollView contentContainerStyle={styles.content}>
        {loading ? <ActivityIndicator color={Colors.primary} style={styles.spinner} /> : null}
        {loadError ? (
          <ThemedText themeColor="error" style={styles.small}>
            {loadError}
          </ThemedText>
        ) : null}
        {!loading && !loadError ? (
          <>
            <View style={styles.summary}>
              <ThemedText themeColor="textSecondary" style={styles.small}>
                Vị trí
              </ThemedText>
              <ThemedText style={styles.name}>{bodyLocation || 'Chưa chọn vùng'}</ThemedText>
            </View>

            <ThemedText style={styles.label}>Chạm vào vùng cơ thể để đổi vị trí</ThemedText>
            <View accessibilityRole="radiogroup" style={styles.toggle}>
              {(['front', 'back'] as const).map((value) => (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: side === value }}
                  accessibilityLabel={`Mặt ${SIDE_LABELS[value]}`}
                  onPress={() => setSide(value)}
                  style={[styles.toggleItem, side === value && styles.toggleItemOn]}>
                  <ThemedText themeColor={side === value ? 'onPrimary' : 'text'} style={styles.label}>
                    {value === 'front' ? 'Trước' : 'Sau'}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
            <BodyMap side={side} marked={marked} onPressRegion={pickRegion} />

            {error ? (
              <ThemedText themeColor="error" style={styles.small}>
                {error}
              </ThemedText>
            ) : null}
            <Button shape="pill" label="Lưu" loading={busy} onPress={handleSave} />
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
  label: {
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
  small: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
});
