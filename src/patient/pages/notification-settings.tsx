import { Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  getNotificationSettings,
  REMINDER_TIMES,
  saveNotificationSettings,
  type PatientSettings,
  type ReminderTime,
} from '@/patient/api/home';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ChoiceRow } from '@/patient/components/choice-row';
import { RecordRow } from '@/patient/components/record-row';
import { SettingSwitch } from '@/shared/components/profile/setting-switch';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import { usePatientGate } from '@/patient/logic/session-gate';
import { mockOnlyScreen } from '@/patient/logic/mock-only';

/**
 * BN-67: reminders for the diary and the visit, news from the doctor, and the safety alerts that cannot be turned off.
 * Each change is stored at once (mock). The design only draws the reminder time as a chip; tapping it opens a short list of
 * times (ASSUMPTION: the choices are the agent's), and the time row is hidden while the diary reminder is off (also assumed).
 */
function NotificationSettingsScreen() {
  const gate = usePatientGate();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [settings, setSettings] = useState<PatientSettings | null>(null);
  const [failed, setFailed] = useState(false);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    let active = true;
    getNotificationSettings()
      .then((loaded) => active && setSettings(loaded))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  if (gate === 'checking') {
    return null;
  }
  if (gate === 'denied') {
    return <Redirect href="/welcome" />;
  }

  function change(patch: Partial<Pick<PatientSettings, 'diaryReminder' | 'reminderTime' | 'visitReminder' | 'doctorNews'>>) {
    if (!settings) {
      return;
    }
    const before = settings;
    setSettings({ ...settings, ...patch });
    setFailed(false);
    // A failed save puts the switch back, so the screen never shows a setting that was not stored.
    saveNotificationSettings(patch).catch(() => {
      setSettings(before);
      setFailed(true);
    });
  }

  function chooseTime(time: ReminderTime) {
    setPicking(false);
    change({ reminderTime: time });
  }

  return (
    <AuthBackground>
      <View style={[styles.header, { marginTop: insets.top }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.back()} style={styles.back}>
          <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
        </Pressable>
        <ThemedText accessibilityRole="header" style={styles.headerTitle}>
          Cài đặt thông báo
        </ThemedText>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {failed ? (
          <ThemedText themeColor="error" style={styles.failed}>
            Chưa lưu được. Kiểm tra kết nối mạng rồi thử lại.
          </ThemedText>
        ) : null}
        {settings ? (
          <View>
            <RecordRow
              icon="LineChartOutlined"
              tile={{ background: Colors.peachSoft, ink: Colors.peachInk }}
              title="Nhắc điền UAS7 / AAS7"
              subtitle="Mỗi tối"
              trailing={
                <SettingSwitch
                  accessibilityLabel="Nhắc điền UAS7 / AAS7"
                  checked={settings.diaryReminder}
                  onChange={(diaryReminder) => change({ diaryReminder })}
                />
              }
            />
            {settings.diaryReminder ? (
              <View style={styles.timeRow}>
                <ThemedText themeColor="textSecondary" style={styles.timeLabel}>
                  Giờ nhắc
                </ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Giờ nhắc ${settings.reminderTime}`}
                  onPress={() => setPicking(true)}
                  style={styles.timeChip}>
                  <AntIcon name="ClockCircleOutlined" size={14} color={Colors.primary} />
                  <ThemedText themeColor="primary" style={styles.timeText}>
                    {settings.reminderTime}
                  </ThemedText>
                </Pressable>
              </View>
            ) : null}
            <RecordRow
              icon="CalendarOutlined"
              tile={{ background: Colors.successSoft, ink: Colors.success }}
              title="Nhắc trước ngày tái khám"
              subtitle="Trước 2 ngày"
              trailing={
                <SettingSwitch
                  accessibilityLabel="Nhắc trước ngày tái khám"
                  checked={settings.visitReminder}
                  onChange={(visitReminder) => change({ visitReminder })}
                />
              }
            />
            <RecordRow
              icon="MessageOutlined"
              tile={{ background: Colors.primarySoft, ink: Colors.primary }}
              title="Tin từ bác sĩ"
              trailing={
                <SettingSwitch
                  accessibilityLabel="Tin từ bác sĩ"
                  checked={settings.doctorNews}
                  onChange={(doctorNews) => change({ doctorNews })}
                />
              }
            />
            <RecordRow
              icon="WarningOutlined"
              tile={{ background: Colors.errorSoft, ink: Colors.error }}
              title="Cảnh báo an toàn"
              subtitle="Không thể tắt"
              trailing={
                <ThemedText themeColor="inkTertiary" style={styles.always}>
                  Luôn bật
                </ThemedText>
              }
            />
          </View>
        ) : null}
        <View style={styles.note}>
          <View style={styles.noteIcon}>
            <AntIcon name="InfoCircleFilled" size={16} color={Colors.primary} />
          </View>
          <ThemedText style={styles.noteText}>
            Thông báo đẩy có thể bị chậm. Mọi nhắc nhở vẫn có trong tab Thông báo.
          </ThemedText>
        </View>
      </ScrollView>

      <Modal visible={picking} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setPicking(false)}>
        <View style={styles.mask}>
          <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: 12 + Math.max(insets.bottom, 16) }]}>
            <View style={styles.handle} />
            <ThemedText accessibilityRole="header" style={styles.sheetTitle}>
              Giờ nhắc
            </ThemedText>
            <View accessibilityRole="radiogroup" style={styles.options}>
              {REMINDER_TIMES.map((time) => (
                <ChoiceRow key={time} label={time} selected={settings?.reminderTime === time} onPress={() => chooseTime(time)} />
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 8,
    paddingRight: 16,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
  content: {
    gap: 20,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  failed: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  timeRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 48,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  timeLabel: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  timeChip: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
  },
  timeText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  always: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  noteIcon: {
    paddingTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  mask: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: Colors.worklistConflictMask,
  },
  sheet: {
    gap: 14,
    paddingTop: 28,
    paddingHorizontal: 24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Colors.background,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginTop: -14,
    borderRadius: 2,
    backgroundColor: Colors.tagDefaultBorder,
  },
  sheetTitle: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
  options: {
    gap: 8,
  },
});

export default mockOnlyScreen(NotificationSettingsScreen, 'Cài đặt thông báo');
