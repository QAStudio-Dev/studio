import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAuth } from '$lib/server/auth';
import { getRunsListForUser } from '$lib/server/runs-list';

/**
 * Get test runs with pagination, search, and filters
 * GET /api/runs/list
 *
 * Query params:
 * - page: number (default: 1)
 * - limit: number (default: 20, max: 100)
 * - search: string (search in name and description)
 * - projectId: string (filter by project)
 * - status: RunStatus (filter by status)
 * - environmentId: string (filter by environment)
 * - milestoneId: string (filter by milestone)
 */
export const GET: RequestHandler = async (event) => {
	const userId = await requireAuth(event);

	const url = new URL(event.request.url);
	const page = Math.max(1, parseInt(url.searchParams.get('page') || '1'));
	const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') || '20')));
	const search = url.searchParams.get('search') || '';
	const projectId = url.searchParams.get('projectId') || undefined;
	const status = url.searchParams.get('status') || undefined;
	const environmentId = url.searchParams.get('environmentId') || undefined;
	const milestoneId = url.searchParams.get('milestoneId') || undefined;

	const result = await getRunsListForUser(userId, {
		page,
		limit,
		search,
		projectId,
		status,
		environmentId,
		milestoneId
	});

	return json(result);
};
