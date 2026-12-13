import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getDiaryWeek, isNoChronicRecordError, NO_CHRONIC_RECORD_MESSAGE, saveDiaryDay, type DiaryWeek } from '@/patient/api/home';
import { ApiError } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { PatientDiaryIllustration } from '@/patient/components/illustrations/patient-diary';
import { DayStrip } from '@/patient/components/day-strip';
import { IntakeHeader } from '@/patient/components/intake-header';
import { ChipGrid, ScoreChoiceRow } from '@/patient/components/score-choice';
import { RecordTag } from '@/shared/components/records/record-tag';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import {
  DAY_KEYS,
  DAY_NAMES,
  ITCH_OPTIONS,
  PAPULE_OPTIONS,
  type DayKey,
  type Rating,
} from '@/patient/logic/uas7';

function isDayKey(value: unknown): value is DayKey {
  return typeof value === 'string' && (DAY_KEYS as readonly string[]).includes(value);
}

/**
 * BN-61: one day of the UAS7 diary, wheal count and itch. Opens on today; "Điền bù" on BN-62 opens it on a missed day. The score
 * of the week is the backend's, so this screen only sends the two answers.
 */
export default function DiaryDayScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ day?: string }>();
  const [week, setWeek] = useState<DiaryWeek | null>(null);
  const [papules, setPapules] = useState<Rating | undefined>();
  const [itch, setItch] = useState<Rating | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [noRecord, setNoRecord] = useState(false);
  /** The backend's own Vietnamese message when it refused the save; null for a network failure. */
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getDiaryWeek()
      .then((loaded) => {
        if (!active) {
          return;
        }
        setWeek(loaded);
        const key = isDayKey(params.day) ? params.day : DAY_KEYS[loaded.todayIndex];
        const existing = loaded.entries[key];
        setPapules(existing?.papules);
        setItch(existing?.itch);
      })
      .catch((reason: unknown) => {
        if (!active) {
          return;
        }
        if (isNoChronicRecordError(reason)) {
          setNoRecord(true);
        } else {
          setError(true);
        }
      });
    return () => {
      active = false;
    };
  }, [params.day]);

  if (!week) {
    return (
      <AuthBackground>
        {noRecord ? <ThemedText style={styles.state}>{NO_CHRONIC_RECORD_MESSAGE}</ThemedText> : null}
        {error ? <ThemedText style={styles.state}>Không tải được dữ liệu</ThemedText> : null}
      </AuthBackground>
    );
  }

  const key = isDayKey(params.day) ? params.day : DAY_KEYS[week.todayIndex];
  const index = DAY_KEYS.indexOf(key);
  const isToday = index === week.todayIndex;
  const saved = week.entries[key] !== undefined;
  // ASSUMPTION: the design only draws today; for a day filled in late the question names the weekday instead of "hôm nay".
  const when = isToday ? 'hôm nay' : `ngày ${DAY_NAMES[key]}`;

  async function handleSave() {
    if (papules === undefined || itch === undefined) {
      return;
    }
    setBusy(true);
    setError(false);
    try {
      await saveDiaryDay(key, { papules, itch });
      router.dismissTo('/diary');
    } catch (reason) {
      setSaveError(reason instanceof ApiError && reason.status != null ? reason.message : null);
      setError(true);
      setBusy(false);
    }
  }

  return (
    <AuthBackground>
      <IntakeHeader
        step={`PHỤ LỤC A · UAS7 · NGÀY ${index + 1}/7`}
        progress={(index + 1) / 7}
        illustration={<PatientDiaryIllustration size={66} />}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <DayStrip entries={week.entries} todayIndex={week.todayIndex} selectedIndex={index} />
        <View style={styles.block}>
          {saved ? <RecordTag label="Đã có trên app" tone="green" /> : null}
          <ThemedText accessibilityRole="header" style={styles.title}>
            {isToday ? 'Hôm nay' : `Ngày ${DAY_NAMES[key]}`} bạn có bao nhiêu sẩn phù?
          </ThemedText>
        </View>
        <View accessibilityRole="radiogroup" style={styles.options}>
          {PAPULE_OPTIONS.map((option) => (
            <ScoreChoiceRow
              key={option.value}
              label={option.label}
              points={option.value}
              selected={papules === option.value}
              onPress={() => setPapules(option.value)}
            />
          ))}
        </View>
        <ThemedText accessibilityRole="header" style={styles.title}>
          Mức độ ngứa {when}
        </ThemedText>
        <ChipGrid
          accessibilityLabel={`Mức độ ngứa ${when}`}
          options={ITCH_OPTIONS}
          value={itch}
          onChange={setItch}
        />
        {error ? (
          <ThemedText themeColor="error" style={styles.errorText}>
            {saveError ?? 'Chưa lưu được. Kiểm tra kết nối mạng rồi thử lại.'}
          </ThemedText>
        ) : null}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button
          shape="pill"
          elevated
          label={`Lưu ngày ${key}`}
          loading={busy}
          disabled={papules === undefined || itch === undefined}
          onPress={handleSave}
        />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  state: {
    padding: 24,
    textAlign: 'center',
  },
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  block: {
    gap: 6,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  options: {
    gap: 8,
  },
  errorText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
