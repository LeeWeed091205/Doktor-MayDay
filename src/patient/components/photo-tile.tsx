import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { IntakePhoto } from '@/patient/api/intake';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

/** One photo of BN-14: the picture, faded with "Đang tải 64%" and a bar while it uploads, "Lỗi tải" when it failed. */
export function PhotoTile({ photo }: { photo: IntakePhoto }) {
  const uploading = photo.status === 'uploading';
  const failed = photo.status === 'failed';

  return (
    <View accessibilityLabel={uploading ? `Ảnh đang tải ${photo.progress}%` : failed ? 'Ảnh lỗi tải' : 'Ảnh đã tải'} style={styles.tile}>
      <Image source={{ uri: photo.uri }} contentFit="cover" style={[styles.image, uploading && styles.dim, failed && styles.dimFailed]} />
      {uploading ? (
        <View style={styles.status}>
          <ThemedText themeColor="primary" style={styles.statusText}>
            {`Đang tải ${photo.progress}%`}
          </ThemedText>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${photo.progress}%` }]} />
          </View>
        </View>
      ) : null}
      {failed ? (
        <View style={styles.failed}>
          <AntIcon name="CloseCircleFilled" size={22} color={Colors.error} />
          <ThemedText themeColor="error" style={styles.failedText}>
            Lỗi tải
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    height: 100,
  },
  image: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: Colors.placeholderFill,
  },
  dim: {
    opacity: 0.6,
  },
  // BN-73: the failed picture is dimmer than the uploading one (design: opacity .45).
  dimFailed: {
    opacity: 0.45,
  },
  failed: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: Colors.error,
  },
  failedText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
  status: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 10,
    gap: 4,
  },
  statusText: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: 600,
  },
  bar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.background,
  },
  barFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
});
