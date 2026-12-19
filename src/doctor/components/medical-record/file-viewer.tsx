import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatMoment } from '@/doctor/components/medical-record/dates';
import { reachableMedia } from '@/shared/api/media-url';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

/** What the viewer needs of a picture: both the attached files and the lesion photos fit it. */
export type ViewerFile = {
  name: string;
  description: string;
  /** Short note under the title (the file's purpose, a score...). */
  purpose: string;
  /** Short-lived storage link. */
  url: string;
  /** ISO moment or 'YYYY-MM-DD', or ''. */
  createdAt: string;
};

type FileViewerProps = {
  /** The file to show; `undefined` keeps the viewer closed. */
  file?: ViewerFile;
  onClose: () => void;
};

/**
 * Full-screen view of an attached picture on a black backdrop, with its note, type and date under it. The picture comes from
 * the backend's storage link; when it cannot be loaded the viewer says so instead of staying blank.
 */
export function FileViewer({ file, onClose }: FileViewerProps) {
  const insets = useSafeAreaInsets();
  const [failed, setFailed] = useState(false);

  function close() {
    setFailed(false);
    onClose();
  }

  return (
    <Modal transparent animationType="fade" statusBarTranslucent navigationBarTranslucent visible={file !== undefined} onRequestClose={close}>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="Đóng" accessibilityRole="button" onPress={close} style={StyleSheet.absoluteFill} />
        <Pressable
          accessibilityLabel="Đóng"
          accessibilityRole="button"
          onPress={close}
          style={[styles.close, { top: insets.top + 12 }]}>
          <AntIcon name="CloseOutlined" size={20} color={Colors.onPrimary} />
        </Pressable>

        {file ? (
          <View style={styles.stage} pointerEvents="box-none">
            {failed || !file.url ? (
              <View style={styles.failed}>
                <AntIcon name="PictureOutlined" size={36} color={Colors.onPrimary} />
                <ThemedText themeColor="onPrimary" style={styles.failedText}>
                  Không mở được ảnh. Kiểm tra kết nối tới kho lưu trữ rồi thử lại.
                </ThemedText>
              </View>
            ) : (
              <Image
                source={reachableMedia(file.url)}
                contentFit="contain"
                accessibilityLabel={file.description || file.name}
                onError={() => setFailed(true)}
                style={styles.image}
              />
            )}
            <View style={[styles.caption, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
              <ThemedText themeColor="onPrimary" style={styles.captionTitle}>
                {file.description || file.name}
              </ThemedText>
              <ThemedText themeColor="onPrimary" style={styles.captionMeta}>
                {[file.purpose, formatMoment(file.createdAt)].filter(Boolean).join(' · ')}
              </ThemedText>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.text,
  },
  close: {
    position: 'absolute',
    right: 16,
    zIndex: 2,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: Colors.heroSoftCircle,
  },
  stage: {
    flex: 1,
    justifyContent: 'center',
  },
  image: {
    flex: 1,
    marginTop: 72,
  },
  failed: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 32,
  },
  failedText: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  caption: {
    gap: 2,
    paddingTop: 12,
    paddingHorizontal: 20,
  },
  captionTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
  },
  captionMeta: {
    fontSize: 13,
    lineHeight: 20,
    opacity: 0.85,
  },
});
