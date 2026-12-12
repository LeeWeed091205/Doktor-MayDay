import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { getWorklistItem, type WorklistItem } from '@/doctor/api/worklist';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ConflictCard } from '@/doctor/components/worklist/conflict-card';
import { DetailSkeleton } from '@/doctor/components/worklist/detail-skeleton';

/** BS-13: another doctor took the record first. Back to the worklist, or open the record without the accept button. */
export default function ConflictRecordScreen() {
  const router = useRouter();
  const { id, resolvedBy, resolvedAt } = useLocalSearchParams<{ id: string; resolvedBy?: string; resolvedAt?: string }>();
  const [record, setRecord] = useState<WorklistItem | null>(null);

  useEffect(() => {
    let active = true;
    getWorklistItem(id)
      .then((item) => active && setRecord(item))
      .catch((loadError: unknown) => {
        // The card still tells the doctor what happened; only the record's name and ID are missing.
        console.warn('Cannot load the record for BS-13', loadError);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <AuthBackground>
      <Stack.Screen options={{ animation: 'fade' }} />
      <DetailSkeleton />
      <ConflictCard
        recordId={record?.recordId ?? ''}
        patientName={record?.patientName ?? ''}
        resolvedBy={resolvedBy || undefined}
        resolvedAt={resolvedAt || undefined}
        onBackToList={() => router.dismissTo('/')}
        onViewReadOnly={() => router.replace({ pathname: '/worklist/[id]', params: { id, readOnly: '1' } })}
      />
    </AuthBackground>
  );
}
