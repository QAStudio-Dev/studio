import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';

export const load: PageServerLoad = async ({ locals }) => {
	const { userId } = locals.auth() || {};

	if (!userId) {
		throw redirect(302, '/login');
	}

	// Profile shell only — team/integrations/api-keys load on their own routes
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
					name: true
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
			title: 'Settings',
			description:
				'Configure your account settings, manage API keys for automation, invite and organize team members, and set up integrations with external tools like Jira and Twilio.'
		}
	};
};
