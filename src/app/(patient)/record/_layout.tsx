import { Redirect, Stack, useGlobalSearchParams } from 'expo-router';

import { getRecordBranch } from '@/patient/api/record';
import type { IntakeBranch } from '@/patient/logic/branching';
import { PatientNotOnServer } from '@/patient/logic/mock-only';
import { RecordDraftProvider } from '@/patient/logic/record/record-draft';
import { usePatientGate } from '@/patient/logic/session-gate';
import { getApiBaseUrl } from '@/shared/api/client';

/** The branch a record screen was opened for ("A" or "B"), or undefined when the parameter is missing or wrong. */
function parseBranch(value: string | string[] | undefined): IntakeBranch | undefined {
  const text = Array.isArray(value) ? value[0] : value;
  return text === 'A' || text === 'B' ? text : undefined;
}

// The record screens (BN-A*, BN-B*) sit outside the tab group so the tab bar is hidden on them; they share its gate and one
// draft of the answers.
export default function RecordLayout() {
  const gate = usePatientGate();
  // The layout sits above the screen that carries `branch`, so it reads the parameter with the global hook.
  const { branch: param } = useGlobalSearchParams<{ branch?: string }>();
  // Every record route is opened with the `branch` parameter; the intake draft decides when a link has none.
  const branch = parseBranch(param) ?? getRecordBranch() ?? 'A';

  if (gate === 'checking') {
    return null;
  }
  if (gate === 'denied') {
    return <Redirect href="/welcome" />;
  }
  // Task 6.4: the backend does not let the patient write a declaration (BE-8), so with it every record screen says so instead.
  if (getApiBaseUrl()) {
    return <PatientNotOnServer title="Bệnh án mạn tính" />;
  }
  return (
    <RecordDraftProvider key={branch} branch={branch}>
      <Stack screenOptions={{ headerShown: false }} />
    </RecordDraftProvider>
  );
}
