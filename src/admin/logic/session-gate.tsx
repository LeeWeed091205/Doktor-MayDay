import { useEffect, useState } from 'react';

import { getCurrentSession, isAdminSession } from '@/shared/auth/session';
import { restoreSession } from '@/shared/auth/restore';

type Gate = 'checking' | 'allowed' | 'denied';

/**
 * Gate of the admin app, the counterpart of the doctor gate in `(tabs)/_layout.tsx` and `usePatientGate`: only an admin
 * session passes. 'denied' means no session or a doctor or patient one; the caller redirects to `/admin/login`.
 */
export function useAdminGate(): Gate {
  const [gate, setGate] = useState<Gate>(() => {
    const current = getCurrentSession();
    if (!current) {
      return 'checking';
    }
    return isAdminSession(current) ? 'allowed' : 'denied';
  });

  useEffect(() => {
    if (gate !== 'checking') {
      return;
    }
    let active = true;
    // No session in memory: a session may be stored on the device (checked with the backend when set).
    restoreSession().then((stored) => {
      if (active) {
        setGate(isAdminSession(stored) ? 'allowed' : 'denied');
      }
    });
    return () => {
      active = false;
    };
  }, [gate]);

  return gate;
}
