import { Modal, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { PillButton } from '@/patient/components/pill-button';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type AnaphylaxisSheetProps = {
  visible: boolean;
  onCall: () => void;
  onDismiss: () => void;
};

/** BN-02: the popup that stops the declaration when a red-flag sign is ticked and offers the emergency call. */
export function AnaphylaxisSheet({ visible, onCall, onDismiss }: AnaphylaxisSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onDismiss}>
      <View style={styles.mask}>
        <View accessibilityViewIsModal style={styles.card}>
          <View style={styles.head}>
            <View pointerEvents="none" style={styles.headCircle} />
            <View style={styles.ring}>
              <View style={styles.icon}>
                <AntIcon name="WarningFilled" size={32} color={Colors.error} />
              </View>
            </View>
            <ThemedText accessibilityRole="header" themeColor="onPrimary" style={styles.title}>
              NGUY CƠ PHẢN VỆ
            </ThemedText>
          </View>
          <View style={styles.body}>
            <ThemedText style={styles.text}>
              Đến ngay cơ sở y tế gần nhất hoặc dùng Adrenalin nếu có sẵn.{' '}
              <ThemedText style={[styles.text, styles.strong]}>Không tiếp tục khai báo trong app.</ThemedText>
            </ThemedText>
            <ThemedText style={styles.question}>Bạn có muốn gọi cấp cứu ngay bây giờ không?</ThemedText>
            <PillButton
              tone="danger"
              label="GỌI HOTLINE CẤP CỨU"
              icon={<AntIcon name="PhoneFilled" size={16} color={Colors.onPrimary} />}
              onPress={onCall}
            />
            <PillButton tone="ghost" label="Tôi đã có người hỗ trợ" onPress={onDismiss} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  mask: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: Colors.worklistConflictMask,
  },
  card: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: 28,
    backgroundColor: Colors.background,
  },
  head: {
    alignItems: 'center',
    gap: 10,
    overflow: 'hidden',
    paddingTop: 24,
    paddingHorizontal: 24,
    paddingBottom: 20,
    backgroundColor: Colors.error,
  },
  headCircle: {
    position: 'absolute',
    right: -30,
    top: -30,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: Colors.onDangerFaint,
  },
  // Design: a 64 px white disc with a 10 px ring of white at 18 %.
  ring: {
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 42,
    backgroundColor: Colors.worklistHeroRing,
  },
  icon: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 32,
    backgroundColor: Colors.background,
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 700,
    letterSpacing: 0.5,
  },
  body: {
    gap: 14,
    paddingTop: 20,
    paddingHorizontal: 22,
    paddingBottom: 22,
  },
  text: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  strong: {
    fontWeight: 600,
  },
  question: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
});
