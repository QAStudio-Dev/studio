import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import {
	ANALYTICS_DEFAULT_DAYS,
	getReportsAnalytics,
	type ReportsAnalytics
} from '$lib/server/reports-analytics';

export const load: PageServerLoad = async ({ locals, url }) => {
	const userId = locals.userId;

	if (!userId) {
		throw redirect(303, '/login');
	}

	const user = await db.user.findUnique({
		where: { id: userId },
		select: { teamId: true }
	});

	const projects = await db.project.findMany({
		where: {
			OR: [{ createdBy: userId }, { teamId: user?.teamId || undefined }]
		},
		select: {
			id: true,
			name: true,
			key: true
		},
		orderBy: {
			createdAt: 'desc'
		}
	});

	const queryProjectId = url.searchParams.get('projectId');
	const preferredId =
		(queryProjectId && projects.some((p) => p.id === queryProjectId) && queryProjectId) ||
		projects[0]?.id ||
		null;

	let initialAnalytics: ReportsAnalytics | null = null;
	if (preferredId) {
		initialAnalytics = await getReportsAnalytics(preferredId, ANALYTICS_DEFAULT_DAYS);
	}

	return {
		projects,
		initialProjectId: preferredId,
		initialDays: ANALYTICS_DEFAULT_DAYS,
		initialAnalytics
	};
};
