import { Redirect, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MAX_OTP_REQUESTS, MOCK_OFFLINE_PHONE, MOCK_PATIENT_OTP } from '@/patient/api/auth';
import { setRecordsScenario } from '@/patient/api/home';
import { setUploadScenario } from '@/patient/api/intake';
import { MOCK_PRE_VISIT_EXAMS } from '@/patient/api/pre-visit-report';
import { setRecordSaveScenario } from '@/patient/api/record';
import { Routes } from '@/routes';
import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { Button } from '@/shared/components/ui/button';
import { Spacing } from '@/shared/constants/theme';

/** Dev-only entry to the patient screens and their mock scenarios. Not part of the product. */
export default function PatientDevScreen() {
  const router = useRouter();

  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Màn bệnh nhân</ThemedText>

          <View style={styles.group}>
            <Button label="Màn chào (BN-00)" variant="secondary" onPress={() => router.push('/welcome')} />
            <Button label="Sàng lọc (BN-01, 02, 04)" variant="secondary" onPress={() => router.push('/screening')} />
            <Button label="Đang gọi cấp cứu (BN-03)" variant="secondary" onPress={() => router.push('/emergency')} />
            <Button label="Đăng nhập SĐT (BN-05)" variant="secondary" onPress={() => router.push('/phone-login')} />
            <Button label="Phiên hết hạn (BN-07)" variant="secondary" onPress={() => router.push('/patient-expired')} />
            <Button label="Không có quyền (BN-08)" variant="secondary" onPress={() => router.push('/access-denied')} />
            <Button label="Trang Hôm nay giữ chỗ" variant="secondary" onPress={() => router.push('/today')} />
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Kịch bản mock đăng nhập bệnh nhân
            </ThemedText>
            <ThemedText type="small">Mã OTP đúng: {MOCK_PATIENT_OTP} (mã khác báo sai)</ThemedText>
            <ThemedText type="small">Mất mạng khi gửi mã: số {MOCK_OFFLINE_PHONE}</ThemedText>
            <ThemedText type="small">Giới hạn gửi mã: quá {MAX_OTP_REQUESTS} lần liên tiếp thì báo giới hạn</ThemedText>
            <ThemedText type="small">BN-04 (mất mạng) hiện khi tắt mạng thiết bị ở màn sàng lọc</ThemedText>
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Tab Hồ sơ (cần đăng nhập OTP trước): chọn trạng thái rồi mở lại tab
            </ThemedText>
            <Button label="Có dữ liệu (BN-64)" variant="secondary" onPress={() => setRecordsScenario('data')} />
            <Button label="Trống (BN-70)" variant="secondary" onPress={() => setRecordsScenario('empty')} />
            <Button label="Lỗi tải (BN-71)" variant="secondary" onPress={() => setRecordsScenario('error')} />
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Lưu câu trả lời bệnh án (BN-A*, BN-B*)
            </ThemedText>
            <Button label="Lưu lỗi" variant="secondary" onPress={() => setRecordSaveScenario('fail')} />
            <Button label="Lưu bình thường" variant="secondary" onPress={() => setRecordSaveScenario('ok')} />
            {/* The next save of the drug cards (B.6) comes back as a conflict, once. */}
            <Button label="Xung đột (BN-75)" variant="secondary" onPress={() => setRecordSaveScenario('conflict')} />
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Báo cáo trước tái khám (7.4, mock; cần đăng nhập OTP trước)
            </ThemedText>
            <Button
              label="Chưa gửi"
              variant="secondary"
              onPress={() => router.push(Routes.patient.myPreVisitReport('1', MOCK_PRE_VISIT_EXAMS.notSent))}
            />
            <Button
              label="Đã gửi, còn sửa được"
              variant="secondary"
              onPress={() => router.push(Routes.patient.myPreVisitReport('1', MOCK_PRE_VISIT_EXAMS.sent))}
            />
            <Button
              label="Đã khoá"
              variant="secondary"
              onPress={() => router.push(Routes.patient.myPreVisitReport('1', MOCK_PRE_VISIT_EXAMS.locked))}
            />
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Tải ảnh ở BN-14 (chọn trước khi thêm ảnh)
            </ThemedText>
            <Button label="Tải ảnh lỗi (BN-73)" variant="secondary" onPress={() => setUploadScenario('fail')} />
            <Button label="Tải ảnh bình thường" variant="secondary" onPress={() => setUploadScenario('ok')} />
          </View>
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
  group: {
    gap: Spacing.two,
  },
});
