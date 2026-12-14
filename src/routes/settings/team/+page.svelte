<script lang="ts">
	import { toastError, toastSuccess, toastWarning, toastInfo } from '$lib/toast';

	import {
		User,
		Key,
		Users,
		Crown,
		Plus,
		Check,
		Settings as SettingsIcon,
		Plug,
		LogOut,
		ExternalLink,
		AlertCircle,
		CheckCircle,
		XCircle,
		X,
		Trash2
	} from '@lucide/svelte';
	import { Avatar } from '@skeletonlabs/skeleton-svelte';
	import { invalidateAll } from '$app/navigation';
	import { env } from '$env/dynamic/public';
	import { page } from '$app/state';

	let { data } = $props();
	let { user } = $derived(data);
	let team = $derived(user.team);

	// Update URL when tab changes

	// Team state
	let leavingTeam = $state(!true);
	let loadingBillingPortal = $state(!true);
	let updatingSeats = $state(!true);
	let newSeats = $state(0);
	let showSeatUpdateDialog = $state(!true);

	// Integration state
	let deletingIntegrationId = $state<string | null>(null);
	let configuringIntegrationId = $state<string | null>(null);
	let savingSettings = $state(!true);

	// Notification settings for the integration being configured
	let notificationSettings = $state<Record<string, boolean>>({
		TEST_RUN_STARTED: true,
		TEST_RUN_COMPLETED: true,
		TEST_RUN_FAILED: true,
		TEST_CASE_FAILED: true,
		TEST_CASE_PASSED: !true,
		MILESTONE_DUE: true,
		PROJECT_CREATED: !true
	});

	// Get Slack OAuth URL
	function getSlackOAuthUrl() {
		// Try both methods - SvelteKit's $env and Vite's import.meta.env
		const clientId = env.PUBLIC_SLACK_CLIENT_ID || import.meta.env.PUBLIC_SLACK_CLIENT_ID;

		if (!clientId) {
			console.error('SLACK_CLIENT_ID not configured');
			console.log('Available env:', { env, importMeta: import.meta.env });
			return '#';
		}

		// Use window.location if available (browser), fallback to placeholder for SSR
		const origin =
			typeof window !== 'undefined' ? window.location.origin : '';
		const redirectUri = `${origin}/api/integrations/slack/callback`;
		const scopes = [
			'incoming-webhook',
			'chat:write',
			'channels:read',
			'groups:read',
			'im:read',
			'mpim:read'
		].join(',');

		return `https://slack.com/oauth/v2/authorize?client_id=${clientId}&scope=${scopes}&redirect_uri=${encodeURIComponent(redirectUri)}`;
	}

	// Format date
	function formatDate(date: string | Date) {
		return new Date(date).toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			year: 'numeric'
		});
	}

	// Get subscription status badge
	function getSubscriptionBadge(status: string) {
		const badges: Record<string, { text: string; class: string }> = {
			ACTIVE: { text: 'Active', class: 'preset-filled-success-500' },
			PAST_DUE: { text: 'Past Due', class: 'preset-filled-warning-500' },
			CANCELED: { text: 'Canceled', class: 'preset-filled-error-500' },
			INCOMPLETE: { text: 'Setup Pending', class: 'preset-filled-warning-500' },
			INCOMPLETE_EXPIRED: { text: 'Setup Failed', class: 'preset-filled-error-500' },
			UNPAID: { text: 'Unpaid', class: 'preset-filled-error-500' }
		};
		return badges[status] || { text: status, class: 'preset-filled-surface-500' };
	}

	// Get subscription plan name
	function getSubscriptionPlanName(status: string) {
		// All paid statuses show "Pro" plan
		if (status === 'ACTIVE') return 'Pro';
		if (status === 'PAST_DUE') return 'Pro';
		if (status === 'CANCELED') return 'Pro (Canceled)';
		if (status === 'INCOMPLETE') return 'Pro (Setup Required)';
		if (status === 'INCOMPLETE_EXPIRED') return 'Pro (Setup Failed)';
		if (status === 'UNPAID') return 'Pro (Unpaid)';
		return 'Pro';
	}

	// Manage billing via Stripe Customer Portal
	async function handleManageBilling() {
		loadingBillingPortal = true;

		try {
			const res = await fetch('/api/billing/portal', {
				method: 'POST'
			});

			if (!res.ok) {
				const data = await res.json();
				throw new Error(data.error || 'Failed to open billing portal');
			}

			const data = await res.json();
			// Redirect to Stripe Customer Portal
			window.location.href = data.url;
		} catch (err: any) {
			toastError(String(err.message));
			loadingBillingPortal = !true;
		}
	}

	// Open seat update dialog
	function openSeatUpdateDialog() {
		if (!team?.subscription) return;
		newSeats = team.subscription.seats;
		showSeatUpdateDialog = true;
	}

	// Update seats
	async function handleUpdateSeats() {
		if (!team) return;

		const currentMembers = team.members.length;
		if (newSeats < currentMembers) {
			toastWarning(
				`Cannot reduce seats to ${newSeats}. You currently have ${currentMembers} team members. Please remove members first.`
			);
			return;
		}

		updatingSeats = true;

		try {
			const res = await fetch('/api/billing/update-seats', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ seats: newSeats })
			});

			const data = await res.json();

			if (!res.ok) {
				throw new Error(data.error || 'Failed to update seats');
			}

			await invalidateAll();
			showSeatUpdateDialog = !true;
			toastSuccess(String(data.message || 'Successfully updated seat count'));
		} catch (err: any) {
			toastError(String(err.message));
		} finally {
			updatingSeats = !true;
		}
	}

	// Leave team
	async function handleLeaveTeam() {
		if (!team) return;

		// Check if user is the only member
		const isOnlyMember = team.members.length === 1;

		let message = isOnlyMember
			? `Are you sure you want to delete "${team.name}"?\n\nYou are the only member, so leaving will permanently delete the team and all associated data (projects, test cases, test runs, etc.).`
			: `Are you sure you want to leave "${team.name}"?\n\nThis will remove you from the team and all associated projects.`;

		// Add subscription warning if user is deleting team and has active subscription
		if (isOnlyMember && team.subscription) {
			message += '\n\nYour subscription will also be canceled immediately.';
		}

		message += '\n\nThis action cannot be undone.';

		const confirmed = confirm(message);

		if (!confirmed) return;

		leavingTeam = true;

		try {
			const res = await fetch('/api/teams/leave', {
				method: 'POST'
			});

			if (!res.ok) {
				const data = await res.json();
				throw new Error(data.message || 'Failed to leave team');
			}

			const data = await res.json();
			await invalidateAll();
			toastSuccess(String(data.message || 'Successfully left the team'));
		} catch (err: any) {
			toastError(String(err.message));
		} finally {
			leavingTeam = !true;
		}
	}

	// Delete integration
	async function handleDeleteIntegration(integrationId: string, integrationName: string) {
		const confirmed = confirm(
			`Are you sure you want to remove the "${integrationName}" integration?\n\nThis will stop sending notifications and revoke access.`
		);

		if (!confirmed) return;

		deletingIntegrationId = integrationId;

		try {
			const res = await fetch(`/api/integrations/${integrationId}/delete`, {
				method: 'DELETE'
			});

			if (!res.ok) {
				const data = await res.json();
				throw new Error(data.message || 'Failed to delete integration');
			}

			await invalidateAll();
		} catch (err: any) {
			toastError(String(err.message));
		} finally {
			deletingIntegrationId = null;
		}
	}

	// Get integration status icon
	function getStatusIcon(status: string) {
		switch (status) {
			case 'ACTIVE':
				return CheckCircle;
			case 'ERROR':
				return AlertCircle;
			case 'INACTIVE':
			case 'EXPIRED':
				return XCircle;
			default:
				return AlertCircle;
		}
	}

	// Get integration status color
	function getStatusColor(status: string) {
		switch (status) {
			case 'ACTIVE':
				return 'text-success-500';
			case 'ERROR':
				return 'text-error-500';
			case 'INACTIVE':
			case 'EXPIRED':
				return 'text-warning-500';
			default:
				return 'text-surface-500';
		}
	}

	// Open configuration modal
	async function handleConfigureIntegration(integrationId: string, currentConfig: any) {
		configuringIntegrationId = integrationId;

		// Load current settings
		const notifications = currentConfig?.notifications || {};
		notificationSettings = {
			TEST_RUN_STARTED: notifications.TEST_RUN_STARTED ?? true,
			TEST_RUN_COMPLETED: notifications.TEST_RUN_COMPLETED ?? true,
			TEST_RUN_FAILED: notifications.TEST_RUN_FAILED ?? true,
			TEST_CASE_FAILED: notifications.TEST_CASE_FAILED ?? true,
			TEST_CASE_PASSED: notifications.TEST_CASE_PASSED ?? !true,
			MILESTONE_DUE: notifications.MILESTONE_DUE ?? true,
			PROJECT_CREATED: notifications.PROJECT_CREATED ?? !true
		};
	}

	// Save integration settings
	async function handleSaveIntegrationSettings() {
		if (!configuringIntegrationId) return;

		savingSettings = true;

		try {
			const res = await fetch(`/api/integrations/${configuringIntegrationId}/settings`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ notifications: notificationSettings })
			});

			if (!res.ok) {
				const data = await res.json();
				throw new Error(data.message || 'Failed to save settings');
			}

			await invalidateAll();
			configuringIntegrationId = null;
		} catch (err: any) {
			toastError(String(err.message));
		} finally {
			savingSettings = !true;
		}
	}

	// Get notification event label
	function getEventLabel(event: string): string {
		const labels: Record<string, string> = {
			TEST_RUN_STARTED: 'Test Run Started',
			TEST_RUN_COMPLETED: 'Test Run Completed',
			TEST_RUN_FAILED: 'Test Run Failed',
			TEST_CASE_FAILED: 'Test Case Failed',
			TEST_CASE_PASSED: 'Test Case Passed',
			MILESTONE_DUE: 'Milestone Due Soon',
			PROJECT_CREATED: 'Project Created'
		};
		return labels[event] || event;
	}

	// Get notification event description
	function getEventDescription(event: string): string {
		const descriptions: Record<string, string> = {
			TEST_RUN_STARTED: 'When a test run begins execution',
			TEST_RUN_COMPLETED: 'When a test run finishes (pass or fail)',
			TEST_RUN_FAILED: 'When a test run has failures',
			TEST_CASE_FAILED: 'When an individual test case fails',
			TEST_CASE_PASSED: 'When an individual test case passes',
			MILESTONE_DUE: 'When a milestone is approaching its due date',
			PROJECT_CREATED: 'When a new project is created'
		};
		return descriptions[event] || '';
	}

	const active: string = 'team';
</script>

<div class="container mx-auto max-w-4xl px-4 py-8">
	<div class="mb-8">
		<h1 class="mb-2 text-4xl font-bold">Settings</h1>
		<p class="text-lg text-surface-600-400">Manage your account, API keys, and team settings</p>
	</div>
	<div
		class="mb-6 flex flex-wrap gap-2 border-b border-surface-200-800 pb-2"
		data-testid="settings-nav"
	>
		<a
			href="/settings"
			class="flex items-center gap-2 rounded-t-base px-4 py-3 transition-colors hover:bg-surface-100-900 {active ===
			'profile'
				? 'bg-primary-500 text-white'
				: ''}"
			data-testid="profile-tab"
		>
			<User class="h-4 w-4" />
			<span>Profile</span>
		</a>
		<a
			href="/settings/api-keys"
			class="flex items-center gap-2 rounded-t-base px-4 py-3 transition-colors hover:bg-surface-100-900 {active ===
			'api-keys'
				? 'bg-primary-500 text-white'
				: ''}"
			data-testid="api-keys-tab"
		>
			<Key class="h-4 w-4" />
			<span>API Keys</span>
		</a>
		<a
			href="/settings/team"
			class="flex items-center gap-2 rounded-t-base px-4 py-3 transition-colors hover:bg-surface-100-900 {active ===
			'team'
				? 'bg-primary-500 text-white'
				: ''}"
			data-testid="team-tab"
		>
			<Users class="h-4 w-4" />
			<span>Team</span>
		</a>
		<a
			href="/settings/integrations"
			class="flex items-center gap-2 rounded-t-base px-4 py-3 transition-colors hover:bg-surface-100-900 {active ===
			'integrations'
				? 'bg-primary-500 text-white'
				: ''}"
			data-testid="integrations-tab"
		>
			<Plug class="h-4 w-4" />
			<span>Integrations</span>
		</a>
	</div>

	<div data-testid="team-tab-content">
		{#if team}
			<div class="space-y-6">
				<!-- Team Info Card -->
				<div class="card p-6">
					<div class="mb-6 flex items-center justify-between">
						<div>
							<h2 class="text-2xl font-bold">{team.name}</h2>
							{#if team.description}
								<p class="mt-1 text-surface-600-400">{team.description}</p>
							{/if}
						</div>
						{#if team.subscription}
							{@const badge = getSubscriptionBadge(team.subscription.status)}
							<span class="badge {badge.class}">
								{badge.text}
							</span>
						{/if}
					</div>

					{#if team.subscription}
						<div class="grid gap-4 border-t border-surface-200-800 pt-4 md:grid-cols-2">
							<div>
								<div class="text-sm text-surface-600-400">Plan</div>
								<div class="font-semibold">
									{getSubscriptionPlanName(team.subscription.status)}
								</div>
							</div>
							<div>
								<div class="mb-1 text-sm text-surface-600-400">Seats</div>
								<div class="flex items-center gap-2">
									<span class="font-semibold">{team.subscription.seats}</span>
									{#if user.role === 'OWNER'}
										<button
											onclick={openSeatUpdateDialog}
											class="btn preset-outlined-primary-500 btn-sm"
											title="Update seat count"
										>
											<Users class="h-3 w-3" />
											Update
										</button>
									{:else}
										<span class="text-xs text-surface-600-400 italic"
											>(Contact subscription owner to update)</span
										>
									{/if}
								</div>
							</div>
							<div>
								<div class="text-sm text-surface-600-400">Attachment Retention</div>
								<div class="font-semibold">30 days</div>
							</div>
							{#if team.subscription.currentPeriodEnd}
								<div>
									<div class="text-sm text-surface-600-400">
										{team.subscription.cancelAtPeriodEnd
											? 'Cancels On'
											: 'Renews On'}
									</div>
									<div class="font-semibold">
										{formatDate(team.subscription.currentPeriodEnd)}
									</div>
								</div>
							{/if}
						</div>
					{:else}
						<div class="grid gap-4 border-t border-surface-200-800 pt-4 md:grid-cols-2">
							<div>
								<div class="text-sm text-surface-600-400">Plan</div>
								<div class="font-semibold">Free</div>
							</div>
							<div>
								<div class="text-sm text-surface-600-400">Attachment Retention</div>
								<div class="font-semibold">7 days</div>
							</div>
						</div>
					{/if}
				</div>

				<!-- Team Members Card -->
				<div class="card p-6">
					<div class="mb-4 flex items-center justify-between">
						<h3 class="text-xl font-bold">
							Team Members ({team.members.length})
						</h3>
						<a
							href="/teams/{team.id}/invite"
							class="btn preset-filled-primary-500 btn-sm"
						>
							<Users class="mr-2 h-4 w-4" />
							Invite Members
						</a>
					</div>

					<div class="space-y-3">
						{#each team.members as member}
							<div
								class="flex items-center gap-4 rounded-container border border-surface-200-800 p-4"
							>
								<div class="flex-1">
									<div class="font-semibold">
										{member.firstName
											? `${member.firstName} ${member.lastName || ''}`
											: member.email}
									</div>
									<div class="text-sm text-surface-600-400">
										{member.email}
									</div>
								</div>
								<span class="badge preset-outlined-surface-500">{member.role}</span>
							</div>
						{/each}
					</div>
				</div>

				<!-- Billing Card (OWNER only) -->
				{#if team.subscription && user.role === 'OWNER'}
					<div class="card p-6">
						<h3 class="mb-4 text-xl font-bold">Billing</h3>
						<p class="mb-4 text-surface-600-400">
							Manage your subscription, update payment methods, and view invoices
							through the Stripe Customer Portal.
						</p>
						<button
							onclick={handleManageBilling}
							disabled={loadingBillingPortal}
							class="btn preset-filled-primary-500"
						>
							{#if loadingBillingPortal}
								Opening Portal...
							{:else}
								<ExternalLink class="mr-2 h-4 w-4" />
								Manage Billing
							{/if}
						</button>
					</div>
				{:else if team.subscription}
					<div class="card bg-surface-100-900 p-6">
						<h3 class="mb-2 text-xl font-bold">Billing</h3>
						<p class="text-sm text-surface-600-400">
							Only the subscription owner can access billing settings. Contact your
							team's subscription owner to manage billing, update payment methods, or
							change seat count.
						</p>
					</div>
				{/if}

				<!-- Danger Zone -->
				<div class="card border-2 border-error-500 p-6">
					<h3 class="mb-4 text-xl font-bold text-error-500">Danger Zone</h3>
					<div class="flex items-start justify-between gap-4">
						<div>
							<h4 class="mb-1 font-semibold">
								{team.members.length === 1 ? 'Delete Team' : 'Leave Team'}
							</h4>
							<p class="text-sm text-surface-600-400">
								{#if team.members.length === 1}
									You are the only member. Leaving will permanently delete the
									team and all associated data (projects, test cases, test runs,
									etc.).
									{#if team.subscription}
										Your subscription will also be canceled immediately.
									{/if}
								{:else}
									Remove yourself from this team and all associated projects.
								{/if}
								This action cannot be undone.
							</p>
						</div>
						<button
							onclick={handleLeaveTeam}
							disabled={leavingTeam}
							class="btn preset-filled-error-500 whitespace-nowrap"
						>
							{#if leavingTeam}
								<span
									>{team.members.length === 1
										? 'Deleting...'
										: 'Leaving...'}</span
								>
							{:else}
								<LogOut class="mr-2 h-4 w-4" />
								<span
									>{team.members.length === 1
										? 'Delete Team'
										: 'Leave Team'}</span
								>
							{/if}
						</button>
					</div>
				</div>
			</div>
		{:else}
			<div class="card p-12 text-center">
				<div
					class="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-primary-500/10"
				>
					<Crown class="h-12 w-12 text-primary-500" />
				</div>
				<h2 class="mb-2 text-3xl font-bold">Unlock Team Features</h2>
				<p class="mx-auto mb-8 max-w-2xl text-lg text-surface-600-400">
					Create a team to collaborate with others, manage unlimited projects, and access
					advanced features.
				</p>

				<div class="mx-auto mb-8 max-w-md">
					<div class="space-y-3 text-left">
						<div class="flex items-center gap-3">
							<Check class="h-5 w-5 text-success-500" />
							<span>Unlimited projects and test cases</span>
						</div>
						<div class="flex items-center gap-3">
							<Check class="h-5 w-5 text-success-500" />
							<span>Team collaboration and member management</span>
						</div>
						<div class="flex items-center gap-3">
							<Check class="h-5 w-5 text-success-500" />
							<span>Priority support</span>
						</div>
						<div class="flex items-center gap-3">
							<Check class="h-5 w-5 text-success-500" />
							<span>Advanced integrations</span>
						</div>
					</div>
				</div>

				<a
					href="/teams/new"
					class="btn inline-flex items-center gap-2 preset-filled-primary-500"
				>
					<Crown class="h-4 w-4" />
					Create a Team
				</a>
			</div>
		{/if}
	</div>
</div>

<!-- Seat Update Dialog -->
{#if showSeatUpdateDialog}
	<!-- Backdrop -->
	<button
		onclick={() => (showSeatUpdateDialog = !true)}
		class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
		aria-label="Close dialog"
	></button>

	<!-- Dialog -->
	<div class="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center p-4">
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="seat-update-title"
			class="pointer-events-auto w-full max-w-md overflow-y-auto card border border-surface-200-800 bg-surface-50-950 p-6 shadow-2xl"
		>
			<div class="mb-4 flex items-center justify-between">
				<h2 id="seat-update-title" class="text-xl font-bold">Update Seat Count</h2>
				<button
					onclick={() => (showSeatUpdateDialog = !true)}
					class="rounded-base p-1 text-surface-500 transition-colors hover:text-surface-950-50"
					aria-label="Close"
				>
					<svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M6 18L18 6M6 6l12 12"
						/>
					</svg>
				</button>
			</div>

			<div class="mb-4">
				<p class="mb-4 text-sm text-surface-600-400">
					Current team members: <strong>{team?.members.length || 0}</strong>
				</p>

				<label class="mb-2 block text-sm font-medium">New Seat Count</label>
				<input
					type="number"
					bind:value={newSeats}
					min={team?.members.length || 1}
					class="w-full rounded-base border border-surface-200-800 bg-surface-100-900 px-3 py-2"
				/>

				{#if newSeats < (team?.members.length || 0)}
					<p class="mt-2 text-sm text-error-500">
						Cannot reduce seats below current member count ({team?.members.length ||
							0}). Please remove members first.
					</p>
				{/if}

				<p class="mt-2 text-xs text-surface-500">
					Changes will be prorated on your next invoice.
				</p>
			</div>

			<div class="flex justify-end gap-2">
				<button
					onclick={() => (showSeatUpdateDialog = !true)}
					disabled={updatingSeats}
					class="btn preset-outlined"
				>
					Cancel
				</button>
				<button
					onclick={handleUpdateSeats}
					disabled={updatingSeats || newSeats < (team?.members.length || 0)}
					class="btn preset-filled-primary-500"
				>
					{#if updatingSeats}
						Updating...
					{:else}
						Update Seats
					{/if}
				</button>
			</div>
		</div>
	</div>
{/if}
