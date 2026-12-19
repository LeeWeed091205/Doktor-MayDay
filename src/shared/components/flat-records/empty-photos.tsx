import { StyleSheet, View } from 'react-native';

import { PhotoStack3D } from '@/shared/components/flat-records/photo-stack-3d';
import { RP } from '@/shared/components/flat-records/record-palette';
import { ThemedText } from '@/shared/components/themed-text';

/** "Chưa có ảnh nào": a pale block with a dashed edge, the two floating photo frames and one line of explanation. */
export function EmptyPhotos() {
  return (
    <View style={styles.box}>
      <PhotoStack3D size="large" />
      <ThemedText accessibilityRole="header" style={styles.title}>
        Chưa có ảnh nào
      </ThemedText>
      <ThemedText style={styles.text}>Ảnh tổn thương, kết quả xét nghiệm hay đơn thuốc bạn thêm sẽ hiện ở đây.</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 28,
    paddingBottom: 24,
    paddingHorizontal: 20,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: RP.purpleBorder,
    backgroundColor: RP.codeFill,
  },
  title: {
    marginTop: 8,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 700,
    color: RP.ink,
  },
  text: {
    maxWidth: 260,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    color: '#55536A',
  },
});
