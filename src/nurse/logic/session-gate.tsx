import { useEffect, useState } from 'react';

import { getCurrentSession, isNurseSession, loadSession } from '@/shared/auth/session';

type Gate = 'checking' | 'allowed' | 'denied';

/** Gate of the nurse app, like `useAdminGate`: only a nurse session passes. 'denied' means no session or another role's one. */
export function useNurseGate(): Gate {
  const [gate, setGate] = useState<Gate>(() => {
    const current = getCurrentSession();
    if (!current) {
      return 'checking';
    }
    return isNurseSession(current) ? 'allowed' : 'denied';
  });

  useEffect(() => {
    if (gate !== 'checking') {
      return;
    }
    let active = true;
    // No session in memory: a session may be stored on the device.
    loadSession().then((stored) => {
      if (active) {
        setGate(isNurseSession(stored) ? 'allowed' : 'denied');
      }
    });
    return () => {
      active = false;
    };
  }, [gate]);

  return gate;
}
