import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { sanitizeForMeta } from '$lib/utils/sanitize-meta';
import { hasProjectAccess } from '$lib/server/access-control';
import type { PageMetaTags } from '$lib/types/meta';

const UNCATEGORIZED_PAGE_SIZE = 50;

export const load: PageServerLoad = async ({ params, locals }) => {
	const userId = locals.userId;

	if (!userId) {
		throw redirect(302, '/login');
	}

	// List view only — long text fields load on modal/detail fetch
	const testCaseListSelect = {
		id: true,
		title: true,
		priority: true,
		type: true,
		automationStatus: true,
		suiteId: true,
		order: true,
		projectId: true
	} as const;

	const [project, user] = await Promise.all([
		db.project.findUnique({
			where: { id: params.projectId },
			select: {
				id: true,
				name: true,
				key: true,
				description: true,
				createdBy: true,
				teamId: true,
				creator: {
					select: {
						id: true,
						email: true,
						firstName: true,
						lastName: true
					}
				}
			}
		}),
		db.user.findUnique({
			where: { id: userId },
			select: { id: true, teamId: true }
		})
	]);

	if (!project) {
		throw error(404, {
			message: 'Project not found'
		});
	}

	if (!user) {
		throw error(401, { message: 'User not found' });
	}

	if (!hasProjectAccess(project, user)) {
		throw error(403, {
			message: 'You do not have access to this project'
		});
	}

	const [testSuites, caseCounts, uncategorizedCases, totalTestCases, totalTestRuns] =
		await Promise.all([
			db.testSuite.findMany({
				where: { projectId: project.id },
				orderBy: { order: 'asc' },
				select: {
					id: true,
					name: true,
					order: true,
					projectId: true,
					parentId: true
				}
			}),
			db.testCase.groupBy({
				by: ['suiteId'],
				where: { projectId: project.id },
				_count: { _all: true }
			}),
			db.testCase.findMany({
				where: { projectId: project.id, suiteId: null },
				orderBy: { order: 'asc' },
				take: UNCATEGORIZED_PAGE_SIZE,
				select: testCaseListSelect
			}),
			db.testCase.count({ where: { projectId: project.id } }),
			db.testRun.count({ where: { projectId: project.id } })
		]);

	const countsBySuite = new Map<string | null, number>();
	for (const row of caseCounts) {
		countsBySuite.set(row.suiteId, row._count._all);
	}

	const uncategorizedCount = countsBySuite.get(null) ?? 0;

	const testSuitesWithCounts = testSuites.map((suite) => ({
		...suite,
		caseCount: countsBySuite.get(suite.id) ?? 0,
		// Cases load on expand via GET /api/projects/:id/cases
		testCases: [] as typeof uncategorizedCases
	}));

	const stats = {
		totalTestCases,
		totalTestRuns,
		totalSuites: testSuites.length
	};

	const pageMetaTags: PageMetaTags = {
		title: `Test Cases - ${sanitizeForMeta(project.name)}`,
		description: `Manage test cases for ${sanitizeForMeta(project.name)} (${sanitizeForMeta(project.key)}). Define steps, set priorities, and track coverage.`
	};

	return {
		project: {
			...project,
			testSuites: testSuitesWithCounts,
			testCases: uncategorizedCases
		},
		stats,
		uncategorizedCount,
		uncategorizedHasMore: uncategorizedCases.length < uncategorizedCount,
		currentUser: user,
		pageMetaTags
	};
};
