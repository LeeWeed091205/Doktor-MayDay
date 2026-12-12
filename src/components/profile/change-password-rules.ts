// The four rules of the "change password" screen (BS-61), in the design's order. They differ from the rules of BS-04
// (`src/auth/password-rules.ts`), so this is a separate function and that file stays untouched.
export const CHANGE_PASSWORD_RULE_LABELS = [
  'Tối thiểu 8 ký tự',
  'Có chữ hoa, chữ thường và chữ số',
  'Khác mật khẩu hiện tại',
  'Hai mật khẩu trùng khớp',
] as const;

export type ChangePasswordRuleResult = {
  label: (typeof CHANGE_PASSWORD_RULE_LABELS)[number];
  passed: boolean;
  /** True once the field the rule is about has text: an unmet rule only turns red from then on. */
  touched: boolean;
};

/** One result per rule, in `CHANGE_PASSWORD_RULE_LABELS` order. */
export function checkChangePassword(current: string, next: string, confirm: string): ChangePasswordRuleResult[] {
  // Upper/lower case checks compare against case-mapped copies so accented letters count too.
  const passed = [
    next.length >= 8,
    next !== next.toLowerCase() && next !== next.toUpperCase() && /\d/.test(next),
    current.length > 0 && next !== current,
    confirm.length > 0 && confirm === next,
  ];
  const touched = [next.length > 0, next.length > 0, next.length > 0, confirm.length > 0];
  return CHANGE_PASSWORD_RULE_LABELS.map((label, index) => ({ label, passed: passed[index], touched: touched[index] }));
}

export function isChangePasswordValid(current: string, next: string, confirm: string): boolean {
  return checkChangePassword(current, next, confirm).every((rule) => rule.passed);
}
