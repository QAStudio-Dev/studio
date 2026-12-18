import { beforeEach, describe, expect, it, vi } from 'vitest';

const { countMock, findManyMock } = vi.hoisted(() => ({
	countMock: vi.fn(),
	findManyMock: vi.fn()
}));

vi.mock('$lib/server/db', () => ({
	db: {
		testResult: {
			count: countMock,
			findMany: findManyMock
		}
	}
}));

import { getRunResultsForRun } from './run-results';

describe('getRunResultsForRun', () => {
	beforeEach(() => {
		countMock.mockReset();
		findManyMock.mockReset();
		countMock.mockResolvedValue(1);
		findManyMock.mockResolvedValue([
			{
				id: 'tr_1',
				testCaseId: 'tc_1',
				testRunId: 'run_1',
				status: 'PASSED',
				fullTitle: 'Suite > Example',
				comment: null,
				duration: 12,
				retry: 0,
				projectName: null,
				executedBy: 'user_1',
				executedAt: new Date('2026-01-01T00:00:00.000Z'),
				createdAt: new Date('2026-01-01T00:00:00.000Z'),
				updatedAt: new Date('2026-01-01T00:00:00.000Z'),
				testCase: {
					id: 'tc_1',
					title: 'Example',
					priority: 'MEDIUM',
					type: 'E2E',
					automationStatus: 'AUTOMATED',
					suite: { id: 's1', name: 'Suite', parent: null }
				},
				executor: {
					id: 'user_1',
					firstName: 'A',
					lastName: 'B',
					email: 'a@example.com'
				},
				_count: { attachments: 0, steps: 0 }
			}
		]);
	});

	it('uses a slim select for the default list (no error TEXT columns)', async () => {
		const result = await getRunResultsForRun('run_1', { page: 1, limit: 50 });

		expect(countMock).toHaveBeenCalledOnce();
		expect(findManyMock).toHaveBeenCalledOnce();
		const select = findManyMock.mock.calls[0][0].select;
		expect(select.stackTrace).toBeUndefined();
		expect(select.errorMessage).toBeUndefined();
		expect(select.errorSnippet).toBeUndefined();
		expect(select.errorLocation).toBeUndefined();
		expect(select.testCase.select.description).toBeUndefined();
		expect(select.attachments).toBeUndefined();
		expect(select.steps).toBeUndefined();

		expect(result.testResults[0].stackTrace).toBeNull();
		expect(result.testResults[0].errorMessage).toBeNull();
		expect(result.testResults[0].testCase.description).toBeNull();
		expect(result.testResults[0].testCase.suitePath).toEqual([{ id: 's1', name: 'Suite' }]);
		expect(result.pagination).toEqual({ page: 1, limit: 50, total: 1, totalPages: 1 });
	});

	it('includes error fields and attachments/steps for detail fetches', async () => {
		findManyMock.mockResolvedValue([
			{
				id: 'tr_1',
				testCaseId: 'tc_1',
				testRunId: 'run_1',
				status: 'FAILED',
				fullTitle: 'Suite > Example',
				comment: null,
				duration: 12,
				stackTrace: 'Error: boom',
				errorMessage: 'boom',
				errorSnippet: 'expect(1).toBe(2)',
				errorLocation: { file: 'a.ts', line: 1 },
				retry: 0,
				projectName: null,
				executedBy: 'user_1',
				executedAt: new Date('2026-01-01T00:00:00.000Z'),
				createdAt: new Date('2026-01-01T00:00:00.000Z'),
				updatedAt: new Date('2026-01-01T00:00:00.000Z'),
				testCase: {
					id: 'tc_1',
					title: 'Example',
					description: 'Detailed description',
					priority: 'MEDIUM',
					type: 'E2E',
					automationStatus: 'AUTOMATED',
					suite: { id: 's1', name: 'Suite', parent: null }
				},
				executor: {
					id: 'user_1',
					firstName: 'A',
					lastName: 'B',
					email: 'a@example.com'
				},
				attachments: [],
				steps: [],
				_count: { attachments: 0, steps: 0 }
			}
		]);

		const result = await getRunResultsForRun('run_1', {
			resultId: 'tr_1',
			include: 'attachments,steps',
			limit: 1
		});

		const select = findManyMock.mock.calls[0][0].select;
		expect(select.stackTrace).toBe(true);
		expect(select.errorMessage).toBe(true);
		expect(select.testCase.select.description).toBe(true);
		expect(select.attachments).toBeDefined();
		expect(select.steps).toBeDefined();

		expect(result.testResults[0].stackTrace).toBe('Error: boom');
		expect(result.testResults[0].errorMessage).toBe('boom');
		expect(result.testResults[0].testCase.description).toBe('Detailed description');
	});
});
