import { Stack } from 'expo-router';

import { AuditFilterProvider } from '@/admin/logic/audit-filter';

// The audit screens (AD-50 to AD-54) share one filter: AD-53 edits it, AD-50 lists by it and AD-54 exports by it.
// They sit in `(app)` but outside `(main)`, so the tab bar is hidden on them.
export default function AdminLogsLayout() {
  return (
    <AuditFilterProvider>
      <Stack screenOptions={{ headerShown: false }}>
        {/* AD-53 is a sheet over AD-50 in the design: the screen draws its own dimmed backdrop. */}
        <Stack.Screen name="filter" options={{ presentation: 'transparentModal', animation: 'fade' }} />
      </Stack>
    </AuditFilterProvider>
  );
}
