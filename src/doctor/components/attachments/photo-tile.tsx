import { Image } from 'expo-image';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, Pattern, Rect } from 'react-native-svg';

import type { Photo, PhotoSource } from '@/doctor/api/attachments';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

const MAX_ATTEMPTS = 3;

/** Ant Design preset tags of the design: purple for a photo the patient sent, cyan for one the doctor took. */
const SOURCE_TAGS: Record<PhotoSource, { label: string; background: string; border: string; text: string }> = {
  patient: { label: 'BN gửi', background: Colors.tagPurpleBg, border: Colors.tagPurpleBorder, text: Colors.tagPurpleText },
  doctor: { label: 'BS chụp', background: Colors.tagCyanBg, border: Colors.tagCyanBorder, text: Colors.tagCyanText },
};

type PhotoSurfaceProps = {
  uri?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * The picture of a photo: the real image when there is one, otherwise the striped placeholder of the design (diagonal
 * stripes between two light fills and a picture icon). ASSUMPTION [Unverified]: the stripes run at 45 degrees, the
 * design says 135 (same approximation as BS-25).
 */
export function PhotoSurface({ uri, style }: PhotoSurfaceProps) {
  return (
    <View style={[styles.surface, style]}>
      {uri ? (
        <Image source={{ uri }} contentFit="cover" style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
      ) : (
        <>
          <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
            <Defs>
              <Pattern id="photoStripes" width={16} height={16} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <Rect width={8} height={16} fill={Colors.text} fillOpacity={0.02} />
                <Rect x={8} width={8} height={16} fill={Colors.text} fillOpacity={0.04} />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#photoStripes)" />
          </Svg>
          <AntIcon name="PictureOutlined" size={22} color={Colors.inkTertiary} />
        </>
      )}
    </View>
  );
}

type PhotoTileProps = {
  photo: Photo;
  /** Opens the photo (BS-40); only a photo that is `ready` can be opened. */
  onOpen?: () => void;
  /** Tries the upload again; only a photo that is `failed` can be retried. */
  onRetry?: () => void;
};

/** One cell of the BS-39 grid: a finished photo, one that is uploading (progress over a dimmed picture) or one that failed. */
export function PhotoTile({ photo, onOpen, onRetry }: PhotoTileProps) {
  if (photo.status === 'uploading') {
    const percent = photo.progress ?? 0;
    return (
      <View accessible accessibilityLabel={`Đang tải ảnh lên, ${percent}%`} style={styles.cell}>
        <View>
          <PhotoSurface uri={photo.uri} style={styles.square} />
          <View style={styles.dim}>
            <ThemedText themeColor="onPrimary" style={styles.percent}>
              {percent}%
            </ThemedText>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${percent}%` }]} />
            </View>
          </View>
        </View>
        <ThemedText themeColor="inkSecondary" style={styles.caption}>
          Đang tải lên…
        </ThemedText>
      </View>
    );
  }

  if (photo.status === 'failed') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Tải ảnh lên lỗi, lần ${photo.attempt ?? 1} trên ${MAX_ATTEMPTS}. Thử lại`}
        onPress={onRetry}
        style={styles.cell}>
        <View style={styles.failed}>
          <AntIcon name="ReloadOutlined" size={22} color={Colors.error} />
          <ThemedText style={styles.retry}>Thử lại</ThemedText>
        </View>
        <ThemedText style={[styles.caption, styles.captionError]}>
          Lỗi mạng · lần {photo.attempt ?? 1}/{MAX_ATTEMPTS}
        </ThemedText>
      </Pressable>
    );
  }

  const tag = SOURCE_TAGS[photo.source];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${photo.caption}, ${tag.label}, ${photo.sentAt}`}
      onPress={onOpen}
      style={styles.cell}>
      <View>
        <PhotoSurface uri={photo.uri} style={styles.square} />
        <View style={[styles.tag, { backgroundColor: tag.background, borderColor: tag.border }]}>
          <ThemedText style={[styles.tagText, { color: tag.text }]}>{tag.label}</ThemedText>
        </View>
        <View style={styles.tick}>
          <AntIcon name="CheckOutlined" size={12} color={Colors.onPrimary} />
        </View>
      </View>
      <ThemedText style={styles.caption}>{photo.caption}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: {
    flex: 1,
    gap: 6,
  },
  surface: {
    overflow: 'hidden',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.fillQuaternary,
  },
  square: {
    width: '100%',
    aspectRatio: 1,
  },
  tag: {
    position: 'absolute',
    top: 8,
    left: 8,
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 4,
    borderWidth: 1,
    justifyContent: 'center',
  },
  tagText: {
    fontSize: 12,
    lineHeight: 20,
  },
  tick: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.chartGreen,
  },
  dim: {
    ...StyleSheet.absoluteFill,
    borderRadius: 12,
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.mask,
  },
  percent: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  track: {
    width: '70%',
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.onPrimaryTrack,
  },
  fill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: Colors.onPrimary,
  },
  failed: {
    width: '100%',
    aspectRatio: 1,
    gap: 6,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.errorSoft,
  },
  retry: {
    color: Colors.error,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
  caption: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 500,
  },
  captionError: {
    color: Colors.error,
    fontWeight: 400,
  },
});
