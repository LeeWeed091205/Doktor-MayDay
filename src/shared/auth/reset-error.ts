import { ApiError } from '@/shared/api/client';

export type ResetNotice = { title: string; message: string };

// Copy drafted by the agent: the design has no failure state for the reset flow. Needs designer sign-off.
/** Notice shown when a reset-flow request is rejected; an ApiError without a status means the network was unreachable. */
export function resetNotice(error: unknown, title: string): ResetNotice {
  const offline = error instanceof ApiError && error.status === undefined;
  return {
    title,
    message: offline ? 'Không có kết nối. Kiểm tra mạng và thử lại.' : 'Vui lòng thử lại sau ít phút.',
  };
}
