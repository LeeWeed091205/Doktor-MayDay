import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { getQuestionPreview, type PreviewQuestion, type QuestionPreviewData } from '@/admin/api/templates';
import { getLiveTemplate, previewQuestions, type LiveTemplateDetail } from '@/admin/api/backend/templates';
import { QuestionPreview } from '@/admin/components/question-preview';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { SegmentedTabs } from '@/admin/components/segmented-tabs';
import { AdminEmptyState, AdminResourceView } from '@/admin/components/states';
import { getApiBaseUrl } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';

type PreviewAudience = 'patient' | 'doctor';

const AUDIENCE_OPTIONS: { value: PreviewAudience; label: string }[] = [
  { value: 'patient', label: 'Bệnh nhân' },
  { value: 'doctor', label: 'Bác sĩ' },
];

// The design opens on question 9 of 56.
const DEFAULT_QUESTION = 9;

type PreviewBodyProps = {
  data: QuestionPreviewData;
  /** The 1-based question the screen opens on. */
  initialNumber: number;
};

/** The tabs, the question in its phone frame and the "Câu trước" / "Câu sau" bar. Mounted once the questions are loaded. */
function PreviewBody({ data, initialNumber }: PreviewBodyProps) {
  const [audience, setAudience] = useState<PreviewAudience>('patient');

  return (
    <View style={styles.body}>
      <SegmentedTabs options={AUDIENCE_OPTIONS} value={audience} onChange={setAudience} />

      {audience === 'patient' ? (
        <QuestionStepper questions={data.questions} initialNumber={initialNumber} />
      ) : (
        // Needs designer sign-off: AD-32 draws only the patient view; this title is the agent's wording.
        <AdminEmptyState title="Chưa có bản xem trước cho bác sĩ" />
      )}
    </View>
  );
}

/** One question in the phone frame and the "Câu trước" / "Câu sau" bar. `questions` is not empty. */
function QuestionStepper({ questions, initialNumber }: { questions: PreviewQuestion[]; initialNumber: number }) {
  const total = questions.length;
  const [index, setIndex] = useState(() => Math.min(Math.max(initialNumber, 1), total) - 1);
  const question = questions[index];
  const atStart = index === 0;
  const atEnd = index === total - 1;

  return (
    <>
      <QuestionPreview question={question} progress={(index + 1) / total} />
      <View style={styles.nav}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Câu trước"
          accessibilityState={{ disabled: atStart }}
          disabled={atStart}
          onPress={() => setIndex((current) => Math.max(current - 1, 0))}
          style={[styles.navButton, atStart && styles.navDisabled]}>
          <ThemedText themeColor="primary" style={styles.navLabel}>
            ‹ Câu trước
          </ThemedText>
        </Pressable>
        <ThemedText themeColor="inkTertiary" style={styles.counter}>
          {`Câu ${index + 1} / ${total}`}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Câu sau"
          accessibilityState={{ disabled: atEnd }}
          disabled={atEnd}
          onPress={() => setIndex((current) => Math.min(current + 1, total - 1))}
          style={[styles.navButton, styles.navEnd, atEnd && styles.navDisabled]}>
          <ThemedText themeColor="primary" style={styles.navLabel}>
            Câu sau ›
          </ThemedText>
        </Pressable>
      </View>
    </>
  );
}

/**
 * Task 6.9: the backend template as each audience fills it in. The patient tab has the sections filled by the patient or by
 * both, the doctor tab those filled by the doctor or by both. Switching tabs starts again at the first question.
 */
function LivePreviewBody({ detail }: { detail: LiveTemplateDetail }) {
  const [audience, setAudience] = useState<PreviewAudience>('patient');
  const questions = previewQuestions(detail, audience);

  return (
    <View style={styles.body}>
      <SegmentedTabs options={AUDIENCE_OPTIONS} value={audience} onChange={setAudience} />
      {questions.length > 0 ? (
        <QuestionStepper key={audience} questions={questions} initialNumber={1} />
      ) : (
        <AdminEmptyState
          title={audience === 'patient' ? 'Không có câu nào cho bệnh nhân' : 'Không có câu nào cho bác sĩ'}
          message="Không phần nào của template dành cho người điền này."
        />
      )}
    </View>
  );
}

/**
 * AD-32 "Xem trước": the patient questionnaire question by question, read only. Editing and drag and drop are on the web; the
 * note under the phone in the design says so and is outside the phone, so it is not drawn.
 * With the backend it previews the template of `/templates/{id}` (`LivePreviewScreen`, task 6.9).
 */
export default function AdminTemplatePreviewScreen() {
  return getApiBaseUrl() ? <LivePreviewScreen /> : <MockPreviewScreen />;
}

function LivePreviewScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id, version } = useLocalSearchParams<{ id: string; version?: string }>();
  const resource = useAdminResource(() => getLiveTemplate(id));
  const detail = resource.state.kind === 'ready' ? resource.state.data : undefined;

  return (
    <AuthBackground>
      <AdminScreenHeader
        title={`Xem trước · ${detail?.versionLabel ?? version ?? ''}`}
        subtitle={detail?.name}
        onBack={() => router.back()}
      />
      <View style={[styles.content, { paddingBottom: 16 + insets.bottom }]}>
        <AdminResourceView
          resource={resource}
          isEmpty={(loaded) => loaded.sections.length === 0}
          emptyTitle="Template chưa có câu hỏi"
          errorTitle="Không tải được bản xem trước">
          {(loaded) => <LivePreviewBody detail={loaded} />}
        </AdminResourceView>
      </View>
    </AuthBackground>
  );
}

function MockPreviewScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id, version, q } = useLocalSearchParams<{ id: string; version: string; q?: string }>();
  const load = useCallback(() => getQuestionPreview(id, version), [id, version]);
  const resource = useAdminResource(load);
  const data = resource.state.kind === 'ready' ? resource.state.data : undefined;
  const parsed = Number(q);
  const initialNumber = q !== undefined && Number.isInteger(parsed) ? parsed : DEFAULT_QUESTION;

  return (
    <AuthBackground>
      <AdminScreenHeader title={`Xem trước · ${version}`} subtitle={data?.title} onBack={() => router.back()} />

      <View style={[styles.content, { paddingBottom: 16 + insets.bottom }]}>
        {/* Needs designer sign-off: AD-32 draws no empty or error state; "Không tải được bản xem trước" is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="Chưa có câu hỏi" errorTitle="Không tải được bản xem trước">
          {(loaded) => <PreviewBody data={loaded} initialNumber={initialNumber} />}
        </AdminResourceView>
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: padding 6 24 16, gap 12; the phone frame takes the height that is left.
  content: {
    flex: 1,
    paddingTop: 6,
    paddingHorizontal: 24,
  },
  body: {
    flex: 1,
    gap: 12,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  // The text is 14 px high in the design; the touch area is 44.
  navButton: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
  },
  navEnd: {
    alignItems: 'flex-end',
  },
  navDisabled: {
    opacity: 0.4,
  },
  navLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  counter: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
});
