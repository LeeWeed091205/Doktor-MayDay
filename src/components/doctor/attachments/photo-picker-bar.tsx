import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/shared/themed-text';
import { Button } from '@/components/shared/ui/button';

type PhotoPickerBarProps = {
  onCamera: () => void;
  onLibrary: () => void;
  /** True while a picker is open or a permission is being asked. */
  busy?: boolean;
};

/** "Chụp ảnh" and "Thư viện" of BS-39 with the size and format note under them. */
export function PhotoPickerBar({ onCamera, onLibrary, busy = false }: PhotoPickerBarProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.buttons}>
        <View style={styles.button}>
          <Button label="Chụp ảnh" variant="secondary" shape="pill" disabled={busy} onPress={onCamera} />
        </View>
        <View style={styles.button}>
          <Button label="Thư viện" variant="secondary" shape="pill" disabled={busy} onPress={onLibrary} />
        </View>
      </View>
      <ThemedText themeColor="inkTertiary" style={styles.note}>
        JPG, PNG, HEIC · tối đa 10 MB mỗi ảnh
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 10,
  },
  buttons: {
    flexDirection: 'row',
    gap: 14,
  },
  button: {
    flex: 1,
  },
  note: {
    fontSize: 12,
    lineHeight: 18,
  },
});
