import { useEffect, useState } from 'react';

import { listPatientNotifications, subscribeNotifications } from '@/patient/api/home';

/**
 * Unread count for the badge on the patient tab bar, from the same list as the inbox. It follows reads and deletes made in
 * the app; with the backend (no push) it also reads the list again whenever `refreshKey` changes, i.e. on every tab
 * change. A failed read shows no badge.
 */
export function usePatientUnread(refreshKey?: unknown): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let active = true;
    const read = () => {
      listPatientNotifications()
        .then((items) => active && setCount(items.filter((item) => item.unread).length))
        .catch(() => active && setCount(0));
    };
    read();
    const stop = subscribeNotifications(read);
    return () => {
      active = false;
      stop();
    };
  }, [refreshKey]);
  return count;
}
