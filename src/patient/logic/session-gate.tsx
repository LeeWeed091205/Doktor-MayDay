import { useEffect, useState } from 'react';

import { getCurrentSession, isPatientSession } from '@/shared/auth/session';
import { restoreSession } from '@/shared/auth/restore';

type Gate = 'checking' | 'allowed' | 'denied';

/**
 * Gate of the patient app, the counterpart of the doctor gate in `(tabs)/_layout.tsx`: only a patient session passes.
 * 'denied' means no session or a doctor one; the caller redirects to BN-00.
 */
export function usePatientGate(): Gate {
  const [gate, setGate] = useState<Gate>(() => {
    const current = getCurrentSession();
    if (!current) {
      return 'checking';
    }
    return isPatientSession(current) ? 'allowed' : 'denied';
  });

  useEffect(() => {
    if (gate !== 'checking') {
      return;
    }
    let active = true;
    // No session in memory: a "remember me" session may be stored on the device (checked with the backend when set).
    restoreSession().then((stored) => {
      if (active) {
        setGate(isPatientSession(stored) ? 'allowed' : 'denied');
      }
    });
    return () => {
      active = false;
    };
  }, [gate]);

  return gate;
}
