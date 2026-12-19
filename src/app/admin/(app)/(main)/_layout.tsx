import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';

import { TabBar, type TabConfig } from '@/shared/components/tab-bar';

// Tab names match the route files in this group. Same icon rule as the other bars: only Tổng quan turns solid when
// selected (AD-10, AD-70); the design draws the other icons the same in both states. No badges: the design has none.
const ADMIN_TABS: Record<string, TabConfig> = {
  // Back since task 6.13: the totals of the backend's lists (patients, staff, pending records, templates).
  overview: { label: 'Tổng quan', idle: 'DashboardOutlined', active: 'DashboardFilled' },
  users: { label: 'Người dùng', idle: 'TeamOutlined', active: 'TeamOutlined' },
  // Back since task 6.9: the backend has form templates now (`/templates/**`).
  templates: { label: 'Template', idle: 'AppstoreOutlined', active: 'AppstoreOutlined' },
  system: { label: 'Hệ thống', idle: 'SettingOutlined', active: 'SettingOutlined' },
  me: { label: 'Cá nhân', idle: 'UserOutlined', active: 'UserOutlined' },
};

function AdminTabBar(props: BottomTabBarProps) {
  return <TabBar {...props} tabs={ADMIN_TABS} />;
}

// The five admin tabs. The gate is in the parent `(app)` layout.
export default function AdminMainLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <AdminTabBar {...props} />}>
      <Tabs.Screen name="overview" />
      <Tabs.Screen name="users" />
      <Tabs.Screen name="templates" />
      <Tabs.Screen name="system" />
      <Tabs.Screen name="me" />
    </Tabs>
  );
}
