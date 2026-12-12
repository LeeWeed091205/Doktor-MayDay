import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { getSavedDraft } from '@/patient/api/intake';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { RadioDot } from '@/patient/components/choice-row';
import { PhotoPlaceholder } from '@/patient/components/photo-placeholder';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import type { AnswerValue } from '@/patient/logic/record/types';

/** The answer of BN-B3a "Chụp ảnh vùng da đang bị sẩn phù?": the photo of Bước 3 or a new one taken now. */
export type PhotoChoice = { source: 'reuse' | 'new'; uri?: string };

/** "02.09": the day a photo of the intake was taken, when its id carries the time (`photo-<ms>`). */
export function shotDay(id: string | undefined): string | undefined {
  const time = Number(id?.split('-')[1]);
  if (!Number.isFinite(time) || time <= 0) {
    return undefined;
  }
  const date = new Date(time);
  return `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function asChoice(value: AnswerValue | undefined): PhotoChoice | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as unknown as PhotoChoice) : undefined;
}

type PhotoReuseProps = {
  value: AnswerValue | undefined;
  onChange: (value: PhotoChoice) => void;
  /** Space between the two cards: the step's own gap in the design (14). */
  gap?: number;
};

/**
 * BN-B3a: "Dùng lại ảnh ở Bước 3" (the first photo of the intake draft, shown while the draft has one) and "Chụp ảnh mới" with the
 * camera. ASSUMPTION: a new photo is not uploaded; its local `uri` is stored, as `MedCards` does for the packaging photos.
 */
export function PhotoReuse({ value, onChange, gap = 14 }: PhotoReuseProps) {
  const photo = (getSavedDraft()?.photos ?? []).find((item) => item.status !== 'failed');
  const choice = asChoice(value);
  // ASSUMPTION: while nothing is answered and the intake has a photo, the design's chosen card ("Dùng lại") is shown chosen; it is stored on the first answer.
  const source = choice?.source ?? (photo ? 'reuse' : undefined);
  const day = shotDay(photo?.id);

  async function shoot() {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Chưa có quyền dùng camera', 'Cho phép camera trong Cài đặt của điện thoại để chụp ảnh.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
      if (result.canceled) {
        return;
      }
      onChange({ source: 'new', uri: result.assets[0].uri });
    } catch {
      Alert.alert('Không mở được camera', 'Thử lại sau.');
    }
  }

  return (
    <View style={{ gap }}>
      {photo ? (
        <Pressable
          accessibilityRole="radio"
          accessibilityLabel="Dùng lại ảnh ở Bước 3"
          accessibilityState={{ selected: source === 'reuse' }}
          onPress={() => onChange({ source: 'reuse' })}
          style={[styles.card, source === 'reuse' && styles.cardSelected]}>
          <View style={styles.thumb}>
            {photo.uri ? (
              <Image source={{ uri: photo.uri }} contentFit="cover" style={styles.thumbImage} />
            ) : (
              <PhotoPlaceholder height={64} radius={12} label="ảnh B.3" />
            )}
          </View>
          <View style={styles.cardText}>
            <ThemedText style={styles.cardTitle}>Dùng lại ảnh ở Bước 3</ThemedText>
            <ThemedText themeColor="inkSecondary" style={styles.cardHint}>
              {day ? `Chụp ${day} · vẫn còn hiệu lực` : 'Vẫn còn hiệu lực'}
            </ThemedText>
          </View>
          <RadioDot selected={source === 'reuse'} />
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel="Chụp ảnh mới"
        accessibilityState={{ selected: source === 'new' }}
        onPress={() => void shoot()}
        style={[styles.row, source === 'new' && styles.rowSelected]}>
        <RadioDot selected={source === 'new'} />
        <View style={styles.cardText}>
          <ThemedText style={[styles.rowLabel, source === 'new' && styles.rowLabelSelected]}>Chụp ảnh mới</ThemedText>
          {/* ASSUMPTION: the design draws no state for a photo that was taken; this line is ours. */}
          {choice?.source === 'new' && choice.uri ? (
            <ThemedText themeColor="inkSecondary" style={styles.cardHint}>
              Đã chụp 1 ảnh · bấm để chụp lại
            </ThemedText>
          ) : null}
        </View>
        <AntIcon name="CameraOutlined" size={18} color={Colors.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 11,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardSelected: {
    // The chosen card has a 2 px border; the padding drops by 1 px so the card keeps its size.
    padding: 10,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  thumb: {
    width: 64,
    height: 64,
    overflow: 'hidden',
    borderRadius: 12,
  },
  thumbImage: {
    width: 64,
    height: 64,
  },
  cardText: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  cardHint: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  rowSelected: {
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  rowLabel: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  rowLabelSelected: {
    fontWeight: 600,
  },
});
