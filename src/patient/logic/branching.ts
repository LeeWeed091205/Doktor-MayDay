/** The two ways the declaration goes on after the 6-week question (BN-15). */
export type IntakeBranch = 'A' | 'B';

/**
 * Under 6 weeks is acute urticaria (Nhánh A, as BN-15 shows); 6 weeks or more is chronic (Nhánh B).
 * [Inference]: the design only draws Nhánh A on BN-15; B for 6 weeks or more follows from the names of the two branches
 * in its index ("Nhánh A · Mày đay cấp", "Nhánh B · Mày đay mạn"). Needs a clinician's check.
 */
export function branchFor(over6Weeks: boolean): IntakeBranch {
  return over6Weeks ? 'B' : 'A';
}

export const BRANCH_LABEL: Record<IntakeBranch, string> = {
  A: 'Nhánh A · Mày đay cấp',
  B: 'Nhánh B · Mày đay mạn',
};
