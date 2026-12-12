// The four rules shown on the "new password" screen (BS-04), in the design's order.
export const PASSWORD_RULE_LABELS = [
  'Tối thiểu 8 ký tự',
  'Có chữ hoa và chữ thường',
  'Có ít nhất 1 chữ số',
  'Hai mật khẩu trùng khớp',
] as const;

export type PasswordRuleResult = {
  label: (typeof PASSWORD_RULE_LABELS)[number];
  passed: boolean;
};

/** One result per rule, in `PASSWORD_RULE_LABELS` order. */
export function checkPassword(password: string, confirm: string): PasswordRuleResult[] {
  // Upper/lower case checks compare against case-mapped copies so accented letters count too.
  const passed = [
    password.length >= 8,
    password !== password.toLowerCase() && password !== password.toUpperCase(),
    /\d/.test(password),
    confirm.length > 0 && confirm === password,
  ];
  return PASSWORD_RULE_LABELS.map((label, index) => ({ label, passed: passed[index] }));
}

export function isPasswordValid(password: string, confirm: string): boolean {
  return checkPassword(password, confirm).every((rule) => rule.passed);
}
