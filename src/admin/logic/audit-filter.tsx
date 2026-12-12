import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { DEFAULT_AUDIT_FILTER, type AuditFilter, type AuditRange } from '@/admin/api/audit';

/** Label of each range, as the chips of AD-50 and AD-53 write it. */
export const AUDIT_RANGE_LABELS: Record<AuditRange, string> = {
  today: 'Hôm nay',
  '7d': '7 ngày',
  '30d': '30 ngày',
  custom: 'Tuỳ chọn',
};

/** The filter with nothing chosen: today, any action, any role, any resource, no search text. */
export const CLEARED_AUDIT_FILTER: AuditFilter = { range: 'today', actions: [], roles: [], resource: 'Tất cả', query: '' };

type AuditFilterContextValue = {
  filter: AuditFilter;
  setFilter: (next: AuditFilter) => void;
  /** Back to the state with no filter chosen. */
  clear: () => void;
};

const AuditFilterContext = createContext<AuditFilterContextValue | null>(null);

/** Holds the audit filter that AD-50, AD-53 and AD-54 share. Wrap the `logs/` route group with it. */
export function AuditFilterProvider({ children }: { children: ReactNode }) {
  const [filter, setFilter] = useState<AuditFilter>(DEFAULT_AUDIT_FILTER);
  const clear = useCallback(() => setFilter(CLEARED_AUDIT_FILTER), []);
  const value = useMemo(() => ({ filter, setFilter, clear }), [filter, clear]);

  return <AuditFilterContext.Provider value={value}>{children}</AuditFilterContext.Provider>;
}

export function useAuditFilter(): AuditFilterContextValue {
  const value = useContext(AuditFilterContext);
  if (!value) {
    throw new Error('useAuditFilter must be used inside AuditFilterProvider.');
  }
  return value;
}

/**
 * Words of a filter for the chips of AD-50 and the summary of AD-54: "Hôm nay", "Sửa, Xoá, Xuất", "Bác sĩ". `actions` and
 * `roles` are empty strings when nothing is chosen. `groupCount` is the number on the filter button: the range always
 * counts (it always has a value), the other groups count when they narrow the list.
 */
export function describeFilter(filter: AuditFilter): { range: string; actions: string; roles: string; groupCount: number } {
  const groups = [true, filter.actions.length > 0, filter.roles.length > 0, filter.resource !== DEFAULT_AUDIT_FILTER.resource];

  return {
    range: AUDIT_RANGE_LABELS[filter.range],
    actions: filter.actions.join(', '),
    roles: filter.roles.join(', '),
    groupCount: groups.filter(Boolean).length,
  };
}
