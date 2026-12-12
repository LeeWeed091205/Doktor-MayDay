import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthBackground } from '@/shared/components/auth/auth-background';
import { SectionList, type SectionRowData } from '@/patient/components/record/section-list';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { MedicalRecordIllustration } from '@/shared/components/worklist/illustrations/medical-record';
import { Colors, FontFamily } from '@/shared/constants/theme';
import { countDone, firstPendingSection, isSectionDone, SECTIONS, visibleSections } from '@/patient/logic/record/flow';
import { useRecordDraft } from '@/patient/logic/record/record-draft';

/**
 * BN-A00 and BN-B00: the map of the record's sections, one screen for both branches. A section is ticked when done; the main
 * button goes on with the first one not done. In Nhánh B, B.3 and B.4 are listed only as B.2 says.
 */
export default function RecordMapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { branch, answers } = useRecordDraft();

  const acute = branch === 'A';
  const sections = visibleSections(branch, answers);
  const pending = firstPendingSection(branch, answers);
  const rows: SectionRowData[] = sections.map((item) => ({
    id: item.id,
    number: Number(item.id.slice(1)),
    title: `${item.label} ${item.name}`,
    tag: item.tag,
    done: isSectionDone(item.id, answers),
    current: item.id === pending,
  }));
  const done = countDone(branch, answers);
  const pendingInfo = sections.find((item) => item.id === pending);
  // ASSUMPTION: the design shows only the "Tiếp tục ..." button; when every section is done it goes back to the first one.
  const target = pendingInfo ?? sections[0];
  const label = pendingInfo ? `Tiếp tục ${acute ? 'phần' : 'mục'} ${pendingInfo.label}` : 'Xem lại câu trả lời';

  function openSection(section: string) {
    router.push({ pathname: '/record/step', params: { branch, section } });
  }

  return (
    <AuthBackground>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
        <View style={[styles.hero, { backgroundColor: acute ? Colors.primary : Colors.recordHeroDark }]}>
          <View pointerEvents="none" style={styles.heroClip}>
            <View style={[styles.heroCircle, acute ? styles.heroCircleCoral : styles.heroCirclePurple]} />
          </View>
          <View pointerEvents="none" style={styles.heroPicture}>
            <MedicalRecordIllustration size={170} />
          </View>
          <ThemedText themeColor="onPrimary" style={styles.kicker}>
            {acute ? 'BỆNH ÁN MÀY ĐAY CẤP' : 'BỆNH ÁN MẠN TÍNH'}
          </ThemedText>
          <ThemedText accessibilityRole="header" themeColor="onPrimary" style={styles.headline}>
            {acute ? `${SECTIONS.A.length} phần khai báo` : `${SECTIONS.B.length} mục khai báo`}
          </ThemedText>
          <ThemedText themeColor="onPrimary" style={styles.sub}>
            {acute ? 'Bạn có thể dừng giữa chừng, app lưu tự động.' : 'B.3 và B.4 chỉ hiện theo biểu hiện bạn chọn ở B.2.'}
          </ThemedText>
          {acute ? (
            <View style={styles.progressRow}>
              <View
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: sections.length, now: done }}
                style={styles.track}>
                <View style={[styles.fill, { width: `${Math.round((done / sections.length) * 100)}%` }]} />
              </View>
              <ThemedText themeColor="onPrimary" style={styles.count}>
                {done}/{sections.length}
              </ThemedText>
            </View>
          ) : null}
        </View>
        <SectionList
          rows={rows}
          rowHeight={acute ? 46 : 44}
          gap={acute ? 2 : 0}
          onPress={openSection}
        />
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button shape="pill" elevated label={label} onPress={() => openSection(target.id)} />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  // Design: the picture hangs 44 px above the card, so the card starts 40 px lower than the rhythm of the screen.
  hero: {
    marginTop: 40,
    gap: 6,
    padding: 20,
    borderRadius: 24,
  },
  heroClip: {
    ...StyleSheet.absoluteFill,
    borderRadius: 24,
    overflow: 'hidden',
  },
  heroCircle: {
    position: 'absolute',
    right: -50,
    top: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
  },
  heroCircleCoral: {
    backgroundColor: Colors.accent,
    opacity: 0.85,
  },
  heroCirclePurple: {
    backgroundColor: Colors.primary,
  },
  heroPicture: {
    position: 'absolute',
    right: -26,
    top: -44,
    zIndex: 1,
    transform: [{ rotate: '12deg' }],
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
  },
  kicker: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 1,
    opacity: 0.85,
  },
  headline: {
    fontFamily: FontFamily.heading,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: 700,
  },
  sub: {
    maxWidth: 220,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
    opacity: 0.9,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.recordHeroTrack,
  },
  fill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: Colors.onPrimary,
  },
  count: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 600,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
