import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/shared/api/client';
import {
  getNotificationSettings,
  ProfileApiError,
  setNotificationSetting,
  type NotificationSetting,
} from '@/doctor/api/profile';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ProfileError, ProfileLoading } from '@/doctor/components/profile/profile-states';
import { SettingRow } from '@/doctor/components/profile/setting-row';
import { SystemOffCard } from '@/doctor/components/profile/system-off-card';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type LoadState = { kind: 'loading' } | { kind: 'ready' } | { kind: 'error'; error: unknown };

/**
 * BS-62: notification settings. A switch changes at once and is put back if the request fails. The two locked switches
 * (urgent alerts, hide patient name) are fixed by hospital policy.
 */
export default function NotificationSettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [settings, setSettings] = useState<NotificationSetting[]>([]);
  const [notice, setNotice] = useState<ResetNotice | null>(null);
  // Switches with a request in flight: a second press on the same switch is ignored until the answer comes back.
  const pending = useRef(new Set<string>());

  const load = useCallback(() => {
    let active = true;
    getNotificationSettings()
      .then((result) => {
        if (active) {
          setSettings(result);
          setState({ kind: 'ready' });
        }
      })
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => load(), [load]);

  function handleRetry() {
    setState({ kind: 'loading' });
    load();
  }

  async function handleToggle(id: string, on: boolean) {
    const before = settings.find((setting) => setting.id === id)?.on;
    if (before === undefined || pending.current.has(id)) {
      return;
    }
    pending.current.add(id);
    setNotice(null);
    setSettings((list) => list.map((setting) => (setting.id === id ? { ...setting, on } : setting)));
    try {
      await setNotificationSetting(id, on);
    } catch (error) {
      setSettings((list) => list.map((setting) => (setting.id === id ? { ...setting, on: before } : setting)));
      setNotice(resetNotice(error, 'Không đổi được cài đặt'));
    } finally {
      pending.current.delete(id);
    }
  }

  async function handleOpenSettings() {
    try {
      await Linking.openSettings();
    } catch {
      // The phone settings could not be opened: nothing else to do here.
    }
  }

  const types = settings.filter((setting) => setting.group === 'types');
  const privacy = settings.filter((setting) => setting.group === 'privacy');

  return (
    <AuthBackground>
      <View style={{ paddingTop: insets.top }}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            onPress={() => router.back()}
            style={styles.back}>
            <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
          </Pressable>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Cài đặt thông báo
          </ThemedText>
        </View>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        {state.kind === 'loading' ? <ProfileLoading /> : null}

        {state.kind === 'error' ? (
          <ProfileError
            title="Không tải được cài đặt"
            status={state.error instanceof ApiError ? state.error.status : undefined}
            traceId={state.error instanceof ProfileApiError ? state.error.traceId : undefined}
            onRetry={handleRetry}
          />
        ) : null}

        {state.kind === 'ready' ? (
          <>
            <SystemOffCard onOpenSettings={handleOpenSettings} />
            {notice ? (
              <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} />
            ) : null}

            <ThemedText themeColor="inkTertiary" style={styles.section}>
              LOẠI THÔNG BÁO
            </ThemedText>
            <View style={styles.list}>
              {types.map((setting, index) => (
                <SettingRow
                  key={setting.id}
                  title={setting.title}
                  subtitle={setting.subtitle}
                  checked={setting.on}
                  locked={setting.locked}
                  divider={index < types.length - 1}
                  onChange={(on) => handleToggle(setting.id, on)}
                />
              ))}
            </View>

            <ThemedText themeColor="inkTertiary" style={styles.section}>
              RIÊNG TƯ
            </ThemedText>
            <View style={styles.list}>
              {privacy.map((setting) => (
                <SettingRow
                  key={setting.id}
                  title={setting.title}
                  subtitle={setting.subtitle}
                  checked={setting.on}
                  locked={setting.locked}
                  onChange={(on) => handleToggle(setting.id, on)}
                />
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
  content: {
    gap: 16,
    paddingTop: 4,
    paddingHorizontal: 24,
  },
  section: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  // The design pulls each list 8 px up under its label.
  list: {
    marginTop: -8,
  },
});
