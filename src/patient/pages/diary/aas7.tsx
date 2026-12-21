import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AAS_PERIODS, getAasDiary, saveAasDay, type AasDiary, type AasScale } from '@/patient/api/aas7';
import { useLoad } from '@/patient/logic/use-load';
import { ApiError } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { PatientDiaryIllustration } from '@/patient/components/illustrations/patient-diary';
import { IntakeHeader } from '@/patient/components/intake-header';
import { ChipGrid } from '@/patient/components/score-choice';
import { RecordTag } from '@/shared/components/records/record-tag';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

const SWELLING = [
  { value: 'yes', label: 'Có' },
  { value: 'no', label: 'Không' },
] as const;

const PHYSICAL: readonly { value: AasScale; label: string }[] = [
  { value: 0, label: 'Không' },
  { value: 1, label: 'Nhẹ' },
  { value: 2, label: 'Vừa' },
  { value: 3, label: 'Nặng' },
];

const ACTIVITY: readonly { value: AasScale; label: string }[] = [
  { value: 0, label: 'Không hạn chế' },
  { value: 1, label: 'Nhẹ' },
  { value: 2, label: 'Nặng' },
  { value: 3, label: 'Không thể' },
];

/**
 * BN-63: one day of the AAS7 angioedema diary. ASSUMPTION: the questions follow the standard AAS7 in the design's own words,
 * and the design marks them "chưa duyệt" until the clinicians compare them with the official translation; the notice at
 * the bottom keeps that warning visible. Today's record is read first, so a second visit changes it.
 */
export default function Aas7Screen() {
  const { state, reload } = useLoad(getAasDiary);

  if (state.kind === 'ready') {
    return <Aas7Form diary={state.data} />;
  }
  return (
    <AuthBackground>
      <IntakeHeader step="PHỤ LỤC B · AAS7" progress={0} illustration={<PatientDiaryIllustration size={66} />} />
      <View style={styles.content}>
        {state.kind === 'loading' ? (
          <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải nhật ký AAS7" />
        ) : (
          <>
            <ThemedText themeColor="error" style={styles.errorText}>
              {state.error instanceof ApiError ? state.error.message : 'Không tải được dữ liệu.'}
            </ThemedText>
            <Button shape="pill" variant="secondary" label="Thử lại" onPress={reload} />
          </>
        )}
      </View>
    </AuthBackground>
  );
}

function Aas7Form({ diary }: { diary: AasDiary }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const saved = diary.today;
  const [swelling, setSwelling] = useState<'yes' | 'no' | undefined>(saved && (saved.swelling ? 'yes' : 'no'));
  const [period, setPeriod] = useState(saved?.period);
  const [physical, setPhysical] = useState(saved?.physical);
  const [activity, setActivity] = useState(saved?.activity);
  const [appearance, setAppearance] = useState(saved?.appearance);
  const [overall, setOverall] = useState(saved?.overall);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const complete =
    swelling === 'no' ||
    (swelling === 'yes' &&
      period !== undefined &&
      physical !== undefined &&
      activity !== undefined &&
      appearance !== undefined &&
      overall !== undefined);

  async function handleSave() {
    if (!swelling || !complete) {
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await saveAasDay(
        swelling === 'no' ? { swelling: false } : { swelling: true, period, physical, activity, appearance, overall },
        saved?.id,
      );
      router.back();
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : 'Chưa lưu được. Thử lại sau ít phút.');
      setBusy(false);
    }
  }

  return (
    <AuthBackground>
      <IntakeHeader
        step={`PHỤ LỤC B · AAS7 · NGÀY ${diary.dayNumber}/7`}
        progress={diary.dayNumber / 7}
        illustration={<PatientDiaryIllustration size={66} />}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.block}>
          <RecordTag label="Chưa duyệt" tone="gold" />
          <ThemedText accessibilityRole="header" style={styles.title}>
            Trong 24 giờ qua, bạn có đợt sưng phù nào không?
          </ThemedText>
        </View>
        <ChipGrid
          accessibilityLabel="Sưng phù trong 24 giờ qua"
          options={SWELLING}
          value={swelling}
          onChange={setSwelling}
          fontSize={14}
        />

        {swelling === 'yes' ? (
          <>
            <View style={styles.group}>
              <ThemedText themeColor="inkTertiary" style={styles.caps}>
                THỜI ĐIỂM TRONG NGÀY
              </ThemedText>
              <ChipGrid
                accessibilityLabel="Thời điểm trong ngày"
                options={AAS_PERIODS}
                value={period}
                onChange={setPeriod}
                fontSize={14}
              />
            </View>
            <ScaleQuestion title="Khó chịu về thể chất (đau, bỏng rát, ngứa)" options={PHYSICAL} value={physical} onChange={setPhysical} />
            <ScaleQuestion title="Hoạt động hằng ngày" options={ACTIVITY} value={activity} onChange={setActivity} />
            <ScaleQuestion title="Ảnh hưởng đến ngoại hình" options={PHYSICAL} value={appearance} onChange={setAppearance} />
            <ScaleQuestion title="Nhìn chung, mức độ của đợt sưng phù" options={PHYSICAL} value={overall} onChange={setOverall} />
          </>
        ) : null}

        <View style={styles.notice}>
          <View style={styles.noticeTile}>
            <AntIcon name="ExclamationCircleFilled" size={16} color={Colors.warning} />
          </View>
          <ThemedText style={styles.noticeText}>
            Cấu trúc suy luận theo AAS7 chuẩn — cần đối chiếu bản dịch chính thức trước khi dùng.
          </ThemedText>
        </View>
        {error ? (
          <ThemedText themeColor="error" style={styles.errorText}>
            {error}
          </ThemedText>
        ) : null}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button shape="pill" elevated label="Lưu hôm nay" loading={busy} disabled={!complete} onPress={handleSave} />
      </View>
    </AuthBackground>
  );
}

type ScaleProps = {
  title: string;
  options: readonly { value: AasScale; label: string }[];
  value: AasScale | undefined;
  onChange: (value: AasScale) => void;
};

function ScaleQuestion({ title, options, value, onChange }: ScaleProps) {
  return (
    <View style={styles.group}>
      <ThemedText style={styles.scaleTitle}>{title}</ThemedText>
      <ChipGrid accessibilityLabel={title} options={options} value={value} onChange={onChange} minHeight={44} fontSize={12} />
    </View>
  );
}

const styles = StyleSheet.create({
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
  group: {
    gap: 8,
  },
  caps: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  scaleTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.background,
    shadowColor: Colors.warningCardShadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 7,
    elevation: 2,
  },
  noticeTile: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.warningSoft,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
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
