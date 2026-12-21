import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';

import { getCurrentSession, isDoctorSession } from '@/shared/auth/session';
import { restoreSession } from '@/shared/auth/restore';
import { usePushNotifications } from '@/shared/push/push';
import AppTabs from '@/doctor/components/app-tabs';

type Gate = 'checking' | 'allowed' | 'denied';

// The tab bar lives in this group so that routes outside it (e.g. src/app/dev/*) are pushed above the tabs by the root Stack.
// The group is also the gate of the doctor app: without a doctor session (none, or a patient one) it goes to BN-00.
export default function TabsLayout() {
  const [gate, setGate] = useState<Gate>(() => {
    const current = getCurrentSession();
    if (!current) {
      return 'checking';
    }
    return isDoctorSession(current) ? 'allowed' : 'denied';
  });

  usePushNotifications(gate === 'allowed' ? '/notifications' : null);

  useEffect(() => {
    if (gate !== 'checking') {
      return;
    }
    let active = true;
    // No session in memory: a "remember me" session may be stored on the device (checked with the backend when set).
    restoreSession().then((stored) => {
      if (active) {
        setGate(isDoctorSession(stored) ? 'allowed' : 'denied');
      }
    });
    return () => {
      active = false;
    };
  }, [gate]);

  if (gate === 'checking') {
    return null;
  }
  if (gate === 'denied') {
    return <Redirect href="/welcome" />;
  }
  return <AppTabs />;
}
