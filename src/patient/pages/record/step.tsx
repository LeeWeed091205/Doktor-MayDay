import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { PlaceholderScreen } from '@/shared/components/placeholder-screen';
import { DraftQuestion } from '@/patient/components/record/question-view';
import { ConflictSheet } from '@/patient/components/record/conflict-sheet';
import { StepFrame } from '@/patient/components/record/step-frame';
import { nextSection, SECTIONS, visibleSections } from '@/patient/logic/record/flow';
import { useRecordDraft } from '@/patient/logic/record/record-draft';
import { findStep, pageCount } from '@/patient/logic/record/steps';
import type { Question } from '@/patient/logic/record/types';

/** Ids of the questions of a step and of their fields, to read the save state of the whole step. */
function questionIds(questions: Question[]): string[] {
  return questions.flatMap((question) => [
    question.id,
    ...Object.values(question.children ?? {}).flatMap((children) => questionIds(children)),
  ]);
}

/**
 * The common screen of a record step (BN-A1 to BN-A9, BN-B1 to BN-B9 that only ask questions): the questions of the section come
 * from the schema in `steps.ts`. A section nobody has written yet shows the stand-in. "Tiếp tục" marks the section done and goes on
 * to the next visible one; after the last it reads "Hoàn tất bệnh án" and opens the "Đã gửi" screen.
 */
export default function RecordStepScreen() {
  const router = useRouter();
  const { section = '', page: pageParam } = useLocalSearchParams<{ section?: string; page?: string }>();
  const { branch, answers, status, conflict, resolveConflict, markDone } = useRecordDraft();

  // A section of several screens (B.3, B.4) is walked by `page`, from 1.
  const page = Number(pageParam) || 1;
  const pages = pageCount(branch, section);
  const info = SECTIONS[branch].find((item) => item.id === section);
  const step = findStep(branch, section, page);
  // B.10 is the photo library (BN-B10), not a list of questions: the map and the "Tiếp tục" of B.9 land here and move on.
  if (branch === 'B' && section === 'B10') {
    return <Redirect href={{ pathname: '/record/photos', params: { branch } }} />;
  }
  if (!info || !step) {
    return <PlaceholderScreen title={info ? `${info.label} ${info.name}` : 'Phần khai báo'} />;
  }

  const visible = visibleSections(branch, answers);
  const position = visible.findIndex((item) => item.id === section);
  // ASSUMPTION: the bar fills by the place of the section among those the patient goes through, and inside a section of several
  // screens by the screen's share of it (the design's B.5 shows 60 % and B.3 30 % to 42 %, which no share of the sections gives).
  const progress = (position + page / pages) / visible.length;

  // The header says Đã lưu when something of the step is stored and nothing is still saving, waiting for the network or failed.
  const ids = questionIds(step.questions);
  const states = ids.map((id) => status[id]);
  const stored = states.includes('saved') || ids.some((id) => answers[id] !== undefined);
  const saved = stored && !states.includes('saving') && !states.includes('queued') && !states.includes('failed');

  // The last section ends the declaration: its button says so and goes to the "Đã gửi" screen (BN-A10).
  const next = nextSection(branch, section, answers);
  const lastPage = page >= pages;

  function handleContinue() {
    if (!lastPage) {
      router.push({ pathname: '/record/step', params: { branch, section, page: String(page + 1) } });
      return;
    }
    markDone(section);
    if (next) {
      router.push({ pathname: '/record/step', params: { branch, section: next } });
    } else {
      router.push({ pathname: '/record/done', params: { branch } });
    }
  }

  return (
    <>
      <StepFrame
        title={step.title}
        progress={progress}
        saved={saved}
        gap={step.gap}
        continueLabel={next || !lastPage ? undefined : 'Hoàn tất bệnh án'}
        onBack={() => router.back()}
        onContinue={handleContinue}>
        {step.questions.map((question) => (
          <DraftQuestion key={question.id} question={question} gap={step.gap} />
        ))}
      </StepFrame>
      {/* BN-75: while an answer of this record conflicts with another device, the patient must pick a version. */}
      <ConflictSheet conflict={conflict} onResolve={resolveConflict} />
    </>
  );
}
