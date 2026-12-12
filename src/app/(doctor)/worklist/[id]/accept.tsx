import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { acceptWorklistItem, getWorklistItem, WorklistApiError, type WorklistItem } from '@/doctor/api/worklist';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AcceptSheet } from '@/doctor/components/worklist/accept-sheet';
import { DetailSkeleton } from '@/doctor/components/worklist/detail-skeleton';

type LoadedRecord = { item: WorklistItem; now: Date };

/** BS-12: asks the doctor to confirm taking the record. On success the app goes back to the worklist. */
export default function AcceptRecordScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [record, setRecord] = useState<LoadedRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ResetNotice | undefined>();

  useEffect(() => {
    let active = true;
    getWorklistItem(id)
      .then((item) => active && setRecord({ item, now: new Date() }))
      .catch((loadError: unknown) => {
        // Without the record there is nothing to confirm: go back to the screen that opened this one.
        if (active) {
          console.warn('Cannot load the record for BS-12', loadError);
          router.back();
        }
      });
    return () => {
      active = false;
    };
  }, [id, router]);

  async function handleAccept() {
    setSubmitting(true);
    setError(undefined);
    try {
      await acceptWorklistItem(id);
      // Back to the tabs (not just the first screen of the stack, which may be a dev screen); the worklist reloads
      // when it regains focus.
      router.dismissTo('/');
    } catch (acceptError) {
      if (acceptError instanceof WorklistApiError && acceptError.status === 409) {
        router.replace({
          pathname: '/worklist/[id]/conflict',
          params: { id, resolvedBy: acceptError.resolvedBy ?? '', resolvedAt: acceptError.resolvedAt ?? '' },
        });
        return;
      }
      // Copy drafted by the agent: the design has no failure state for BS-12. Needs designer sign-off.
      setError(resetNotice(acceptError, 'Không thể nhận hồ sơ'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthBackground>
      <Stack.Screen options={{ animation: 'fade' }} />
      <DetailSkeleton />
      {record ? (
        <AcceptSheet
          record={record.item}
          now={record.now}
          loading={submitting}
          error={error}
          onCancel={() => router.back()}
          onAccept={handleAccept}
        />
      ) : (
        <View />
      )}
    </AuthBackground>
  );
}
