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
					twilioEnabled: true,
					twilioPhoneNumber: true,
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
					subscription: true,
					integrations: {
						select: {
							id: true,
							type: true,
							name: true,
							status: true,
							config: true,
							installedBy: true,
							lastSyncedAt: true,
							createdAt: true
						},
						orderBy: { createdAt: 'desc' }
					}
				}
			}
		}
	});

	if (!user) {
		throw redirect(302, '/login');
	}

	return {
		user,
		pageMetaTags: {
			title: 'Integrations',
			description: 'Connect Slack, Jira, Twilio, and other tools to QA Studio.'
		}
	};
};
