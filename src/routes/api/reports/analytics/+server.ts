import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAuth } from '$lib/server/auth';
import { db } from '$lib/server/db';
import { clampAnalyticsDays, getReportsAnalytics } from '$lib/server/reports-analytics';

/**
 * Get analytics data for reports dashboard
 * GET /api/reports/analytics?projectId=xxx&days=7
 */
export const GET: RequestHandler = async (event) => {
	const userId = await requireAuth(event);

	const projectId = event.url.searchParams.get('projectId');
	const days = clampAnalyticsDays(event.url.searchParams.get('days'));

	if (!projectId) {
		return json({ error: 'projectId is required' }, { status: 400 });
	}

	const user = await db.user.findUnique({
		where: { id: userId },
		select: { teamId: true }
	});

	const project = await db.project.findUnique({
		where: { id: projectId },
		select: {
			id: true,
			createdBy: true,
			teamId: true
		}
	});

	if (!project) {
		return json({ error: 'Project not found' }, { status: 404 });
	}

	const hasAccess =
		project.createdBy === userId || (project.teamId && user?.teamId === project.teamId);

	if (!hasAccess) {
		return json({ error: 'Access denied' }, { status: 403 });
	}

	const analytics = await getReportsAnalytics(projectId, days);
	return json(analytics);
};
