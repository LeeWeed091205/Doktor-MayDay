import type { ComponentProps } from 'react';

import { AdminLoadError, AdminResourceView } from '@/admin/components/states';
import { ApiError } from '@/shared/api/client';

/** The Vietnamese sentence of a backend error (`ApiError.message`), or a general one for anything else. */
export function backendErrorMessage(error: unknown): string {
  return error instanceof ApiError && error.message !== '' ? error.message : 'Đã có lỗi. Vui lòng thử lại.';
}

/**
 * `AdminResourceView` for screens that only run on the backend: a failed load shows the backend's own sentence (for a 1005
 * it carries the "Mã tra cứu" to send to the backend team). The mock screens keep `AdminResourceView` and its fixed text.
 */
export function BackendResourceView<T>(props: ComponentProps<typeof AdminResourceView<T>>) {
  const { state, reload } = props.resource;

  if (state.kind === 'error') {
    return <AdminLoadError title={props.errorTitle} message={backendErrorMessage(state.error)} onRetry={reload} />;
  }
  return <AdminResourceView {...props} />;
}
