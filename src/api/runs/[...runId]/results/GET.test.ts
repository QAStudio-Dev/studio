import { describe, expect, it } from 'vitest';
import { Output, Query } from './GET';

describe('run results GET Query', () => {
	it('defaults to page size 50 with max 200', () => {
		const parsed = Query.parse({});
		expect(parsed.page).toBe(1);
		expect(parsed.limit).toBe(50);

		expect(() => Query.parse({ limit: '201' })).toThrow();
		expect(Query.parse({ limit: '200' }).limit).toBe(200);
	});

	it('accepts include and resultId for lazy detail fetches', () => {
		const parsed = Query.parse({
			include: 'attachments,steps',
			resultId: 'tr_123'
		});
		expect(parsed.include).toBe('attachments,steps');
		expect(parsed.resultId).toBe('tr_123');
	});
});

describe('run results GET Output', () => {
	const baseResult = {
		id: 'tr_1',
		testCaseId: 'tc_1',
		testRunId: 'run_1',
		status: 'FAILED' as const,
		fullTitle: null,
		comment: null,
		duration: 10,
		stackTrace: null,
		errorMessage: null,
		errorSnippet: null,
		errorLocation: null,
		retry: 0,
		projectName: null,
		metadata: null,
		consoleOutput: null,
		executedBy: 'user_1',
		executedAt: '2026-01-01T00:00:00.000Z',
		createdAt: '2026-01-01T00:00:00.000Z',
		updatedAt: '2026-01-01T00:00:00.000Z',
		testCase: {
			id: 'tc_1',
			title: 'Example',
			description: null,
			priority: 'MEDIUM' as const,
			type: 'E2E' as const,
			automationStatus: 'AUTOMATED' as const,
			suitePath: []
		},
		_count: { attachments: 0, steps: 1 }
	};

	it('accepts list rows with null error fields (slim list payload)', () => {
		const parsed = Output.parse({
			testResults: [baseResult],
			pagination: { page: 1, limit: 50, total: 1, totalPages: 1 }
		});
		expect(parsed.testResults[0].stackTrace).toBeNull();
		expect(parsed.testResults[0].errorMessage).toBeNull();
		expect(parsed.testResults[0].testCase.description).toBeNull();
	});

	it('accepts nested steps with stackTrace, location, and childSteps', () => {
		const parsed = Output.parse({
			testResults: [
				{
					...baseResult,
					stackTrace: 'Error: boom',
					errorMessage: 'boom',
					steps: [
						{
							id: 'step_1',
							stepNumber: 1,
							title: 'Root',
							category: null,
							status: 'FAILED',
							duration: 1,
							error: 'boom',
							stackTrace: 'Error: boom',
							location: { file: 'a.ts', line: 1 },
							childSteps: [
								{
									id: 'step_1_1',
									stepNumber: 1,
									title: 'Child',
									category: null,
									status: 'FAILED',
									duration: 1,
									error: null,
									stackTrace: null,
									location: null,
									childSteps: [
										{
											id: 'step_1_1_1',
											stepNumber: 1,
											title: 'Grandchild',
											category: null,
											status: 'FAILED',
											duration: 1,
											error: null,
											stackTrace: null,
											location: null
										}
									]
								}
							]
						}
					]
				}
			],
			pagination: { page: 1, limit: 50, total: 1, totalPages: 1 }
		});
		expect(parsed.testResults[0].steps?.[0].childSteps).toHaveLength(1);
		expect(parsed.testResults[0].steps?.[0].stackTrace).toBe('Error: boom');
		expect(parsed.testResults[0].steps?.[0].childSteps?.[0].childSteps).toHaveLength(1);
		expect(parsed.testResults[0].steps?.[0].childSteps?.[0].childSteps?.[0].title).toBe(
			'Grandchild'
		);
	});
});
