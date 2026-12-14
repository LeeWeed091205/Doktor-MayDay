import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';

import { TabBar, type TabConfig } from '@/shared/components/tab-bar';

// Tab names match the route files in this group.
const NURSE_TABS: Record<string, TabConfig> = {
  records: { label: 'Bệnh án', idle: 'FileTextOutlined', active: 'FileTextOutlined' },
  me: { label: 'Cá nhân', idle: 'UserOutlined', active: 'UserOutlined' },
};

function NurseTabBar(props: BottomTabBarProps) {
  return <TabBar {...props} tabs={NURSE_TABS} />;
}

// The two nurse tabs. The gate is in the parent `(app)` layout.
export default function NurseMainLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <NurseTabBar {...props} />}>
      <Tabs.Screen name="records" />
      <Tabs.Screen name="me" />
    </Tabs>
  );
}
