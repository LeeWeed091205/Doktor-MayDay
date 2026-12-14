import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';

import { TabBar, type TabConfig } from '@/shared/components/tab-bar';

// Tab names match the route files in src/app/(doctor)/(tabs)/. The backend has no worklist or notification API, so those two tabs
// were removed on 2026-12-13; the selected item changes colour and weight only (no pill behind it).
const TABS: Record<string, TabConfig> = {
  patients: { label: 'Bệnh nhân', idle: 'TeamOutlined', active: 'TeamOutlined' },
  profile: { label: 'Cá nhân', idle: 'UserOutlined', active: 'UserOutlined' },
};

function DoctorTabBar(props: BottomTabBarProps) {
  return <TabBar {...props} tabs={TABS} />;
}

export default function AppTabs() {
  // expo-router 58 shows only the screens declared here. `index` has no tab: the doctor sign-in lands on "/" (not ours to change),
  // and that route redirects to the patients tab.
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <DoctorTabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="patients" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
