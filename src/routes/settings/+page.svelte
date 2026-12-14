<script lang="ts">
	import { User, Key, Users, Plug, Lock } from '@lucide/svelte';
	import { Avatar } from '@skeletonlabs/skeleton-svelte';

	let { data } = $props();
	let user = $derived(data.user);
	const active: string = 'profile';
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

	<div data-testid="profile-tab-content">
		<div class="card p-6">
			<div class="mb-6 flex items-center gap-6" data-testid="profile-header">
				<Avatar class="h-24 w-24" data-testid="profile-avatar">
					{#if user.imageUrl}
						<Avatar.Image src={user.imageUrl} alt={user.email} />
					{:else}
						<Avatar.Fallback class="bg-primary-500 text-3xl text-white">
							{user.firstName?.[0] || user.email[0].toUpperCase()}
						</Avatar.Fallback>
					{/if}
				</Avatar>
				<div>
					<h2
						class="text-2xl font-bold text-surface-900 dark:text-surface-50"
						data-testid="profile-name"
					>
						{user.firstName}
						{user.lastName}
					</h2>
					<p class="text-surface-600 dark:text-surface-400" data-testid="profile-email">
						{user.email}
					</p>
					<p
						class="mt-1 inline-block rounded-base bg-primary-500/10 px-2 py-1 text-sm font-medium text-primary-700 dark:text-primary-300"
						data-testid="profile-role-badge"
					>
						{user.role}
					</p>
				</div>
			</div>

			<div class="space-y-6">
				<div data-testid="account-information">
					<h3 class="mb-4 text-lg font-semibold text-surface-900 dark:text-surface-50">
						Account Information
					</h3>
					<div class="space-y-3 text-sm">
						<div class="flex justify-between border-b border-surface-200-800 pb-2">
							<span class="text-surface-600 dark:text-surface-400">Email</span>
							<span class="font-medium" data-testid="account-email">{user.email}</span
							>
						</div>
						<div class="flex justify-between border-b border-surface-200-800 pb-2">
							<span class="text-surface-600 dark:text-surface-400">First Name</span>
							<span class="font-medium" data-testid="account-first-name"
								>{user.firstName || 'Not set'}</span
							>
						</div>
						<div class="flex justify-between border-b border-surface-200-800 pb-2">
							<span class="text-surface-600 dark:text-surface-400">Last Name</span>
							<span class="font-medium" data-testid="account-last-name"
								>{user.lastName || 'Not set'}</span
							>
						</div>
						<div class="flex justify-between border-b border-surface-200-800 pb-2">
							<span class="text-surface-600 dark:text-surface-400">Role</span>
							<span class="font-medium" data-testid="account-role">{user.role}</span>
						</div>
						{#if user.teamId}
							<div class="flex justify-between border-b border-surface-200-800 pb-2">
								<span class="text-surface-600 dark:text-surface-400">Team</span>
								<a
									href="/teams/{user.teamId}"
									class="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400"
								>
									View Team
								</a>
							</div>
						{/if}
					</div>
				</div>

				<div class="flex gap-4 pt-4">
					<a href="/change-password" class="btn preset-tonal-primary">
						Change Password
					</a>
				</div>
			</div>
		</div>
	</div>
</div>
