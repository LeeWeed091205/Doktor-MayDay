import { Redirect } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { Spacing } from '@/shared/constants/theme';

const SAMPLE = 'Đặng Thị Hồng Nhung – Mày đay mạn';
const DIACRITICS = 'ắằẳẵặ ếềểễệ ốồổỗộ ớờởỡợ ứừửữự ỳỷỹỵ đ Đ';

/** Dev-only screen to eyeball fonts and Vietnamese diacritics on a device. Not part of the product. */
export default function TypographyDevScreen() {
  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="small" themeColor="textSecondary">
            Tiêu đề lớn: Playfair Display 700 / 600
          </ThemedText>
          <ThemedText type="title">{SAMPLE}</ThemedText>
          <ThemedText type="subtitle">{SAMPLE}</ThemedText>

          <ThemedText type="small" themeColor="textSecondary" style={styles.sectionLabel}>
            Chữ thân: Roboto 400 / 500 / 700 (600 dùng mặt Bold)
          </ThemedText>
          <ThemedText style={styles.w400}>400 · {SAMPLE}</ThemedText>
          <ThemedText type="default">500 · {SAMPLE}</ThemedText>
          <ThemedText style={styles.w600}>600 · {SAMPLE}</ThemedText>
          <ThemedText type="smallBold">700 · {SAMPLE}</ThemedText>

          <ThemedText type="small" themeColor="textSecondary" style={styles.sectionLabel}>
            Dấu tiếng Việt (mỗi ký tự phải hiển thị đúng, không có ô vuông)
          </ThemedText>
          <ThemedText type="subtitle">{DIACRITICS}</ThemedText>
          <ThemedText>{DIACRITICS}</ThemedText>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.two,
  },
  sectionLabel: {
    marginTop: Spacing.three,
  },
  w400: {
    fontWeight: 400,
  },
  w600: {
    fontWeight: 600,
  },
});
