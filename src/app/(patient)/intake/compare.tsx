import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Comparison } from '@/api/patient-intake';
import { AuthBackground } from '@/components/shared/auth/auth-background';
import { AntIcon } from '@/components/shared/icons/ant-icon';
import { ChoiceRow } from '@/components/patient/choice-row';
import { PatientInjuryPhotoIllustration } from '@/components/patient/illustrations/patient-injury-photo';
import { IntakeHeader } from '@/components/patient/intake-header';
import { PhotoPlaceholder } from '@/components/patient/photo-placeholder';
import { ThemedText } from '@/components/shared/themed-text';
import { Button } from '@/components/shared/ui/button';
import { Colors } from '@/constants/theme';
import { useAutosave, useIntakeDraft } from '@/patient/intake-draft';

const ANSWERS: readonly { value: Comparison; label: string; danger?: boolean }[] = [
  { value: 'better', label: 'Đỡ hơn' },
  { value: 'same', label: 'Không thay đổi' },
  { value: 'worse', label: 'Lan rộng / nặng lên nhanh', danger: true },
];

// ASSUMPTION: the saved photo comes from a photo history the backend does not have yet; the date is the mock's.
const SAVED_ON = '28.08.2026';

/** BN-16 (P2): step 3/4, today's photo beside the saved one, and how the lesion changed. Only reached when a previous photo exists. */
export default function CompareScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { draft, update } = useIntakeDraft();

  useAutosave(draft);

  const newest = [...draft.photos].reverse().find((photo) => photo.status === 'done');

  return (
    <AuthBackground>
      <IntakeHeader
        step="BƯỚC 3/4 · ĐỐI CHIẾU ẢNH"
        progress={0.72}
        illustration={<PatientInjuryPhotoIllustration size={66} />}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.block}>
          <View style={styles.newTag}>
            <ThemedText style={styles.newTagText}>MỚI</ThemedText>
          </View>
          <ThemedText accessibilityRole="header" style={styles.title}>
            So sánh với ảnh lần trước của bạn
          </ThemedText>
        </View>

        <View style={styles.photos}>
          <View style={styles.photoColumn}>
            <PhotoPlaceholder height={150} radius={16} label="ảnh đã lưu" />
            <View style={styles.caption}>
              <AntIcon name="CalendarOutlined" size={13} color={Colors.inkSecondary} />
              <ThemedText themeColor="inkSecondary" style={styles.captionText}>
                {SAVED_ON}
              </ThemedText>
            </View>
          </View>
          <View style={styles.photoColumn}>
            <View style={styles.today}>
              {newest ? (
                <Image source={{ uri: newest.uri }} contentFit="cover" style={styles.todayImage} />
              ) : (
                <PhotoPlaceholder height={150} radius={16} label="ảnh mới chụp" />
              )}
              <View pointerEvents="none" style={styles.todayOutline} />
            </View>
            <View style={styles.caption}>
              <AntIcon name="CalendarOutlined" size={13} color={Colors.primary} />
              <ThemedText themeColor="primary" style={styles.captionText}>
                Hôm nay
              </ThemedText>
            </View>
          </View>
        </View>

        <ThemedText accessibilityRole="header" style={styles.title}>
          Bạn thấy tổn thương hôm nay so với ảnh cũ thế nào?
        </ThemedText>
        <View accessibilityRole="radiogroup" style={styles.answers}>
          {ANSWERS.map((answer) => (
            <ChoiceRow
              key={answer.value}
              label={answer.label}
              danger={answer.danger}
              selected={draft.comparison === answer.value}
              onPress={() => update({ comparison: answer.value })}
            />
          ))}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button shape="pill" label="Tiếp tục" disabled={!draft.comparison} onPress={() => router.push('/intake/triggers')} />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  block: {
    gap: 6,
  },
  newTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.tagNewBorder,
    backgroundColor: Colors.tagNewBg,
  },
  newTagText: {
    fontSize: 12,
    lineHeight: 20,
    fontWeight: 400,
    color: Colors.tagNewText,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  photos: {
    flexDirection: 'row',
    gap: 12,
  },
  photoColumn: {
    flex: 1,
    gap: 8,
  },
  today: {
    height: 150,
    overflow: 'hidden',
    borderRadius: 16,
  },
  todayImage: {
    flex: 1,
  },
  // Design: the new photo has a 2 px primary outline drawn inside its edge.
  todayOutline: {
    ...StyleSheet.absoluteFill,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  caption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  captionText: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  answers: {
    gap: 10,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
