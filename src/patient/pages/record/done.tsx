import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getSavedDraft } from '@/patient/api/intake';
import { listVisitPhotos, submitRecord, type SubmittedRecord } from '@/patient/api/record';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { PillButton } from '@/patient/components/pill-button';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { MedicalRecordIllustration } from '@/shared/components/worklist/illustrations/medical-record';
import { Colors, FontFamily } from '@/shared/constants/theme';
import { countDone, visibleSections } from '@/patient/logic/record/flow';
import { useRecordDraft } from '@/patient/logic/record/record-draft';

function pad(part: number): string {
  return String(part).padStart(2, '0');
}

/** "09:41 · 18/10/2026" */
function formatSentAt(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())} · ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

type SendState = { kind: 'sending' } | { kind: 'failed' } | { kind: 'sent'; record: SubmittedRecord };

/**
 * BN-A10 "Đã gửi cho bác sĩ": sends the record when opened and shows the code, how many sections were declared, the photos and the
 * time. ASSUMPTION: the design draws only Nhánh A; Nhánh B ends here too (plan 05) with the same layout, its count of sections
 * following the visible ones (B.3 and B.4 only when B.2 asks for them).
 */
export default function RecordDoneScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { branch, answers } = useRecordDraft();
  const [state, setState] = useState<SendState>({ kind: 'sending' });

  useEffect(() => {
    let active = true;
    submitRecord(branch)
      .then((record) => {
        if (active) {
          setState({ kind: 'sent', record });
        }
      })
      .catch(() => {
        if (active) {
          setState({ kind: 'failed' });
        }
      });
    return () => {
      active = false;
    };
  }, [branch]);

  function retry() {
    setState({ kind: 'sending' });
    submitRecord(branch)
      .then((record) => setState({ kind: 'sent', record }))
      .catch(() => setState({ kind: 'failed' }));
  }

  // Nhánh B sends the photos of today's visit (BN-B10); Nhánh A the photos of the intake.
  const [visitPhotos, setVisitPhotos] = useState(0);
  useEffect(() => {
    if (branch !== 'B') {
      return;
    }
    let active = true;
    listVisitPhotos()
      .then((visits) => {
        if (active) {
          setVisitPhotos(visits.find((visit) => visit.today)?.photos.length ?? 0);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [branch]);

  const total = visibleSections(branch, answers).length;
  const photos = branch === 'B' ? visitPhotos : (getSavedDraft()?.photos ?? []).filter((photo) => photo.status !== 'failed').length;
  const sent = state.kind === 'sent' ? state.record : undefined;
  const rows = [
    { label: 'Mã hồ sơ', value: sent?.code ?? '—' },
    { label: 'Phần đã khai', value: `${countDone(branch, answers)} / ${total}` },
    { label: 'Ảnh tổn thương', value: `${photos} ảnh` },
    { label: 'Gửi lúc', value: sent ? formatSentAt(sent.sentAt) : '—' },
  ];

  return (
    <AuthBackground>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 6 }]}>
        <View style={styles.hero}>
          <View style={styles.picture}>
            <MedicalRecordIllustration size={207} />
            <View style={styles.badge}>
              <ThemedText themeColor="onPrimary" style={styles.badgeTick}>
                ✓
              </ThemedText>
            </View>
          </View>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Đã gửi cho bác sĩ
          </ThemedText>
          <ThemedText themeColor="inkSecondary" style={styles.text}>
            Bác sĩ sẽ xem bệnh án trước buổi khám. Bạn có thể sửa câu trả lời đến khi bác sĩ nhận hồ sơ.
          </ThemedText>
        </View>
        <View style={styles.table}>
          {rows.map((row) => (
            <View key={row.label} style={styles.tableRow}>
              <ThemedText themeColor="inkSecondary" style={styles.tableText}>
                {row.label}
              </ThemedText>
              <ThemedText style={[styles.tableText, styles.tableValue]}>{row.value}</ThemedText>
            </View>
          ))}
        </View>
        {state.kind === 'failed' ? (
          // ASSUMPTION: the design has no failed send; this line and its retry are ours.
          <View accessibilityRole="alert" style={styles.failed}>
            <ThemedText themeColor="error" style={styles.failedText}>
              Chưa gửi được hồ sơ.
            </ThemedText>
            <Pressable accessibilityRole="button" accessibilityLabel="Thử lại" hitSlop={12} onPress={retry}>
              <ThemedText themeColor="primary" style={[styles.failedText, styles.failedRetry]}>
                Thử lại
              </ThemedText>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button shape="pill" elevated label="Về trang Hôm nay" onPress={() => router.replace('/today')} />
        <PillButton
          tone="ghost"
          label="Xem lại câu trả lời"
          onPress={() => router.replace({ pathname: '/record/map', params: { branch } })}
        />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 20,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  hero: {
    alignItems: 'center',
    gap: 12,
    paddingTop: 28,
  },
  picture: {
    width: 207,
    height: 207,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-8deg' }],
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  badge: {
    position: 'absolute',
    right: 4,
    bottom: 8,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 4,
    borderColor: Colors.background,
    backgroundColor: Colors.chartGreen,
  },
  badgeTick: {
    fontSize: 23,
    lineHeight: 26,
    fontWeight: 700,
  },
  title: {
    marginTop: 10,
    fontFamily: FontFamily.heading,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: 700,
    textAlign: 'center',
  },
  text: {
    maxWidth: 300,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
    textAlign: 'center',
  },
  table: {
    gap: 8,
    padding: 14,
    borderRadius: 16,
    backgroundColor: Colors.fillQuaternary,
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  tableText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 400,
  },
  tableValue: {
    flexShrink: 1,
    fontWeight: 600,
    textAlign: 'right',
  },
  failed: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  failedText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  failedRetry: {
    textDecorationLine: 'underline',
  },
  footer: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
