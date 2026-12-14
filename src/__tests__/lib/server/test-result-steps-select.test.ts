import { describe, it, expect } from 'vitest';
import {
	testResultStepsSelect,
	TEST_STEP_NESTING_DEPTH
} from '$lib/server/test-result-steps-select';

const VALID_TEST_STEP_RESULT_FIELDS = new Set([
	'id',
	'stepNumber',
	'title',
	'category',
	'status',
	'duration',
	'error',
	'stackTrace',
	'startTime',
	'location',
	'comment',
	'parentStepId',
	'testResultId',
	'createdAt',
	'childSteps'
]);

const REMOVED_FIELDS = ['description', 'errorMessage'];

function collectSelectKeys(select: Record<string, unknown>): string[] {
	return Object.keys(select).filter((key) => key !== 'childSteps');
}

function nestingDepth(select: Record<string, unknown>, depth = 0): number {
	const child = select.childSteps as { select?: Record<string, unknown> } | undefined;
	if (!child?.select) return depth;
	return nestingDepth(child.select, depth + 1);
}

describe('testResultStepsSelect', () => {
	it('uses current TestStepResult field names', () => {
		const parentKeys = collectSelectKeys(
			testResultStepsSelect.select as Record<string, unknown>
		);
		const childSelect = (
			testResultStepsSelect.select as { childSteps: { select: Record<string, unknown> } }
		).childSteps.select;
		const childKeys = collectSelectKeys(childSelect);

		for (const key of [...parentKeys, ...childKeys]) {
			expect(VALID_TEST_STEP_RESULT_FIELDS.has(key)).toBe(true);
		}

		expect(parentKeys).toContain('title');
		expect(parentKeys).toContain('error');
		expect(parentKeys).toContain('category');
	});

	it('does not use removed schema field names', () => {
		const parentKeys = collectSelectKeys(
			testResultStepsSelect.select as Record<string, unknown>
		);
		const childSelect = (
			testResultStepsSelect.select as { childSteps: { select: Record<string, unknown> } }
		).childSteps.select;
		const childKeys = collectSelectKeys(childSelect);

		for (const key of [...parentKeys, ...childKeys]) {
			expect(REMOVED_FIELDS).not.toContain(key);
		}
	});

	it('nests childSteps beyond one level', () => {
		const depth = nestingDepth(testResultStepsSelect.select as Record<string, unknown>);
		expect(depth).toBe(TEST_STEP_NESTING_DEPTH);
		expect(depth).toBeGreaterThan(1);
	});
});
