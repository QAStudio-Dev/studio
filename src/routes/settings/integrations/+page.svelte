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
		if (!user.team?.subscription) return;
		newSeats = user.team.subscription.seats;
		showSeatUpdateDialog = true;
	}

	// Update seats
	async function handleUpdateSeats() {
		if (!user.team) return;

		const currentMembers = user.team.members.length;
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
		if (!user.team) return;

		// Check if user is the only member
		const isOnlyMember = user.team.members.length === 1;

		let message = isOnlyMember
			? `Are you sure you want to delete "${user.team.name}"?\n\nYou are the only member, so leaving will permanently delete the team and all associated data (projects, test cases, test runs, etc.).`
			: `Are you sure you want to leave "${user.team.name}"?\n\nThis will remove you from the team and all associated projects.`;

		// Add subscription warning if user is deleting team and has active subscription
		if (isOnlyMember && user.team.subscription) {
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

	const active: string = 'integrations';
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
		{#if user.team}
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
		{/if}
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

	<div data-testid="integrations-tab-content">
		<div class="space-y-6">
			<!-- Header -->
			<div class="card p-6">
				<h2 class="mb-2 text-2xl font-bold">Integrations</h2>
				<p class="text-surface-600-400">
					Connect QA Studio with your favorite tools to receive notifications and automate
					workflows
				</p>
			</div>

			<!-- Available Integrations -->
			<div class="card p-6">
				<h3 class="mb-4 text-xl font-bold">Available Integrations</h3>

				<div class="grid gap-4 md:grid-cols-2">
					<!-- Slack Integration -->
					{#if !user.team?.integrations?.some((i) => i.type === 'SLACK')}
						<div class="rounded-container border border-surface-200-800 p-4">
							<div class="mb-3 flex items-start gap-3">
								<div
									class="flex h-12 w-12 items-center justify-center rounded-container bg-[#4A154B]"
								>
									<svg
										class="h-7 w-7 text-white"
										viewBox="0 0 24 24"
										fill="currentColor"
									>
										<path
											d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z"
										/>
									</svg>
								</div>
								<div class="flex-1">
									<h4 class="mb-1 font-bold">Slack</h4>
									<p class="text-sm text-surface-600-400">
										Send test results and notifications to Slack channels
									</p>
								</div>
							</div>

							{#if user.team}
								<a
									href={getSlackOAuthUrl()}
									class="btn w-full preset-filled-primary-500"
									target="_blank"
									onclick={(e) => {
										const url = getSlackOAuthUrl();
										if (url === '#') {
											e.preventDefault();
											toastWarning(
												'Slack integration is not configured. Please contact your administrator.'
											);
										}
									}}
								>
									<ExternalLink class="mr-2 h-4 w-4" />
									Connect Slack
								</a>
							{:else}
								<button class="btn w-full preset-outlined-surface-500" disabled>
									Requires Team
								</button>
							{/if}
						</div>
					{/if}

					<!-- Jira Integration -->
					{#if !user.team?.integrations?.some((i) => i.type === 'JIRA')}
						<div class="rounded-container border border-surface-200-800 p-4">
							<div class="mb-3 flex items-start gap-3">
								<div
									class="flex h-12 w-12 items-center justify-center rounded-container bg-[#0052CC]"
								>
									<svg
										class="h-7 w-7 text-white"
										viewBox="0 0 24 24"
										fill="currentColor"
									>
										<path
											d="M11.571 11.513H0a5.218 5.218 0 0 0 5.232 5.215h2.13v2.057A5.215 5.215 0 0 0 12.575 24V12.518a1.005 1.005 0 0 0-1.005-1.005zm5.723-5.756H5.736a5.215 5.215 0 0 0 5.215 5.214h2.129v2.058a5.218 5.218 0 0 0 5.215 5.214V6.758a1.001 1.001 0 0 0-1.001-1.001zM23.013 0H11.455a5.215 5.215 0 0 0 5.215 5.215h2.129v2.057A5.215 5.215 0 0 0 24 12.483V1.005A1.001 1.001 0 0 0 23.013 0z"
										/>
									</svg>
								</div>
								<div class="flex-1">
									<h4 class="mb-1 font-bold">Jira</h4>
									<p class="text-sm text-surface-600-400">
										Create and track issues from test failures
									</p>
								</div>
							</div>

							{#if user.team}
								<a
									href="/settings/integrations/jira"
									class="btn w-full preset-filled-primary-500"
								>
									<ExternalLink class="mr-2 h-4 w-4" />
									Connect Jira
								</a>
							{:else}
								<button class="btn w-full preset-outlined-surface-500" disabled>
									Requires Team
								</button>
							{/if}
						</div>
					{/if}

					<!-- Twilio Integration -->
					{#if !user.team?.twilioEnabled}
						<div class="rounded-container border border-surface-200-800 p-4">
							<div class="mb-3 flex items-start gap-3">
								<div
									class="flex h-12 w-12 items-center justify-center rounded-container bg-[#F22F46]"
								>
									<svg
										class="h-7 w-7 text-white"
										viewBox="0 0 24 24"
										fill="currentColor"
									>
										<path
											d="M12 0C5.381 0 0 5.381 0 12s5.381 12 12 12 12-5.381 12-12S18.619 0 12 0zm0 22.5C6.21 22.5 1.5 17.79 1.5 12S6.21 1.5 12 1.5 22.5 6.21 22.5 12 17.79 22.5 12 22.5zm4.533-13.033c0 1.131-.918 2.05-2.05 2.05-1.131 0-2.049-.919-2.049-2.05 0-1.132.918-2.05 2.05-2.05 1.131 0 2.049.918 2.049 2.05zm-6.533 0c0 1.131-.918 2.05-2.05 2.05-1.131 0-2.05-.919-2.05-2.05 0-1.132.919-2.05 2.05-2.05 1.132 0 2.05.918 2.05 2.05zm0 6.533c0 1.131-.918 2.05-2.05 2.05-1.131 0-2.05-.919-2.05-2.05 0-1.132.919-2.05 2.05-2.05 1.132 0 2.05.918 2.05 2.05zm6.533 0c0 1.131-.918 2.05-2.05 2.05-1.131 0-2.049-.919-2.049-2.05 0-1.132.918-2.05 2.05-2.05 1.131 0 2.049.918 2.049 2.05z"
										/>
									</svg>
								</div>
								<div class="flex-1">
									<h4 class="mb-1 font-bold">
										Twilio SMS
										<span
											class="ml-2 rounded-base bg-primary-500 px-2 py-0.5 text-xs font-semibold text-white"
										>
											PRO
										</span>
									</h4>
									<p class="text-sm text-surface-600-400">
										Send and receive SMS for testing workflows
									</p>
								</div>
							</div>

							{#if user.team}
								{#if user.team.plan === 'FREE'}
									<button class="btn w-full preset-outlined-surface-500" disabled>
										<Crown class="mr-2 h-4 w-4" />
										Requires Pro Plan
									</button>
								{:else}
									<a
										href="/settings/integrations/twilio"
										class="btn w-full preset-filled-primary-500"
									>
										<ExternalLink class="mr-2 h-4 w-4" />
										Configure Twilio
									</a>
								{/if}
							{:else}
								<button class="btn w-full preset-outlined-surface-500" disabled>
									Requires Team
								</button>
							{/if}
						</div>
					{/if}

					<!-- More integrations coming soon -->
					<div class="rounded-container border border-surface-200-800 p-4 opacity-50">
						<div class="mb-3 flex items-start gap-3">
							<div
								class="flex h-12 w-12 items-center justify-center rounded-container bg-surface-200-800"
							>
								<Plug class="h-6 w-6" />
							</div>
							<div class="flex-1">
								<h4 class="mb-1 font-bold">More Coming Soon</h4>
								<p class="text-sm text-surface-600-400">
									GitHub, Microsoft Teams, Discord, and more
								</p>
							</div>
						</div>
						<button class="btn w-full preset-outlined-surface-500" disabled>
							Coming Soon
						</button>
					</div>
				</div>
			</div>

			<!-- Active Integrations -->
			{#if (user.team?.integrations && user.team.integrations.length > 0) || user.team?.twilioEnabled}
				<div class="card p-6">
					<h3 class="mb-4 text-xl font-bold">Active Integrations</h3>

					<div class="space-y-3">
						<!-- Twilio Integration -->
						{#if user.team?.twilioEnabled}
							<div
								class="group relative rounded-container border border-surface-200-800 p-4"
							>
								<!-- Action buttons -->
								<div
									class="absolute top-4 right-4 flex gap-2 opacity-0 transition-opacity group-hover:opacity-100"
								>
									<!-- Configure button -->
									<a
										href="/settings/integrations/twilio"
										class="rounded-container p-2 text-surface-600-400 transition-colors hover:bg-primary-500/10 hover:text-primary-500"
										title="Configure Twilio"
									>
										<SettingsIcon class="h-4 w-4" />
									</a>
								</div>

								<div class="pr-24">
									<div class="mb-2 flex items-center gap-2">
										<h4 class="font-bold">Twilio SMS</h4>
										<CheckCircle class="h-4 w-4 text-success-500" />
										<span
											class="rounded-base bg-success-500/10 px-2 py-0.5 text-xs text-success-700 dark:text-success-400"
										>
											Active
										</span>
									</div>

									<div class="mb-2 text-sm text-surface-600-400">
										Type: SMS Messaging
									</div>

									{#if user.team.twilioPhoneNumber}
										<div class="mb-2 text-sm text-surface-600-400">
											Phone: {user.team.twilioPhoneNumber}
										</div>
									{/if}

									<div
										class="flex items-center gap-4 text-xs text-surface-600-400"
									>
										<div>Connected</div>
									</div>
								</div>
							</div>
						{/if}

						<!-- Other Integrations (Slack, etc.) -->
						{#each user.team?.integrations || [] as integration}
							{@const StatusIcon = getStatusIcon(integration.status)}
							<div
								class="group relative rounded-container border border-surface-200-800 p-4"
							>
								<!-- Action buttons -->
								<div
									class="absolute top-4 right-4 flex gap-2 opacity-0 transition-opacity group-hover:opacity-100"
								>
									<!-- Configure button -->
									<button
										onclick={() =>
											handleConfigureIntegration(
												integration.id,
												integration.config
											)}
										class="rounded-container p-2 text-surface-600-400 transition-colors hover:bg-primary-500/10 hover:text-primary-500"
										title="Configure notifications"
									>
										<SettingsIcon class="h-4 w-4" />
									</button>

									<!-- Delete button -->
									<button
										onclick={() =>
											handleDeleteIntegration(
												integration.id,
												integration.name
											)}
										disabled={deletingIntegrationId === integration.id}
										class="rounded-container p-2 text-surface-600-400 transition-colors hover:bg-error-500/10 hover:text-error-500"
										title="Remove integration"
									>
										{#if deletingIntegrationId === integration.id}
											<span class="text-xs">Removing...</span>
										{:else}
											<Trash2 class="h-4 w-4" />
										{/if}
									</button>
								</div>

								<div class="pr-24">
									<div class="mb-2 flex items-center gap-2">
										<h4 class="font-bold">{integration.name}</h4>
										<StatusIcon
											class="h-4 w-4 {getStatusColor(integration.status)}"
										/>
										<span
											class="rounded-base px-2 py-0.5 text-xs {getStatusColor(
												integration.status
											)}"
										>
											{integration.status}
										</span>
									</div>

									<div class="mb-2 text-sm text-surface-600-400">
										Type: {integration.type}
									</div>

									<div
										class="flex items-center gap-4 text-xs text-surface-600-400"
									>
										<div>
											Connected: {new Date(
												integration.createdAt
											).toLocaleDateString()}
										</div>
										{#if integration.lastSyncedAt}
											<div>
												• Last synced: {new Date(
													integration.lastSyncedAt
												).toLocaleDateString()}
											</div>
										{/if}
									</div>
								</div>
							</div>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	</div>
</div>

{#if configuringIntegrationId}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
		onclick={(e) => {
			if (e.target === e.currentTarget) configuringIntegrationId = null;
		}}
	>
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="notification-settings-title"
			class="max-h-[90vh] w-full max-w-2xl overflow-y-auto card bg-surface-50-950 p-6 shadow-2xl"
		>
			<!-- Header -->
			<div class="mb-6 flex items-center justify-between">
				<h2 id="notification-settings-title" class="text-2xl font-bold">
					Notification Settings
				</h2>
				<button
					onclick={() => (configuringIntegrationId = null)}
					class="rounded-container p-2 transition-colors hover:bg-surface-200-800"
					aria-label="Close"
				>
					<X class="h-5 w-5" />
				</button>
			</div>

			<!-- Description -->
			<p class="mb-6 text-surface-600-400">
				Configure which events trigger notifications. Notifications will be sent to your
				configured channel or webhook.
			</p>

			<!-- Notification Toggles -->
			<div class="space-y-3">
				{#each Object.entries(notificationSettings) as [event, enabled]}
					<label
						class="flex cursor-pointer items-start gap-3 rounded-container border border-surface-200-800 p-4 transition-colors hover:bg-surface-100-900"
					>
						<input
							type="checkbox"
							bind:checked={notificationSettings[event]}
							class="mt-1 h-4 w-4 rounded border-surface-200-800"
						/>
						<div class="flex-1">
							<div class="mb-1 font-semibold">{getEventLabel(event)}</div>
							<div class="text-sm text-surface-600-400">
								{getEventDescription(event)}
							</div>
						</div>
					</label>
				{/each}
			</div>

			<!-- Actions -->
			<div class="mt-6 flex justify-end gap-3">
				<button
					onclick={() => (configuringIntegrationId = null)}
					class="btn preset-outlined-surface-500"
					disabled={savingSettings}
				>
					Cancel
				</button>
				<button
					onclick={handleSaveIntegrationSettings}
					class="btn preset-filled-primary-500"
					disabled={savingSettings}
				>
					{#if savingSettings}
						Saving...
					{:else}
						Save Settings
					{/if}
				</button>
			</div>
		</div>
	</div>
{/if}
