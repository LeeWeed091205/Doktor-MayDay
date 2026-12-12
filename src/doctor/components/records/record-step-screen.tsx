import { useRouter } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { SectionKey } from '@/doctor/api/records';
import { resetNotice } from '@/shared/auth/reset-error';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { RecordActionBar } from '@/doctor/components/records/record-action-bar';
import { RecordHeader } from '@/doctor/components/records/record-header';
import { RecordPatientBar } from '@/doctor/components/records/record-patient-bar';
import { RecordScreen } from '@/doctor/components/records/record-screen';
import { SaveChip } from '@/doctor/components/records/save-chip';
import { SectionChips, type RecordSection } from '@/doctor/components/records/section-chips';
import { Stepper } from '@/doctor/components/records/stepper';
import type { RecordForm } from '@/doctor/components/records/use-record-form';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type RecordStepScreenProps<K extends SectionKey> = {
  form: RecordForm<K>;
  /** Which of the A · B · D · C chips is lit; the review screen (BS-42) has no chips. */
  section?: RecordSection;
  /** Header text; "Bệnh án mày đay mạn" and "mã hồ sơ · mẫu" when left out. */
  title?: string;
  subtitle?: string;
  /** Hides "Lưu nháp" (the review screen has only the main button). */
  hideDraft?: boolean;
  nextLoading?: boolean;
  /** Step title and number for the stepper ("B2 · Diễn biến & biểu hiện", 2); left out where the design has no stepper. */
  step?: { title: string; step: number };
  contentTone?: 'page' | 'layout';
  nextLabel?: string;
  nextDisabled?: boolean;
  /** Runs after the draft is saved; the screen only moves on when the save worked. */
  onNext: () => void | Promise<void>;
  children: ReactNode;
};

/** A step of the record (BS-32..36b, 41): loads the record, shows the shared frame and saves before moving on. */
export function RecordStepScreen<K extends SectionKey>({
  form,
  section,
  title = 'Bệnh án mày đay mạn',
  subtitle,
  hideDraft = false,
  nextLoading = false,
  step,
  contentTone = 'page',
  nextLabel = 'Tiếp tục',
  nextDisabled = false,
  onNext,
  children,
}: RecordStepScreenProps<K>) {
  const router = useRouter();
  const completedId = form.record?.status === 'completed' ? form.record.recordId : undefined;

  // A completed record is read only: its steps give way to the read-only view (BS-43).
  useEffect(() => {
    if (completedId) {
      router.replace({ pathname: '/record/[id]/completed', params: { id: completedId } });
    }
  }, [completedId, router]);

  if (form.status !== 'ready' || !form.record) {
    return (
      <AuthBackground>
        <RecordHeader title="Bệnh án mày đay mạn" />
        {form.status === 'error' ? (
          <View style={styles.errorBox}>
            {/* Copy drafted by the agent: the design has no load-error state for the record steps. Needs designer sign-off. */}
            <AuthNoticeCard tone="error" icon="CloseCircleFilled" {...resetNotice(form.error, 'Không tải được bệnh án')} />
            <Button label="Thử lại" shape="pill" onPress={form.reload} />
          </View>
        ) : (
          <View style={styles.centered}>
            <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải bệnh án" />
          </View>
        )}
      </AuthBackground>
    );
  }

  const { record, now } = form;

  async function handleNext() {
    if (await form.saveNow()) {
      await onNext();
    }
  }

  return (
    <RecordScreen
      header={
        <RecordHeader
          title={title}
          subtitle={subtitle ?? `${record.recordId} · ${record.templateName}`}
          right={<SaveChip status={form.saveStatus} savedAt={form.savedAt} onRetry={() => void form.saveNow()} />}
        />
      }
      patientBar={<RecordPatientBar patient={record.patient} now={now} badge={record.status} />}
      chips={section ? <SectionChips active={section} /> : undefined}
      stepper={step ? <Stepper title={step.title} step={step.step} /> : undefined}
      contentTone={contentTone}
      footer={
        <RecordActionBar
          nextLabel={nextLabel}
          nextDisabled={nextDisabled}
          loading={nextLoading}
          onDraft={hideDraft ? undefined : () => void form.saveNow()}
          onNext={() => void handleNext()}
        />
      }>
      {children}
    </RecordScreen>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    gap: 12,
    paddingTop: 16,
    paddingHorizontal: 24,
  },
});
