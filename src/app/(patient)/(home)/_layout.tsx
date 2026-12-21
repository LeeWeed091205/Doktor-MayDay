import { Redirect } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';

import { TabBar, type TabConfig } from '@/shared/components/tab-bar';
import { usePushNotifications } from '@/shared/push/push';
import { usePatientGate } from '@/patient/logic/session-gate';
import { usePatientUnread } from '@/patient/logic/use-unread';

// Tab names match the route files in this group. Same icon rule as the doctor bar: Home and Bell turn solid when
// selected; the design draws the records and user icons outlined in both states.
const PATIENT_TABS: Record<string, TabConfig> = {
  today: { label: 'Hôm nay', idle: 'HomeOutlined', active: 'HomeFilled' },
  records: { label: 'Hồ sơ', idle: 'FileTextOutlined', active: 'FileTextOutlined' },
  inbox: { label: 'Thông báo', idle: 'BellOutlined', active: 'BellFilled' },
  me: { label: 'Cá nhân', idle: 'UserOutlined', active: 'UserOutlined' },
};

function PatientTabBar(props: BottomTabBarProps) {
  // Read again on every tab change: with the backend there is no push for new notifications.
  const unread = usePatientUnread(props.state.index);
  return <TabBar {...props} tabs={PATIENT_TABS} badges={{ inbox: unread }} />;
}

// The four patient tabs (the bell came back with the inbox API, task 6.1) and the gate of the patient app: without a patient session (none, or a doctor one) it goes to BN-00.
// Detail screens (diary, appointment, notification settings) live outside this group so the bar is hidden on them.
export default function PatientHomeLayout() {
  const gate = usePatientGate();
  usePushNotifications(gate === 'allowed' ? '/inbox' : null);

  if (gate === 'checking') {
    return null;
  }
  if (gate === 'denied') {
    return <Redirect href="/welcome" />;
  }
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <PatientTabBar {...props} />}>
      <Tabs.Screen name="today" />
      <Tabs.Screen name="records" />
      <Tabs.Screen name="inbox" />
      <Tabs.Screen name="me" />
    </Tabs>
  );
}
