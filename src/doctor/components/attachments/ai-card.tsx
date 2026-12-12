import { StyleSheet, View } from 'react-native';

import { AiAssistantIllustration } from '@/shared/components/attachments/illustrations/ai-assistant';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

/**
 * "Gợi ý từ AI" of BS-40. The suggestion is the design's sample text and the two links are display only: there is no AI
 * service behind it and the design draws no state after a link is pressed.
 */
export function AiCard() {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.art}>
          <AiAssistantIllustration size={40} />
        </View>
        <ThemedText style={styles.title}>Gợi ý từ AI</ThemedText>
        <View style={styles.tag}>
          <ThemedText style={styles.tagText}>Chỉ tham khảo</ThemedText>
        </View>
      </View>
      <ThemedText style={styles.suggestion}>Sẩn phù · độ tin cậy 82%</ThemedText>
      <ThemedText themeColor="inkSecondary" style={styles.disclaimer}>
        Không dùng thay chẩn đoán của bác sĩ. Nếu AI lỗi hoặc quá thời gian, ảnh vẫn được lưu bình thường.
      </ThemedText>
      <View style={styles.links}>
        <View accessible accessibilityRole="button" accessibilityLabel="Đồng ý" style={styles.link}>
          <ThemedText themeColor="primary" style={styles.linkText}>
            Đồng ý
          </ThemedText>
        </View>
        <View accessible accessibilityRole="button" accessibilityLabel="Ghi nhận thủ công" style={styles.link}>
          <ThemedText themeColor="primary" style={styles.linkText}>
            Ghi nhận thủ công
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    backgroundColor: Colors.primarySoft,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  // The design pulls the picture 6 px out of the row so it does not make the row taller.
  art: {
    marginVertical: -6,
  },
  title: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  tag: {
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    justifyContent: 'center',
    backgroundColor: Colors.fillQuaternary,
  },
  tagText: {
    fontSize: 12,
    lineHeight: 20,
  },
  suggestion: {
    fontSize: 15,
    lineHeight: 22,
  },
  disclaimer: {
    fontSize: 13,
    lineHeight: 19,
  },
  links: {
    flexDirection: 'row',
    gap: 16,
  },
  link: {
    minHeight: 32,
    justifyContent: 'center',
  },
  linkText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
});
