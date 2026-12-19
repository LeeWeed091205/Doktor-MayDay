import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { UasDay } from '@/doctor/api/patients';
import { updateDailyScore } from '@/doctor/api/uas7';
import { ChoiceGroup } from '@/doctor/components/records/choice-group';
import { formatDate } from '@/doctor/components/worklist/format';
import { ApiError } from '@/shared/api/client';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

const SCORES = ['0', '1', '2', '3'].map((value) => ({ value, label: value }));

type UasDaysProps = {
  days: UasDay[];
  /** A closed record: the days show but cannot be changed. */
  readOnly: boolean;
  /** A day was saved: the panel keeps the new scores so the week totals and the chart follow. */
  onSaved: (id: string, scores: { iss: number; hss: number }) => void;
};

/**
 * The scored days of a UAS7 week, each with its itch (ISS) and wheals (HSS) from 0 to 3. "Sửa" opens the two scores of a
 * day as choices with "Lưu" (`PUT /uas7-scores/{id}`): the doctor corrects what the patient noted.
 */
export function UasDays({ days, readOnly, onSaved }: UasDaysProps) {
  const [editing, setEditing] = useState<string>();
  const [iss, setIss] = useState('0');
  const [hss, setHss] = useState('0');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  function edit(day: UasDay) {
    setEditing(day.id);
    setIss(String(day.iss));
    setHss(String(day.hss));
    setError(undefined);
  }

  async function save(day: UasDay) {
    setSaving(true);
    setError(undefined);
    try {
      const scores = { iss: Number(iss), hss: Number(hss) };
      await updateDailyScore(day.id, scores);
      onSaved(day.id, scores);
      setEditing(undefined);
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : 'Không lưu được điểm. Thử lại.');
    } finally {
      setSaving(false);
    }
  }

  if (days.length === 0) {
    return (
      <ThemedText themeColor="inkTertiary" style={styles.empty}>
        Tuần này chưa có điểm từng ngày.
      </ThemedText>
    );
  }

  return (
    <View style={styles.list}>
      {days.map((day) => (
        <View key={day.id} style={styles.day}>
          <View style={styles.dayHead}>
            <ThemedText style={styles.date}>{formatDate(day.date)}</ThemedText>
            <ThemedText themeColor="inkSecondary" style={styles.scores}>
              Ngứa {day.iss} · Sẩn phù {day.hss} · UAS {day.iss + day.hss}
            </ThemedText>
            {readOnly || editing === day.id ? null : (
              <Pressable accessibilityRole="button" accessibilityLabel={`Sửa điểm ngày ${formatDate(day.date)}`} onPress={() => edit(day)} hitSlop={8}>
                <ThemedText themeColor="primary" style={styles.edit}>
                  Sửa
                </ThemedText>
              </Pressable>
            )}
          </View>
          {editing === day.id ? (
            <View style={styles.editor}>
              <ThemedText style={styles.label}>Ngứa (ISS)</ThemedText>
              <ChoiceGroup options={SCORES} value={iss} onChange={setIss} accessibilityLabel="Điểm ngứa ISS" />
              <ThemedText style={styles.label}>Sẩn phù (HSS)</ThemedText>
              <ChoiceGroup options={SCORES} value={hss} onChange={setHss} accessibilityLabel="Điểm sẩn phù HSS" />
              {error ? (
                <ThemedText themeColor="error" accessibilityLiveRegion="polite" style={styles.error}>
                  {error}
                </ThemedText>
              ) : null}
              <View style={styles.actions}>
                <View style={styles.action}>
                  <Button label="Huỷ" variant="secondary" disabled={saving} onPress={() => setEditing(undefined)} />
                </View>
                <View style={styles.action}>
                  <Button label="Lưu" loading={saving} disabled={saving} onPress={() => void save(day)} />
                </View>
              </View>
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8, paddingTop: 4 },
  empty: { fontSize: 13, lineHeight: 20 },
  day: {
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: Colors.background,
  },
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  date: { fontSize: 14, lineHeight: 20, fontWeight: 600 },
  scores: { flex: 1, fontSize: 13, lineHeight: 20 },
  edit: { fontSize: 14, lineHeight: 20, fontWeight: 600 },
  editor: { gap: 8 },
  label: { fontSize: 13, lineHeight: 20, fontWeight: 600 },
  error: { fontSize: 13, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 10 },
  action: { flex: 1 },
});
