import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';

export const load: PageServerLoad = async ({ locals }) => {
	const { userId } = locals.auth() || {};

	if (!userId) {
		throw redirect(302, '/login');
	}

	const [user, apiKeys] = await Promise.all([
		db.user.findUnique({
			where: { id: userId },
			select: {
				id: true,
				email: true,
				firstName: true,
				lastName: true,
				team: { select: { id: true, name: true } }
			}
		}),
		db.apiKey.findMany({
			where: { userId },
			select: {
				id: true,
				name: true,
				prefix: true,
				lastUsedAt: true,
				expiresAt: true,
				createdAt: true
			},
			orderBy: {
				createdAt: 'desc'
			}
		})
	]);

	if (!user) {
		throw redirect(302, '/login');
	}

	return {
		user,
		apiKeys,
		pageMetaTags: {
			title: 'API Keys',
			description: 'Manage API keys for Playwright reporters and automation.'
		}
	};
};
