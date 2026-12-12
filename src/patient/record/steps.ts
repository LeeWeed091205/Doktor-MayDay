import type { IntakeBranch } from '@/patient/branching';
import { schemaA } from '@/patient/record/schema-a';
import { schemaB } from '@/patient/record/schema-b';
import { schemaB34 } from '@/patient/record/schema-b34';
import { schemaB69 } from '@/patient/record/schema-b69';
import type { Step } from '@/patient/record/types';

export const STEPS: Step[] = [...schemaA, ...schemaB, ...schemaB34, ...schemaB69];

/** One screen of a section (the first by default), or undefined while no plan has written it yet. */
export function findStep(branch: IntakeBranch, section: string, page = 1): Step | undefined {
  return STEPS.find((step) => step.branch === branch && step.section === section && (step.page ?? 1) === page);
}

/** How many screens a section has: B.3 has 4, B.4 has 3, the others one. */
export function pageCount(branch: IntakeBranch, section: string): number {
  return Math.max(1, STEPS.filter((step) => step.branch === branch && step.section === section).length);
}
