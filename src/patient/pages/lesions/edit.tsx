import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import {
  CONTEXT_OPTIONS,
  createEpisode,
  dateToDateText,
  dateToTimeText,
  deleteEpisode,
  getEpisode,
  lesionErrorMessage,
  OTHER_CONTEXT,
  parseDateInput,
  updateEpisode,
  type TimeUnit,
} from '@/patient/api/lesions';
import { BnChip } from '@/patient/components/bn-chip';
import { BnInput } from '@/patient/components/bn-input';
import { ScreenHeader } from '@/patient/components/lesions/screen-header';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

const UNITS: readonly { value: TimeUnit; label: string }[] = [
  { value: 'hour', label: 'Giờ' },
  { value: 'day', label: 'Ngày' },
];

/** P7: create or edit one lesion episode (`?id=` edits, none creates). */
export default function LesionEditScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const episodeId = typeof id === 'string' && id !== '' ? id : null;

  const [loading, setLoading] = useState(episodeId != null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [dateText, setDateText] = useState(() => dateToDateText(new Date()));
  const [timeText, setTimeText] = useState(() => dateToTimeText(new Date()));
  const [context, setContext] = useState<string | null>(null);
  const [otherContext, setOtherContext] = useState('');
  const [medicine, setMedicine] = useState('');
  const [duration, setDuration] = useState('');
  const [unit, setUnit] = useState<TimeUnit>('day');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (episodeId == null) return;
    let active = true;
    getEpisode(episodeId)
      .then((episode) => {
        if (!active) return;
        setName(episode.name);
        if (episode.onsetAt) {
          const onset = new Date(episode.onsetAt);
          if (!Number.isNaN(onset.getTime())) {
            setDateText(dateToDateText(onset));
            setTimeText(dateToTimeText(onset));
          }
        } else {
          setDateText('');
          setTimeText('');
        }
        setContext(episode.occurrenceContext);
        setOtherContext(episode.otherOccurrenceContext ?? '');
        setMedicine(episode.medicationUsedNearOnset ?? '');
        setDuration(episode.medicationDuration ?? '');
        setUnit(episode.timeUnit ?? 'day');
        setDetails(episode.details ?? '');
      })
      .catch((e: unknown) => active && setLoadError(lesionErrorMessage(e, 'Không tải được đợt tổn thương.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [episodeId]);

  async function handleSave() {
    if (name.trim() === '') {
      setError('Hãy nhập tên đợt tổn thương.');
      return;
    }
    let onsetAt: Date | null = null;
    if (dateText.trim() !== '') {
      onsetAt = parseDateInput(dateText, timeText);
      if (!onsetAt) {
        setError('Ngày giờ chưa đúng. Nhập ngày dạng DD/MM/YYYY và giờ dạng HH:mm.');
        return;
      }
      if (onsetAt.getTime() > Date.now()) {
        setError('Thời điểm khởi phát không được ở tương lai.');
        return;
      }
    }
    if (context === OTHER_CONTEXT && otherContext.trim() === '') {
      setError('Hãy mô tả hoàn cảnh khác.');
      return;
    }
    if (duration.trim() !== '' && !/^\d+$/.test(duration.trim())) {
      setError('Thời gian dùng thuốc phải là một số.');
      return;
    }
    setBusy(true);
    setError(null);
    const input = {
      name,
      onsetAt,
      occurrenceContext: context,
      otherOccurrenceContext: context === OTHER_CONTEXT ? otherContext.trim() : null,
      medicationUsedNearOnset: medicine.trim() === '' ? null : medicine.trim(),
      medicationDuration: duration.trim() === '' ? null : duration.trim(),
      timeUnit: duration.trim() === '' ? null : unit,
      details: details.trim() === '' ? null : details.trim(),
    };
    try {
      if (episodeId == null) await createEpisode(input);
      else await updateEpisode(episodeId, input);
      router.back();
    } catch (e) {
      setError(lesionErrorMessage(e, 'Chưa lưu được. Kiểm tra kết nối mạng rồi thử lại.'));
      setBusy(false);
    }
  }

  function confirmDelete() {
    if (episodeId == null) return;
    Alert.alert('Xoá đợt tổn thương?', 'Đợt này sẽ bị xoá và không khôi phục được.', [
      { text: 'Không', style: 'cancel' },
      {
        text: 'Xoá đợt',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          setError(null);
          try {
            await deleteEpisode(episodeId);
            router.dismissTo('/lesions/list');
          } catch (e) {
            setError(lesionErrorMessage(e, 'Chưa xoá được. Kiểm tra kết nối mạng rồi thử lại.'));
            setBusy(false);
          }
        },
      },
    ]);
  }

  // On this Android setup the window does not shrink above the keyboard and nothing scrolls the focused field into view.
  // So the content gets extra bottom room as tall as the keyboard, and the lower fields remember where they sit in the
  // scroll content and scroll there once the keyboard is up.
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const fieldY = useRef<Record<string, number>>({});
  const focusedField = useRef<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', (event) => {
      setKeyboardHeight(event.endCoordinates.height);
      const key = focusedField.current;
      if (key == null) return;
      // Only refs here, so the listener never needs the render's functions.
      setTimeout(() => {
        const y = fieldY.current[key];
        if (y != null) scrollRef.current?.scrollTo({ y: Math.max(0, y - 24), animated: true });
      }, 100);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
      focusedField.current = null;
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  function rememberField(key: string, event: LayoutChangeEvent) {
    fieldY.current[key] = event.nativeEvent.layout.y;
  }

  function focusField(key: string) {
    focusedField.current = key;
    revealField(key);
  }

  function revealField(key: string) {
    setTimeout(() => {
      const y = fieldY.current[key];
      if (y != null) {
        scrollRef.current?.scrollTo({ y: Math.max(0, y - 24), animated: true });
      }
    }, 300);
  }

  return (
    <AuthBackground>
      <ScreenHeader title={episodeId == null ? 'Thêm đợt tổn thương' : 'Sửa đợt tổn thương'} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.content, keyboardHeight > 0 ? { paddingBottom: 32 + keyboardHeight } : null]}
          keyboardShouldPersistTaps="handled">
          {loading ? <ActivityIndicator color={Colors.primary} style={styles.spinner} /> : null}
          {loadError ? (
            <ThemedText themeColor="error" style={styles.small}>
              {loadError}
            </ThemedText>
          ) : null}
          {!loading && !loadError ? (
            <>
              <BnInput label="Tên đợt (bắt buộc)" value={name} onChangeText={setName} maxLength={255} />
              <View style={styles.row}>
                <View style={styles.flex}>
                  <BnInput
                    label="Ngày bắt đầu"
                    placeholder="DD/MM/YYYY"
                    value={dateText}
                    onChangeText={setDateText}
                    keyboardType="numbers-and-punctuation"
                  />
                </View>
                <View style={styles.time}>
                  <BnInput
                    label="Giờ"
                    placeholder="HH:mm"
                    value={timeText}
                    onChangeText={setTimeText}
                    keyboardType="numbers-and-punctuation"
                  />
                </View>
              </View>

              <ThemedText style={styles.label}>Hoàn cảnh xuất hiện</ThemedText>
              <View style={styles.chips}>
                {CONTEXT_OPTIONS.map((option) => (
                  <BnChip
                    key={option.value}
                    label={option.label}
                    selected={context === option.value}
                    onPress={() => setContext(context === option.value ? null : option.value)}
                  />
                ))}
              </View>
              {context === OTHER_CONTEXT ? (
                <View onLayout={(event) => rememberField('other', event)}>
                  <BnInput
                    label="Hoàn cảnh khác"
                    value={otherContext}
                    onChangeText={setOtherContext}
                    maxLength={255}
                    onFocus={() => focusField('other')}
                  />
                </View>
              ) : null}

              <View onLayout={(event) => rememberField('medicine', event)}>
                <BnInput
                  label="Thuốc đã dùng gần lúc bắt đầu"
                  value={medicine}
                  onChangeText={setMedicine}
                  onFocus={() => focusField('medicine')}
                />
              </View>
              <View onLayout={(event) => rememberField('duration', event)}>
                <BnInput
                  label="Đã dùng thuốc trong bao lâu trước khi nổi"
                  value={duration}
                  onChangeText={setDuration}
                  keyboardType="number-pad"
                  onFocus={() => focusField('duration')}
                />
              </View>
              <View style={styles.chips}>
                {UNITS.map((option) => (
                  <BnChip key={option.value} label={option.label} selected={unit === option.value} onPress={() => setUnit(option.value)} />
                ))}
              </View>

              <View onLayout={(event) => rememberField('details', event)}>
                <BnInput
                  label="Ghi chú thêm"
                  value={details}
                  onChangeText={setDetails}
                  multiline
                  textAlignVertical="top"
                  numberOfLines={4}
                  onFocus={() => focusField('details')}
                />
              </View>

              {error ? (
                <ThemedText themeColor="error" style={styles.small}>
                  {error}
                </ThemedText>
              ) : null}
              <Button shape="pill" label="Lưu" loading={busy} onPress={handleSave} />
              {episodeId != null ? (
                <Button shape="pill" variant="destructive" label="Xoá đợt" disabled={busy} onPress={confirmDelete} />
              ) : null}
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  spinner: {
    padding: 24,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  time: {
    width: 110,
  },
  label: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
});
