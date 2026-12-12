import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';

import { listNotifications } from '@/doctor/api/notifications';
import { TabBar, type TabConfig } from '@/shared/components/tab-bar';

// Tab names match the route files in src/app/(tabs)/. Icons follow the design's tab bar: Home and Bell turn solid when
// selected, Team and User stay outlined; the selected item changes colour and weight only (no pill behind it).
const TABS: Record<string, TabConfig> = {
  index: { label: 'Việc cần làm', idle: 'HomeOutlined', active: 'HomeFilled' },
  patients: { label: 'Bệnh nhân', idle: 'TeamOutlined', active: 'TeamOutlined' },
  notifications: { label: 'Thông báo', idle: 'BellOutlined', active: 'BellFilled' },
  profile: { label: 'Cá nhân', idle: 'UserOutlined', active: 'UserOutlined' },
};

/** Unread count for the badge on the bell. Re-read whenever the selected tab changes; a failed read shows no badge. */
function useUnreadCount(refreshKey: number) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let active = true;
    listNotifications()
      .then((result) => active && setCount(result.items.filter((item) => item.unread).length))
      .catch(() => active && setCount(0));
    return () => {
      active = false;
    };
  }, [refreshKey]);
  return count;
}

function DoctorTabBar(props: BottomTabBarProps) {
  const unread = useUnreadCount(props.state.index);
  return <TabBar {...props} tabs={TABS} badges={{ notifications: unread }} />;
}

export default function AppTabs() {
  // expo-router 58 shows only the screens declared here; the order is the order of the tab bar.
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <DoctorTabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="patients" />
      <Tabs.Screen name="notifications" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
