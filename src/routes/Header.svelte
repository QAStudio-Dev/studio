<script lang="ts">
	import { page } from '$app/state';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { Popover, usePopover, Avatar } from '@skeletonlabs/skeleton-svelte';
	import { X, Menu, LogOut, LayoutDashboard, Settings } from '@lucide/svelte';
	import {
		projectsRefreshTrigger,
		selectedProject,
		setSelectedProject,
		clearSelectedProject,
		type SelectedProject
	} from '$lib/stores/projectStore';

	let selectedProjectId = $state<string | null>(null);
	let mobileMenuOpen = $state(false);

	// Get user and projects from page data
	const user = $derived(page.data.user);
	const isAuthenticated = $derived(!!page.data.userId);
	const projects = $derived<SelectedProject[]>(page.data.projects || []);

	// Create popover instance
	const popover = usePopover({ id: 'project-selector' });
	const userMenuPopover = usePopover({ id: 'user-menu' });

	function closePopoverMenu(menu: ReturnType<typeof usePopover>) {
		menu().setOpen(!true);
	}

	// Handle logout
	async function handleLogout() {
		await fetch('/api/auth/logout', { method: 'POST' });
		// Invalidate all data to clear user state
		await invalidateAll();
		goto('/login');
	}

	// Validate and sync project selection.
	// URL wins on project pages; otherwise restore last-used from localStorage.
	// Do not silently default to projects[0] (often an empty newly-created project).
	$effect(() => {
		const projectList = projects; // Track dependency
		const pathname = page.url.pathname;
		const match = pathname.match(/^\/projects\/([^/]+)/);

		// Wait until projects are loaded
		if (projectList.length === 0) return;

		if (match) {
			// URL takes priority - sync to store if different
			const urlProjectId = match[1];
			const project = projectList.find((p) => p.id === urlProjectId);

			if (project && urlProjectId !== selectedProjectId) {
				selectedProjectId = urlProjectId;
				setSelectedProject(project);
			}
		} else {
			// Off project URLs, follow the shared store (e.g. Reports project change)
			const stored = $selectedProject;
			const storedProjectExists = stored && projectList.some((p) => p.id === stored.id);

			if (storedProjectExists && stored) {
				if (selectedProjectId !== stored.id) {
					selectedProjectId = stored.id;
				}
			} else {
				if (stored) {
					// Stored project was deleted or is no longer accessible
					clearSelectedProject();
				}
				if (selectedProjectId !== null) {
					selectedProjectId = null;
				}
			}
		}
	});

	// Watch for project refresh trigger (when projects are created/deleted)
	// This will invalidate all data and cause the layout to re-run
	$effect(() => {
		const trigger = $projectsRefreshTrigger;
		// Only refetch if trigger increments (skip initial value of 0)
		if (trigger > 0) {
			invalidateAll();
		}
	});

	function switchProject(projectId: string) {
		const project = projects.find((p) => p.id === projectId);
		if (project) {
			setSelectedProject(project);
		}
		mobileMenuOpen = false;
		goto(`/projects/${projectId}`);
	}

	function closeMobileMenu() {
		mobileMenuOpen = false;
	}

	// Close mobile menu when route changes
	$effect(() => {
		page.url.pathname;
		mobileMenuOpen = false;
	});

	const publicLinks = [
		{ label: 'Features', href: '/features' },
		{ label: 'Pricing', href: '/pricing' },
		{ label: 'Docs', href: '/docs' },
		{ label: 'Blog', href: '/blog' }
	];

	let isActive = $derived.by(() => {
		/**
		 * Determines if a route is active.
		 * @param path - The path to match.
		 * @param mode - 'exact' for exact match, 'startsWith' (default) for prefix match.
		 */
		return (path: string, mode: 'exact' | 'startsWith' = 'startsWith') => {
			if (mode === 'exact') {
				return page.url.pathname === path;
			}
			return page.url.pathname.startsWith(path);
		};
	});
</script>

<header
	class="sticky top-0 z-50 border-b border-surface-200-800 bg-surface-50-950/85 backdrop-blur-md"
>
	<div class="container mx-auto px-4">
		<div class="flex h-16 items-center justify-between">
			<!-- Logo/Brand -->
			<div class="flex items-center gap-6">
				<a
					href={isAuthenticated ? '/dashboard' : '/'}
					class="flex items-center gap-2 transition-opacity hover:opacity-80"
					aria-label={isAuthenticated ? 'QA Studio dashboard' : 'QA Studio home'}
				>
					<span class="qa-logo-plate">
						<img
							src="/qa-logo-clean.svg"
							alt="QA Studio"
							class="qa-logo"
							width="80"
							height="49"
						/>
					</span>
				</a>

				<!-- Project Selector (next to logo) -->
				{#if isAuthenticated}
					<div class="hidden lg:block">
						{#if projects.length === 0}
							<!-- No projects - show New Project button -->
							<a
								href="/projects/new"
								class="flex items-center gap-2 rounded-base border border-primary-500 bg-primary-500 px-3 py-1.5 transition-colors hover:bg-primary-600"
							>
								<span class="text-sm font-medium text-[var(--color-qa-action)]"
									>New Project</span
								>
							</a>
						{:else}
							<!-- Has projects - show selector -->
							<Popover.Provider value={popover}>
								<Popover.Trigger
									class="flex items-center gap-2 rounded-base border border-surface-200-800 px-3 py-1.5 transition-colors hover:bg-surface-200-800"
								>
									<span class="text-sm font-medium">
										{#if selectedProjectId}
											{projects.find((p) => p.id === selectedProjectId)
												?.name || 'Select Project'}
										{:else}
											Select Project
										{/if}
									</span>
									<svg
										class="h-3.5 w-3.5 transition-transform {popover().open
											? 'rotate-180'
											: ''}"
										fill="none"
										stroke="currentColor"
										viewBox="0 0 24 24"
									>
										<path
											stroke-linecap="round"
											stroke-linejoin="round"
											stroke-width="2"
											d="M19 9l-7 7-7-7"
										/>
									</svg>
								</Popover.Trigger>
								<Popover.Positioner>
									<Popover.Content
										class="mt-2 max-h-96 w-64 overflow-y-auto rounded-container border border-surface-200-800 bg-surface-100-900 p-2 shadow-xl"
									>
										<!-- View all projects link -->
										<a
											href="/projects"
											onclick={() => closePopoverMenu(popover)}
											class="mb-2 block w-full rounded-base border-b border-surface-200-800 px-3 py-2 pb-2 text-left font-medium text-primary-500 transition-colors hover:bg-surface-200-800"
										>
											View all projects
										</a>

										{#each projects as project}
											<button
												onclick={() => {
													closePopoverMenu(popover);
													switchProject(project.id);
												}}
												class="w-full rounded-base px-3 py-2 text-left transition-colors hover:bg-surface-200-800 {selectedProjectId ===
												project.id
													? 'bg-surface-200-800'
													: ''}"
											>
												<div class="flex flex-col">
													<span class="font-medium">{project.name}</span>
													<span class="text-xs text-surface-500"
														>{project.key}</span
													>
												</div>
											</button>
										{/each}
									</Popover.Content>
								</Popover.Positioner>
							</Popover.Provider>
						{/if}
					</div>
				{/if}

				<!-- Main Navigation -->
				<nav class="hidden items-center gap-1 lg:flex">
					<!-- Only show these navigation items when signed in -->
					{#if isAuthenticated}
						<a
							href="/dashboard"
							class="rounded-base px-3 py-2 text-sm transition-colors {isActive(
								'/dashboard',
								'exact'
							)
								? 'bg-primary-500 text-[var(--color-qa-action)]'
								: 'hover:bg-surface-200-800'}"
						>
							Dashboard
						</a>

						{#if selectedProjectId}
							<!-- Divider -->
							<div class="mx-2 h-6 w-px bg-surface-300-700"></div>

							<!-- Project Navigation -->
							<a
								href="/projects/{selectedProjectId}"
								class="rounded-base px-3 py-2 text-sm transition-colors {isActive(
									`/projects/${selectedProjectId}`,
									'exact'
								)
									? 'bg-primary-500 text-[var(--color-qa-action)]'
									: 'hover:bg-surface-200-800'}"
							>
								Overview
							</a>
							<a
								href="/projects/{selectedProjectId}/runs"
								class="rounded-base px-3 py-2 text-sm transition-colors {isActive(
									`/projects/${selectedProjectId}/runs`,
									'exact'
								)
									? 'bg-primary-500 text-[var(--color-qa-action)]'
									: 'hover:bg-surface-200-800'}"
							>
								Runs
							</a>
							<a
								href="/projects/{selectedProjectId}/cases"
								class="rounded-base px-3 py-2 text-sm transition-colors {isActive(
									`/projects/${selectedProjectId}/cases`,
									'exact'
								)
									? 'bg-primary-500 text-[var(--color-qa-action)]'
									: 'hover:bg-surface-200-800'}"
							>
								Cases
							</a>
							<a
								href="/reports"
								class="rounded-base px-3 py-2 text-sm transition-colors {isActive(
									'/reports'
								)
									? 'bg-primary-500 text-[var(--color-qa-action)]'
									: 'hover:bg-surface-200-800'}"
							>
								Reports
							</a>

							<!-- Divider -->
							<div class="mx-2 h-6 w-px bg-surface-300-700"></div>
						{:else}
							<!-- Keep Reports reachable even before a project is selected -->
							<a
								href="/reports"
								class="rounded-base px-3 py-2 text-sm transition-colors {isActive(
									'/reports'
								)
									? 'bg-primary-500 text-[var(--color-qa-action)]'
									: 'hover:bg-surface-200-800'}"
							>
								Reports
							</a>
							<div class="mx-2 h-6 w-px bg-surface-300-700"></div>
						{/if}

						<!-- Integrations & Tools -->
						<a
							href="/authenticators"
							class="rounded-base px-3 py-2 text-sm transition-colors {isActive(
								'/authenticators'
							)
								? 'bg-primary-500 text-[var(--color-qa-action)]'
								: 'hover:bg-surface-200-800'}"
						>
							Authenticators
						</a>
						<a
							href="/sms"
							class="rounded-base px-3 py-2 text-sm transition-colors {isActive(
								'/sms'
							)
								? 'bg-primary-500 text-[var(--color-qa-action)]'
								: 'hover:bg-surface-200-800'}"
						>
							SMS
						</a>
					{/if}

					{#if !isAuthenticated}
						{#each publicLinks as link (link.href)}
							<a
								href={link.href}
								aria-current={isActive(link.href) ? 'page' : undefined}
								class="rounded-base px-3 py-2 text-sm font-medium transition-colors {isActive(
									link.href
								)
									? 'text-primary-600-400'
									: 'text-surface-700-300 hover:bg-surface-200-800 hover:text-surface-950-50'}"
							>
								{link.label}
							</a>
						{/each}
					{/if}
				</nav>
			</div>

			<!-- Right Side Actions -->
			<div class="flex items-center gap-4">
				<!-- Theme Toggle -->
				<ThemeToggle />

				<!-- Auth Section -->
				{#if !isAuthenticated}
					<a
						href="/login"
						class="hidden rounded-base px-3 py-2 text-sm font-medium text-surface-700-300 transition-colors hover:bg-surface-200-800 sm:inline-flex"
					>
						Sign In
					</a>
					<a href="/signup" class="btn preset-filled-primary-500 font-semibold btn-sm">
						Get Started
					</a>
				{:else if user}
					<!-- User Menu -->
					<Popover.Provider value={userMenuPopover}>
						<Popover.Trigger
							class="flex items-center gap-2 rounded-full transition-opacity hover:opacity-80"
						>
							<Avatar class="h-8 w-8">
								{#if user.imageUrl}
									<Avatar.Image src={user.imageUrl} alt={user.email} />
								{:else}
									<Avatar.Fallback
										class="bg-primary-500 text-[var(--color-qa-action)]"
									>
										{user.firstName?.[0] || user.email[0].toUpperCase()}
									</Avatar.Fallback>
								{/if}
							</Avatar>
						</Popover.Trigger>
						<Popover.Positioner>
							<Popover.Content
								class="mt-2 w-48 rounded-container border border-surface-200-800 bg-surface-100-900 p-2 shadow-xl"
							>
								<div class="mb-2 border-b border-surface-200-800 px-3 py-2">
									{#if user.firstName || user.lastName}
										<p class="truncate text-sm font-medium">
											{[user.firstName, user.lastName]
												.filter(Boolean)
												.join(' ')}
										</p>
									{/if}
									<p class="truncate text-xs text-surface-600-400">
										{user.email}
									</p>
								</div>
								<a
									href="/dashboard"
									onclick={() => closePopoverMenu(userMenuPopover)}
									class="flex min-h-11 items-center gap-2 rounded-base px-3 py-2 transition-colors hover:bg-surface-200-800"
								>
									<LayoutDashboard class="h-4 w-4" />
									<span>Dashboard</span>
								</a>
								<a
									href="/settings"
									onclick={() => closePopoverMenu(userMenuPopover)}
									class="flex min-h-11 items-center gap-2 rounded-base px-3 py-2 transition-colors hover:bg-surface-200-800"
								>
									<Settings class="h-4 w-4" />
									<span>Settings</span>
								</a>
								<button
									onclick={() => {
										closePopoverMenu(userMenuPopover);
										handleLogout();
									}}
									class="flex w-full items-center gap-2 rounded-base px-3 py-2 text-left transition-colors hover:bg-surface-200-800"
								>
									<LogOut class="h-4 w-4" />
									<span>Sign Out</span>
								</button>
							</Popover.Content>
						</Popover.Positioner>
					</Popover.Provider>
				{/if}

				<!-- Mobile Menu Button -->
				<button
					onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
					class="rounded-base px-3 py-2 transition-colors hover:bg-surface-200-800 lg:hidden"
					aria-label="Toggle menu"
				>
					{#if mobileMenuOpen}
						<X class="h-6 w-6" />
					{:else}
						<Menu class="h-6 w-6" />
					{/if}
				</button>
			</div>
		</div>

		<!-- Mobile Menu -->
		{#if mobileMenuOpen}
			<div class="border-t border-surface-200-800 py-4 lg:hidden">
				<nav class="flex flex-col gap-1">
					<!-- Project Selector in Mobile Menu -->
					{#if isAuthenticated}
						<div class="mb-2 px-2">
							{#if projects.length === 0}
								<!-- No projects -->
								<a
									href="/projects/new"
									onclick={closeMobileMenu}
									class="flex items-center gap-2 rounded-base border border-primary-500 bg-primary-500 px-3 py-2 transition-colors hover:bg-primary-600"
								>
									<span class="text-sm font-medium text-[var(--color-qa-action)]"
										>New Project</span
									>
								</a>
							{:else}
								<!-- Project Selector -->
								<div class="rounded-base border border-surface-200-800 p-2">
									<div
										class="mb-2 px-1 text-xs font-semibold text-surface-500 uppercase"
									>
										Projects
									</div>
									<a
										href="/projects"
										onclick={closeMobileMenu}
										class="mb-1 block w-full rounded-base px-2 py-1.5 text-left text-sm font-medium text-primary-500 transition-colors hover:bg-surface-200-800"
									>
										View all projects
									</a>
									{#each projects as project}
										<button
											onclick={() => switchProject(project.id)}
											class="w-full rounded-base px-2 py-1.5 text-left transition-colors hover:bg-surface-200-800 {selectedProjectId ===
											project.id
												? 'bg-surface-200-800'
												: ''}"
										>
											<div class="flex flex-col">
												<span class="text-sm font-medium"
													>{project.name}</span
												>
												<span class="text-xs text-surface-500"
													>{project.key}</span
												>
											</div>
										</button>
									{/each}
								</div>
							{/if}
						</div>

						<a
							href="/dashboard"
							onclick={closeMobileMenu}
							class="flex min-h-11 items-center rounded-base px-4 py-2 transition-colors {isActive(
								'/dashboard',
								'exact'
							)
								? 'bg-primary-500 text-[var(--color-qa-action)]'
								: 'hover:bg-surface-200-800'}"
						>
							Dashboard
						</a>

						<!-- Main Navigation Links -->
						{#if selectedProjectId}
							<a
								href="/projects/{selectedProjectId}"
								onclick={closeMobileMenu}
								class="rounded-base px-4 py-2 transition-colors {isActive(
									`/projects/${selectedProjectId}`,
									'exact'
								)
									? 'bg-primary-500 text-[var(--color-qa-action)]'
									: 'hover:bg-surface-200-800'}"
							>
								Overview
							</a>
							<a
								href="/projects/{selectedProjectId}/runs"
								onclick={closeMobileMenu}
								class="rounded-base px-4 py-2 transition-colors {isActive(
									`/projects/${selectedProjectId}/runs`,
									'exact'
								)
									? 'bg-primary-500 text-[var(--color-qa-action)]'
									: 'hover:bg-surface-200-800'}"
							>
								Runs
							</a>
							<a
								href="/projects/{selectedProjectId}/cases"
								onclick={closeMobileMenu}
								class="rounded-base px-4 py-2 transition-colors {isActive(
									`/projects/${selectedProjectId}/cases`,
									'exact'
								)
									? 'bg-primary-500 text-[var(--color-qa-action)]'
									: 'hover:bg-surface-200-800'}"
							>
								Cases
							</a>
							<a
								href="/reports"
								onclick={closeMobileMenu}
								class="rounded-base px-4 py-2 transition-colors {isActive(
									'/reports'
								)
									? 'bg-primary-500 text-[var(--color-qa-action)]'
									: 'hover:bg-surface-200-800'}"
							>
								Reports
							</a>

							<!-- Divider -->
							<div class="my-2 h-px bg-surface-300-700"></div>
						{:else}
							<a
								href="/reports"
								onclick={closeMobileMenu}
								class="rounded-base px-4 py-2 transition-colors {isActive(
									'/reports'
								)
									? 'bg-primary-500 text-[var(--color-qa-action)]'
									: 'hover:bg-surface-200-800'}"
							>
								Reports
							</a>
							<div class="my-2 h-px bg-surface-300-700"></div>
						{/if}

						<!-- Authenticators -->
						<a
							href="/authenticators"
							onclick={closeMobileMenu}
							class="rounded-base px-4 py-2 transition-colors {isActive(
								'/authenticators'
							)
								? 'bg-primary-500 text-[var(--color-qa-action)]'
								: 'hover:bg-surface-200-800'}"
						>
							Authenticators
						</a>

						<!-- SMS Messages -->
						<a
							href="/sms"
							onclick={closeMobileMenu}
							class="rounded-base px-4 py-2 transition-colors {isActive('/sms')
								? 'bg-primary-500 text-[var(--color-qa-action)]'
								: 'hover:bg-surface-200-800'}"
						>
							SMS
						</a>
					{/if}

					{#if isAuthenticated}
						<div class="my-2 h-px bg-surface-300-700"></div>
						<a
							href="/settings"
							onclick={closeMobileMenu}
							class="rounded-base px-4 py-2 transition-colors {isActive('/settings')
								? 'bg-primary-500 text-[var(--color-qa-action)]'
								: 'hover:bg-surface-200-800'}"
						>
							Settings
						</a>
						<a
							href="/docs"
							onclick={closeMobileMenu}
							class="rounded-base px-4 py-2 transition-colors {isActive('/docs')
								? 'bg-primary-500 text-[var(--color-qa-action)]'
								: 'hover:bg-surface-200-800'}"
						>
							API Docs
						</a>
					{:else}
						{#each publicLinks as link (link.href)}
							<a
								href={link.href}
								onclick={closeMobileMenu}
								class="rounded-base px-4 py-2 transition-colors {isActive(link.href)
									? 'bg-primary-500 text-[var(--color-qa-action)]'
									: 'hover:bg-surface-200-800'}"
							>
								{link.label}
							</a>
						{/each}
						<div class="my-2 h-px bg-surface-300-700"></div>
						<a
							href="/login"
							onclick={closeMobileMenu}
							class="rounded-base px-4 py-2 transition-colors hover:bg-surface-200-800"
						>
							Sign In
						</a>
					{/if}
				</nav>
			</div>
		{/if}
	</div>
</header>
