import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';

export const load: PageServerLoad = async ({ locals }) => {
	const { userId } = locals.auth() || {};

	if (!userId) {
		throw redirect(302, '/login');
	}

	const user = await db.user.findUnique({
		where: { id: userId },
		select: {
			id: true,
			email: true,
			firstName: true,
			lastName: true,
			role: true,
			teamId: true,
			imageUrl: true,
			team: {
				select: {
					id: true,
					name: true,
					description: true,
					plan: true,
					members: {
						select: {
							id: true,
							email: true,
							firstName: true,
							lastName: true,
							role: true,
							createdAt: true
						}
					},
					subscription: true
				}
			}
		}
	});

	if (!user) {
		throw redirect(302, '/login');
	}

	if (!user.team) {
		throw redirect(302, '/settings');
	}

	return {
		user,
		pageMetaTags: {
			title: 'Team Settings',
			description: 'Manage team members, seats, and billing for your QA Studio team.'
		}
	};
};
