import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { sanitizeForMeta } from '$lib/utils/sanitize-meta';
import { hasProjectAccess } from '$lib/server/access-control';
import { getRunResultsForRun } from '$lib/server/run-results';
import type { PageMetaTags } from '$lib/types/meta';

export const load: PageServerLoad = async ({ locals, params }) => {
	const userId = locals.userId;

	if (!userId) {
		throw redirect(302, '/login');
	}

	const { runId } = params;

	const [testRun, user] = await Promise.all([
		db.testRun.findUnique({
			where: { id: runId },
			include: {
				project: {
					select: {
						id: true,
						name: true,
						key: true,
						createdBy: true,
						teamId: true
					}
				},
				environment: {
					select: {
						id: true,
						name: true,
						description: true
					}
				},
				milestone: {
					select: {
						id: true,
						name: true,
						dueDate: true,
						status: true
					}
				},
				creator: {
					select: {
						id: true,
						firstName: true,
						lastName: true,
						email: true
					}
				}
			}
		}),
		db.user.findUnique({
			where: { id: userId },
			select: {
				id: true,
				teamId: true
			}
		})
	]);

	if (!testRun) {
		throw error(404, { message: 'Test run not found' });
	}

	if (!user) {
		throw error(401, { message: 'User not found' });
	}

	// Check access: user must be creator or team member
	if (!hasProjectAccess(testRun.project, user)) {
		throw error(403, { message: 'You do not have access to this test run' });
	}

	const [stats, totalResults, initialResults] = await Promise.all([
		db.testResult.groupBy({
			by: ['status'],
			where: { testRunId: runId },
			_count: true
		}),
		db.testResult.count({
			where: { testRunId: runId }
		}),
		getRunResultsForRun(runId, {
			page: 1,
			limit: 50
		})
	]);

	const statusCounts = stats.reduce(
		(acc, stat) => {
			acc[stat.status] = stat._count;
			return acc;
		},
		{} as Record<string, number>
	);

	const pageMetaTags: PageMetaTags = {
		title: `${sanitizeForMeta(testRun.name)} - Test Run`,
		description:
			sanitizeForMeta(testRun.description) ||
			`Test results for ${sanitizeForMeta(testRun.name)} in ${sanitizeForMeta(testRun.project.name)}. Analyze failures and track progress.`
	};

	return {
		testRun,
		stats: {
			total: totalResults,
			passed: statusCounts.PASSED || 0,
			failed: statusCounts.FAILED || 0,
			blocked: statusCounts.BLOCKED || 0,
			skipped: statusCounts.SKIPPED || 0,
			retest: statusCounts.RETEST || 0,
			untested: statusCounts.UNTESTED || 0
		},
		initialResults,
		pageMetaTags
	};
};
