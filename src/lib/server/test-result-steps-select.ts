/**
 * Nested step depth for Prisma. TestStepsViewer renders nested childSteps recursively.
 */
import type { Prisma } from '$prisma/client';

/** Root + this many nested childSteps levels (grandchildren, etc.). */
export const TEST_STEP_NESTING_DEPTH = 3;

const testStepFieldsSelect = {
	id: true,
	stepNumber: true,
	title: true,
	category: true,
	status: true,
	duration: true,
	error: true,
	stackTrace: true,
	location: true
} satisfies Prisma.TestStepResultSelect;

function buildStepSelect(depth: number): Prisma.TestStepResultSelect {
	if (depth <= 0) {
		return { ...testStepFieldsSelect };
	}
	return {
		...testStepFieldsSelect,
		childSteps: {
			orderBy: { stepNumber: 'asc' as const },
			select: buildStepSelect(depth - 1)
		}
	};
}

export const testResultStepsInclude = {
	where: { parentStepId: null },
	orderBy: { stepNumber: 'asc' as const },
	include: {
		childSteps: {
			orderBy: { stepNumber: 'asc' as const },
			include: {
				childSteps: {
					orderBy: { stepNumber: 'asc' as const },
					include: {
						childSteps: {
							orderBy: { stepNumber: 'asc' as const }
						}
					}
				}
			}
		}
	}
} as const;

export const testResultStepsSelect = {
	where: { parentStepId: null },
	orderBy: { stepNumber: 'asc' as const },
	select: buildStepSelect(TEST_STEP_NESTING_DEPTH)
} as const;
