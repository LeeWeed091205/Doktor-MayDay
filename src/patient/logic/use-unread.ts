import { useEffect, useState } from 'react';

import { listPatientNotifications, subscribeNotifications } from '@/patient/api/home';

/** Unread count for the badge on the patient tab bar. It follows "Đánh dấu đã đọc"; a failed read shows no badge. */
export function usePatientUnread(): number {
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
  }, []);
  return count;
}
