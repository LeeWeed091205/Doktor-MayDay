import { ResultA } from '@/components/patient/record/result-a';
import { ResultB } from '@/components/patient/record/result-b';
import { useRecordDraft } from '@/patient/record/record-draft';

/** BN-A0 (under 6 weeks) or BN-B0 (6 weeks or more): the result the patient sees before the detailed declaration. */
export default function RecordResultScreen() {
  const { branch } = useRecordDraft();
  return branch === 'A' ? <ResultA /> : <ResultB />;
}
