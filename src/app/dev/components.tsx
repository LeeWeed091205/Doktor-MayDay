import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { AlertBanner } from '@/shared/components/ui/alert-banner';
import { Button, type ButtonSize, type ButtonVariant } from '@/shared/components/ui/button';
import { FilterChip } from '@/shared/components/ui/filter-chip';
import { StatusBadge, type StatusTone } from '@/shared/components/ui/status-badge';
import { TextField } from '@/shared/components/ui/text-field';
import { Spacing } from '@/shared/constants/theme';

const VARIANTS: ButtonVariant[] = ['primary', 'secondary', 'destructive'];
const SIZES: ButtonSize[] = ['cta', 'default'];
const TONES: StatusTone[] = ['neutral', 'info', 'success', 'warning', 'error'];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

/** Dev-only screen that renders every shared component in every state. Not part of the product. */
export default function ComponentsDevScreen() {
  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Component dùng chung</ThemedText>

          <Section title="Button: 3 variant × 2 size × bình thường / loading / disabled">
            {VARIANTS.map((variant) =>
              SIZES.map((size) => (
                <View key={`${variant}-${size}`} style={styles.group}>
                  <Button label={`${variant} · ${size}`} variant={variant} size={size} />
                  <Button label={`${variant} · ${size} · loading`} variant={variant} size={size} loading />
                  <Button label={`${variant} · ${size} · disabled`} variant={variant} size={size} disabled />
                </View>
              ))
            )}
          </Section>

          <Section title="TextField: rỗng / có giá trị / có gợi ý / có lỗi">
            <TextField label="Số điện thoại" placeholder="Nhập số điện thoại" />
            <TextField label="Họ và tên" defaultValue="Đặng Thị Hồng Nhung" />
            <TextField label="Mã bệnh nhân" defaultValue="BN-0042" hint="Mã gồm chữ BN và 4 chữ số." />
            <TextField label="Số điện thoại" defaultValue="0912" error="Số điện thoại cần đủ 10 số." />
          </Section>

          <Section title="FilterChip: chưa chọn / đã chọn">
            <View style={styles.row}>
              <FilterChip label="Tất cả" selected />
              <FilterChip label="Chờ nhận" />
              <FilterChip label="Đang xử lý" />
            </View>
          </Section>

          <Section title="StatusBadge: 5 tone">
            <View style={styles.row}>
              {TONES.map((tone) => (
                <StatusBadge key={tone} label={tone} tone={tone} />
              ))}
            </View>
          </Section>

          <Section title="AlertBanner: cấp 1 (cam), cấp 2 (đỏ nhạt), cấp 3 (dải đỏ đặc)">
            <AlertBanner level={1} title="Không có kết nối mạng" />
            <AlertBanner
              level={1}
              title="Đang chờ đồng bộ"
              message="Thay đổi của bạn sẽ được gửi khi có mạng trở lại."
            />
            <AlertBanner
              level={2}
              title="Không tải được danh sách"
              message="Kết nối bị gián đoạn. Kiểm tra mạng rồi thử lại."
              actionLabel="Thử lại"
              onAction={() => undefined}
            />
            <AlertBanner level={3} title="Cảnh báo khẩn" actionLabel="Xem" onAction={() => undefined} />
          </Section>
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
    gap: Spacing.four,
  },
  section: {
    gap: Spacing.two,
  },
  group: {
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
});
