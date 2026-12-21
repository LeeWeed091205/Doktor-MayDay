import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';

import { TabBar, type TabConfig } from '@/shared/components/tab-bar';

// Tab names match the route files in src/app/(doctor)/(tabs)/. The tabs follow window_navigation_new.html (D1): Hồ sơ (the list of
// medical records is the home tab), Thông báo and Tài khoản, plus "Bệnh nhân" for task 3.2, which that design does not have.
// There is no "Việc cần làm" worklist in that design, and its notification API is still "wip", so the Thông báo page is mock
// for now.
const TABS: Record<string, TabConfig> = {
  index: { label: 'Hồ sơ', idle: 'FileTextOutlined', active: 'FileTextOutlined' },
  patients: { label: 'Bệnh nhân', idle: 'TeamOutlined', active: 'TeamOutlined' },
  notifications: { label: 'Thông báo', idle: 'BellOutlined', active: 'BellFilled' },
  profile: { label: 'Tài khoản', idle: 'UserOutlined', active: 'UserOutlined' },
};

function DoctorTabBar(props: BottomTabBarProps) {
  return <TabBar {...props} tabs={TABS} />;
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
