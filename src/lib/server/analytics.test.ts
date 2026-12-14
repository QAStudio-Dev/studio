import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GET } from '../../routes/api/reports/analytics/+server';
import { db } from '$lib/server/db';
import type { RequestEvent } from '@sveltejs/kit';

vi.mock('$lib/server/auth', () => ({
	requireAuth: vi.fn()
}));

vi.mock('$lib/server/db', () => ({
	db: {
		user: {
			findUnique: vi.fn()
		},
		project: {
			findUnique: vi.fn()
		},
		testRun: {
			findMany: vi.fn()
		},
		testResult: {
			groupBy: vi.fn()
		},
		testCase: {
			findMany: vi.fn()
		}
	}
}));

import { requireAuth } from '$lib/server/auth';

describe('GET /api/reports/analytics', () => {
	const mockUserId = 'user-123';
	const mockProjectId = 'project-123';
	const mockTeamId = 'team-123';

	const createMockEvent = (searchParams: Record<string, string>) =>
		({
			url: new URL(
				`http://localhost/api/reports/analytics?${new URLSearchParams(searchParams).toString()}`
			),
			locals: { userId: mockUserId }
		}) as any as RequestEvent<Record<string, string>, '/api/reports/analytics'>;

	function mockAccess() {
		vi.mocked(db.user.findUnique).mockResolvedValue({
			id: mockUserId,
			teamId: mockTeamId
		} as any);
		vi.mocked(db.project.findUnique).mockResolvedValue({
			id: mockProjectId,
			createdBy: mockUserId,
			teamId: mockTeamId
		} as any);
	}

	function mockEmptyAggregates() {
		vi.mocked(db.testRun.findMany).mockResolvedValue([]);
		vi.mocked(db.testResult.groupBy).mockResolvedValue([]);
		vi.mocked(db.testCase.findMany).mockResolvedValue([]);
	}

	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(requireAuth).mockResolvedValue(mockUserId);
	});

	it('requires authentication', async () => {
		vi.mocked(requireAuth).mockRejectedValue(new Error('Unauthorized'));
		const event = createMockEvent({ projectId: mockProjectId });
		await expect(GET(event)).rejects.toThrow('Unauthorized');
	});

	it('requires projectId parameter', async () => {
		const event = createMockEvent({});
		const response = await GET(event);
		const data = await response.json();
		expect(response.status).toBe(400);
		expect(data.error).toBe('projectId is required');
	});

	it('returns 404 for non-existent project', async () => {
		vi.mocked(db.user.findUnique).mockResolvedValue({
			id: mockUserId,
			teamId: mockTeamId
		} as any);
		vi.mocked(db.project.findUnique).mockResolvedValue(null);
		const event = createMockEvent({ projectId: mockProjectId });
		const response = await GET(event);
		const data = await response.json();
		expect(response.status).toBe(404);
		expect(data.error).toBe('Project not found');
	});

	it('returns 403 for unauthorized project access', async () => {
		vi.mocked(db.user.findUnique).mockResolvedValue({
			id: mockUserId,
			teamId: null
		} as any);
		vi.mocked(db.project.findUnique).mockResolvedValue({
			id: mockProjectId,
			createdBy: 'different-user',
			teamId: null
		} as any);
		const event = createMockEvent({ projectId: mockProjectId });
		const response = await GET(event);
		const data = await response.json();
		expect(response.status).toBe(403);
		expect(data.error).toBe('Access denied');
	});

	it('validates days parameter within bounds', async () => {
		mockAccess();
		mockEmptyAggregates();

		const event1 = createMockEvent({ projectId: mockProjectId, days: '500' });
		expect((await (await GET(event1)).json()).dateRange.days).toBe(365);

		const event2 = createMockEvent({ projectId: mockProjectId, days: '0' });
		expect((await (await GET(event2)).json()).dateRange.days).toBe(1);

		const event3 = createMockEvent({ projectId: mockProjectId, days: '30' });
		expect((await (await GET(event3)).json()).dateRange.days).toBe(30);
	});

	it('calculates pass rate correctly from groupBy aggregates', async () => {
		mockAccess();
		vi.mocked(db.testRun.findMany).mockResolvedValue([
			{ id: 'run-1', createdAt: new Date(), status: 'COMPLETED' }
		] as any);
		vi.mocked(db.testResult.groupBy)
			.mockResolvedValueOnce([]) // run status groups
			.mockResolvedValueOnce([
				{
					testCaseId: 'case-1',
					status: 'PASSED',
					_count: 2,
					_avg: { duration: 1500 },
					_max: { duration: 2000 }
				},
				{
					testCaseId: 'case-3',
					status: 'FAILED',
					_count: 1,
					_avg: { duration: 500 },
					_max: { duration: 500 }
				}
			] as any)
			.mockResolvedValueOnce([]); // retries
		vi.mocked(db.testCase.findMany).mockResolvedValue([
			{ id: 'case-3', title: 'Test 3' }
		] as any);

		const response = await GET(createMockEvent({ projectId: mockProjectId }));
		const data = await response.json();

		expect(data.stats.totalTests).toBe(3);
		expect(data.stats.passedTests).toBe(2);
		expect(data.stats.failedTests).toBe(1);
		expect(data.stats.passRate).toBeCloseTo(66.67, 1);
	});

	it('identifies flaky tests (10-90% failure rate)', async () => {
		mockAccess();
		vi.mocked(db.testRun.findMany).mockResolvedValue([
			{ id: 'run-1', createdAt: new Date(), status: 'COMPLETED' }
		] as any);
		vi.mocked(db.testResult.groupBy)
			.mockResolvedValueOnce([])
			.mockResolvedValueOnce([
				{
					testCaseId: 'flaky-test',
					status: 'PASSED',
					_count: 5,
					_avg: { duration: 1000 },
					_max: { duration: 1000 }
				},
				{
					testCaseId: 'flaky-test',
					status: 'FAILED',
					_count: 5,
					_avg: { duration: 1000 },
					_max: { duration: 1000 }
				}
			] as any)
			.mockResolvedValueOnce([]);
		vi.mocked(db.testCase.findMany).mockResolvedValue([
			{ id: 'flaky-test', title: 'Flaky Test' }
		] as any);

		const data = await (await GET(createMockEvent({ projectId: mockProjectId }))).json();
		expect(data.flakyTests).toHaveLength(1);
		expect(data.flakyTests[0].title).toBe('Flaky Test');
		expect(data.flakyTests[0].failureRate).toBe(50);
	});

	it('calculates problem scores correctly', async () => {
		mockAccess();
		vi.mocked(db.testRun.findMany).mockResolvedValue([
			{ id: 'run-1', createdAt: new Date(), status: 'COMPLETED' }
		] as any);
		vi.mocked(db.testResult.groupBy)
			.mockResolvedValueOnce([])
			.mockResolvedValueOnce([
				{
					testCaseId: 'case-a',
					status: 'FAILED',
					_count: 2,
					_avg: { duration: 100 },
					_max: { duration: 100 }
				},
				{
					testCaseId: 'case-b',
					status: 'PASSED',
					_count: 1,
					_avg: { duration: 100 },
					_max: { duration: 100 }
				}
			] as any)
			.mockResolvedValueOnce([{ testCaseId: 'case-b', _count: 3 }] as any);
		vi.mocked(db.testCase.findMany).mockResolvedValue([
			{ id: 'case-a', title: 'A' },
			{ id: 'case-b', title: 'B' }
		] as any);

		const data = await (await GET(createMockEvent({ projectId: mockProjectId }))).json();
		// case-a: 2 failures * 2 + 0 retries = 4
		// case-b: 0 failures * 2 + 3 retries = 3
		expect(data.problematicTests[0].id).toBe('case-a');
		expect(data.problematicTests[0].problemScore).toBe(4);
		expect(data.problematicTests[1].problemScore).toBe(3);
	});

	it('does not load nested result graphs on test runs', async () => {
		mockAccess();
		mockEmptyAggregates();
		await GET(createMockEvent({ projectId: mockProjectId }));
		expect(vi.mocked(db.testRun.findMany)).toHaveBeenCalledWith(
			expect.objectContaining({
				select: expect.objectContaining({
					id: true,
					status: true,
					createdAt: true
				})
			})
		);
		const selectArg = vi.mocked(db.testRun.findMany).mock.calls[0][0] as any;
		expect(selectArg.select.results).toBeUndefined();
	});
});
