import type { SessionEndReason } from '@/shared/api/client';

/**
 * The copy of the expired screens when the account signed in on another device. The backend keeps one session per account:
 * signing in elsewhere, or changing the password, ends this one (401, code 1002, with its own sentence).
 */
export const SESSION_REPLACED_COPY = {
  title: 'Tài khoản đã đăng nhập trên thiết bị khác',
  message:
    'Mỗi tài khoản chỉ dùng được trên một thiết bị. Phiên trên thiết bị này đã kết thúc vì tài khoản vừa đăng nhập ở nơi khác hoặc mật khẩu đã được đổi. Nếu không phải bạn, hãy đăng nhập lại và đổi mật khẩu ngay.',
} as const;

/** The `reason` param the root layout passes to the expired screens; anything else counts as a plain expiry. */
export function toSessionEndReason(value: string | string[] | undefined): SessionEndReason {
  return value === 'replaced' ? 'replaced' : 'expired';
}
