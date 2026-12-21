import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { searchPatients, type PatientSearchMode, type PatientSummary } from '@/doctor/api/patients';
import { resetNotice } from '@/shared/auth/reset-error';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { DuplicateNameBanner } from '@/doctor/components/patients/duplicate-name-banner';
import { NotFoundState } from '@/doctor/components/patients/not-found-state';
import { patientHref } from '@/doctor/components/patients/patient-href';
import { PatientInput } from '@/doctor/components/patients/patient-input';
import { PatientResultCard } from '@/doctor/components/patients/patient-result-card';
import { SearchModeToggle } from '@/doctor/components/patients/search-mode-toggle';
import { normalizePhone } from '@/shared/components/patients/validate';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { searchKey } from '@/doctor/components/worklist/format';
import { FontFamily, Colors } from '@/shared/constants/theme';

const SEARCH_DELAY_MS = 250;
const MIN_PHONE_DIGITS = 3;

type SearchState =
  | { kind: 'loading' }
  | { kind: 'ready'; query: string; mode: PatientSearchMode; items: PatientSummary[] }
  | { kind: 'error'; error: unknown };

/** Size of the biggest group of results that share one name (1 when every name is different). */
function duplicateNameCount(items: PatientSummary[]): number {
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = searchKey(item.name);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Math.max(0, ...counts.values());
}

/** Tab "Bệnh nhân": search (BS-20) and the "not found" state (BS-21). */
export default function PatientsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<PatientSearchMode>('name');
  const [state, setState] = useState<SearchState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [openError, setOpenError] = useState<unknown>();
  // One lookup at a time: a second tap would push a second screen.
  const opening = useRef(false);

  const trimmed = query.trim();
  const tooShort = mode === 'phone' && normalizePhone(trimmed).length < MIN_PHONE_DIGITS;
  const searching = trimmed !== '' && !tooShort;

  useEffect(() => {
    if (!searching) {
      return undefined;
    }
    let active = true;
    // Typing fires one search per pause, and the previous results stay on screen until the new ones arrive.
    const timer = setTimeout(() => {
      setState((current) => (current.kind === 'ready' ? current : { kind: 'loading' }));
      searchPatients(trimmed, mode)
        .then((result) => active && setState({ kind: 'ready', query: trimmed, mode, items: result.items }))
        .catch((error: unknown) => active && setState({ kind: 'error', error }));
    }, SEARCH_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searching, trimmed, mode, attempt]);

  function handleRetry() {
    setState({ kind: 'loading' });
    setAttempt((value) => value + 1);
  }

  async function openPatient(patient: PatientSummary) {
    if (opening.current) return;
    opening.current = true;
    setOpenError(undefined);
    try {
      router.push(await patientHref(patient.id, patient.name));
    } catch (error) {
      setOpenError(error);
    } finally {
      opening.current = false;
    }
  }

  const showNotFound = searching && state.kind === 'ready' && state.items.length === 0;

  return (
    <AuthBackground>
      {/* Expo docs (keyboard-handling): on Android the app is edge-to-edge, so the window does not resize for the keyboard; set `behavior` on both platforms. */}
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Bệnh nhân
          </ThemedText>

          <PatientInput
            accessibilityLabel="Tìm bệnh nhân"
            prefixIcon="SearchOutlined"
            placeholder={mode === 'name' ? 'Nhập họ tên' : 'Nhập số điện thoại'}
            value={query}
            onChangeText={setQuery}
            active={trimmed !== ''}
            autoCapitalize={mode === 'name' ? 'words' : 'none'}
            autoCorrect={false}
            keyboardType={mode === 'phone' ? 'phone-pad' : 'default'}
            returnKeyType="search"
            suffixIcon={query ? 'CloseCircleFilled' : undefined}
            suffixLabel="Xoá nội dung tìm kiếm"
            onSuffixPress={() => setQuery('')}
          />
          <SearchModeToggle value={mode} onChange={setMode} />

          {/* Copy of the two hints is drafted by the agent: the design has no state without a query. Needs designer sign-off. */}
          {trimmed === '' ? (
            <ThemedText themeColor="inkSecondary" style={styles.hint}>
              Nhập họ tên hoặc số điện thoại để tìm bệnh nhân.
            </ThemedText>
          ) : null}
          {trimmed !== '' && tooShort ? (
            <ThemedText themeColor="inkSecondary" style={styles.hint}>
              Nhập ít nhất {MIN_PHONE_DIGITS} số để tìm theo số điện thoại.
            </ThemedText>
          ) : null}

          {searching && state.kind === 'loading' ? (
            <View style={styles.centered}>
              <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tìm bệnh nhân" />
            </View>
          ) : null}

          {searching && state.kind === 'error' ? (
            <View style={styles.errorBox}>
              {/* Copy drafted by the agent: the design has no search-error state. Needs designer sign-off. */}
              <AuthNoticeCard
                tone="error"
                icon="CloseCircleFilled"
                {...resetNotice(state.error, 'Không tìm được bệnh nhân')}
              />
              <Button label="Thử lại" shape="pill" onPress={handleRetry} />
            </View>
          ) : null}

          {openError ? (
            <AuthNoticeCard tone="error" icon="CloseCircleFilled" {...resetNotice(openError, 'Không mở được hồ sơ')} />
          ) : null}

          {searching && state.kind === 'ready' && state.items.length > 0 ? (
            <>
              <ThemedText themeColor="inkSecondary" style={styles.count}>
                {state.items.length} kết quả cho “{state.query}”
              </ThemedText>
              {duplicateNameCount(state.items) >= 2 ? <DuplicateNameBanner count={duplicateNameCount(state.items)} /> : null}
              <View style={styles.results}>
                {state.items.map((patient) => (
                  <PatientResultCard
                    key={patient.id}
                    patient={patient}
                    onPress={() => void openPatient(patient)}
                  />
                ))}
              </View>
            </>
          ) : null}

          {showNotFound && state.kind === 'ready' ? <NotFoundState query={state.query} mode={state.mode} /> : null}
        </ScrollView>

        {showNotFound ? (
          // No fill: the page gradient shows through (a white bar clashed with it on BS-11). The tab bar sits below.
          <View style={styles.bottomBar}>
            <Button
              label="Tiếp nhận bệnh nhân mới"
              size="cta"
              shape="pill"
              elevated
              onPress={() => router.push('/patient/new')}
            />
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 16,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  title: {
    fontFamily: FontFamily.heading,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: 700,
  },
  hint: {
    fontSize: 14,
    lineHeight: 22,
  },
  centered: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  errorBox: {
    gap: 12,
  },
  count: {
    fontSize: 14,
    lineHeight: 22,
  },
  results: {
    gap: 12,
  },
  bottomBar: {
    paddingTop: 12,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
});
