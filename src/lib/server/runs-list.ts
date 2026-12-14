import { db } from '$lib/server/db';
import { serializeDates } from '$lib/utils/date';

export type RunsListQuery = {
	page?: number;
	limit?: number;
	search?: string;
	projectId?: string;
	status?: string;
	environmentId?: string;
	milestoneId?: string;
};

export type RunsListResult = {
	testRuns: ReturnType<typeof serializeDates>;
	pagination: {
		page: number;
		limit: number;
		total: number;
		totalPages: number;
	};
};

/**
 * Paginated test runs with batched per-run result status counts (no N+1).
 */
export async function getRunsListForUser(
	userId: string,
	query: RunsListQuery = {}
): Promise<{
	testRuns: any[];
	pagination: {
		page: number;
		limit: number;
		total: number;
		totalPages: number;
	};
}> {
	const page = Math.max(1, query.page ?? 1);
	const limit = Math.min(100, Math.max(1, query.limit ?? 20));
	const search = query.search || '';
	const projectId = query.projectId;
	const status = query.status;
	const environmentId = query.environmentId;
	const milestoneId = query.milestoneId;
	const skip = (page - 1) * limit;

	const where: Record<string, unknown> = {};

	if (search) {
		where.OR = [
			{ name: { contains: search, mode: 'insensitive' } },
			{ description: { contains: search, mode: 'insensitive' } }
		];
	}

	if (status) {
		where.status = status;
	}

	if (environmentId) {
		where.environmentId = environmentId;
	}

	if (milestoneId) {
		where.milestoneId = milestoneId;
	}

	const user = await db.user.findUnique({
		where: { id: userId },
		select: { teamId: true }
	});

	const accessibleProjects = await db.project.findMany({
		where: {
			OR: [{ createdBy: userId }, ...(user?.teamId ? [{ teamId: user.teamId }] : [])]
		},
		select: { id: true }
	});

	const accessibleProjectIds = accessibleProjects.map((p) => p.id);

	if (projectId) {
		if (!accessibleProjectIds.includes(projectId)) {
			return {
				testRuns: [],
				pagination: { page, limit, total: 0, totalPages: 0 }
			};
		}
		where.projectId = projectId;
	} else {
		where.projectId = { in: accessibleProjectIds };
	}

	const total = await db.testRun.count({ where });

	const testRuns = await db.testRun.findMany({
		where,
		skip,
		take: limit,
		orderBy: { createdAt: 'desc' },
		include: {
			project: {
				select: {
					id: true,
					name: true,
					key: true
				}
			},
			environment: {
				select: {
					id: true,
					name: true
				}
			},
			milestone: {
				select: {
					id: true,
					name: true
				}
			},
			creator: {
				select: {
					id: true,
					firstName: true,
					lastName: true,
					email: true
				}
			},
			_count: {
				select: {
					results: true
				}
			}
		}
	});

	const runIds = testRuns.map((run) => run.id);
	const statusRows =
		runIds.length > 0
			? await db.testResult.groupBy({
					by: ['testRunId', 'status'],
					where: { testRunId: { in: runIds } },
					_count: true
				})
			: [];

	const statusByRun = new Map<string, Record<string, number>>();
	for (const row of statusRows) {
		const counts = statusByRun.get(row.testRunId) ?? {};
		counts[row.status] = row._count;
		statusByRun.set(row.testRunId, counts);
	}

	const testRunsWithStats = testRuns.map((testRun) => {
		const statusCounts = statusByRun.get(testRun.id) ?? {};

		return {
			...testRun,
			stats: {
				total: testRun._count.results,
				passed: statusCounts.PASSED || 0,
				failed: statusCounts.FAILED || 0,
				blocked: statusCounts.BLOCKED || 0,
				skipped: statusCounts.SKIPPED || 0,
				retest: statusCounts.RETEST || 0,
				untested: statusCounts.UNTESTED || 0
			}
		};
	});

	return {
		testRuns: serializeDates(testRunsWithStats),
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit)
		}
	};
}
