<script lang="ts">
	import { toastError, toastSuccess, toastWarning, toastInfo } from '$lib/toast';

	import {
		Play,
		Search,
		CheckCircle2,
		XCircle,
		Circle,
		Clock,
		AlertCircle,
		ChevronLeft,
		ChevronRight,
		Loader2
	} from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { page as pageStore } from '$app/stores';

	let { data } = $props();

	// Get projectId from URL (reactively)
	let projectId = $derived($pageStore.params.projectId);

	const initial = data.initialRuns;
	const initialMatchesProject =
		!initial?.testRuns?.length ||
		initial.testRuns.every(
			(run: { project?: { id?: string } }) => run.project?.id === projectId
		);

	// State — hydrate from SSR first page when it matches this project
	let testRuns = $state<any[]>(initialMatchesProject ? initial?.testRuns || [] : []);
	let loading = $state(!(initialMatchesProject && initial));
	let page = $state(1);
	let limit = $state(20);
	let total = $state(initialMatchesProject ? initial?.pagination?.total || 0 : 0);
	let totalPages = $state(initialMatchesProject ? initial?.pagination?.totalPages || 0 : 0);
	let search = $state('');
	let searchDebounce: any = null;

	// Filters
	let selectedProject = $state('');
	let selectedStatus = $state('');
	let selectedEnvironment = $state('');
	let selectedMilestone = $state('');

	// Projects for filter dropdown (will be populated)
	let projects = $state<any[]>([]);
	let environments = $state<any[]>([]);
	let milestones = $state<any[]>([]);

	// Fetch test runs
	async function fetchTestRuns() {
		loading = true;
		try {
			const params = new URLSearchParams({
				page: page.toString(),
				limit: limit.toString()
			});

			if (search) params.set('search', search);
			if (selectedProject) params.set('projectId', selectedProject);
			if (selectedStatus) params.set('status', selectedStatus);
			if (selectedEnvironment) params.set('environmentId', selectedEnvironment);
			if (selectedMilestone) params.set('milestoneId', selectedMilestone);

			const res = await fetch(`/api/runs/list?${params}`);
			if (!res.ok) throw new Error('Failed to fetch test runs');

			const data = await res.json();
			testRuns = data.testRuns;
			total = data.pagination.total;
			totalPages = data.pagination.totalPages;
		} catch (err) {
			console.error(err);
			toastError('Failed to load test runs');
		} finally {
			loading = false;
		}
	}

	// Fetch projects for filter
	async function fetchProjects() {
		try {
			const res = await fetch('/api/projects');
			if (!res.ok) throw new Error('Failed to fetch projects');
			const data = await res.json();
			projects = data;
		} catch (err) {
			console.error(err);
		}
	}

	// Hydrate filters; only refetch if SSR did not provide the first page
	onMount(() => {
		selectedProject = projectId || '';
		if (!(initialMatchesProject && initial?.testRuns)) {
			fetchTestRuns();
		} else {
			loading = !true;
		}
		fetchProjects();
	});

	// Reset to the first page when a filter changes. Page changes are fetched
	// from goToPage so this does not subscribe to `page` and undo pagination.
	function handleFilterChange() {
		page = 1;
		fetchTestRuns();
	}

	// Handle search with debounce
	function handleSearch() {
		clearTimeout(searchDebounce);
		searchDebounce = setTimeout(() => {
			page = 1;
			fetchTestRuns();
		}, 300);
	}

	// Pagination
	function goToPage(newPage: number) {
		if (newPage < 1 || newPage > totalPages || newPage === page) return;
		page = newPage;
		fetchTestRuns();
	}

	// Status badge styling
	function getStatusColor(status: string) {
		const colors: Record<string, string> = {
			PLANNED: 'preset-filled-surface-500',
			IN_PROGRESS: 'preset-filled-primary-500',
			COMPLETED: 'preset-filled-success-500',
			ABORTED: 'preset-filled-error-500'
		};
		return colors[status] || 'preset-filled-surface-500';
	}

	// Format date
	function formatDate(date: string | null) {
		if (!date) return 'N/A';
		return new Date(date).toLocaleString();
	}

	// Format duration
	function formatDuration(startedAt: string | null, completedAt: string | null) {
		if (!startedAt) return 'Not started';
		if (!completedAt) return 'In progress';

		const start = new Date(startedAt).getTime();
		const end = new Date(completedAt).getTime();
		const durationMs = end - start;

		const seconds = Math.floor(durationMs / 1000);
		const minutes = Math.floor(seconds / 60);
		const hours = Math.floor(minutes / 60);

		if (hours > 0) {
			return `${hours}h ${minutes % 60}m`;
		} else if (minutes > 0) {
			return `${minutes}m ${seconds % 60}s`;
		} else {
			return `${seconds}s`;
		}
	}

	// Calculate pass rate (excludes skipped tests, following industry standard)
	function getPassRate(stats: any) {
		const executedTests = stats.passed + stats.failed + stats.blocked;
		if (executedTests === 0) return 0;
		return Math.round((stats.passed / executedTests) * 100);
	}
</script>

<div class="container mx-auto max-w-7xl px-4 py-8" data-testid="test-runs-page">
	<!-- Header -->
	<div class="mb-8" data-testid="test-runs-header">
		<h1 class="mb-2 text-4xl font-bold">Test Runs</h1>
		<p class="text-lg text-surface-600-400">View and manage all test execution runs</p>
	</div>

	<!-- Search and Filters -->
	<div class="mb-6 card p-6" data-testid="search-and-filters">
		<div class="mb-4 flex flex-col gap-4 lg:flex-row lg:items-center">
			<!-- Search -->
			<div class="relative flex-1">
				<Search class="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-surface-500" />
				<input
					type="text"
					placeholder="Search test runs..."
					class="input w-full pl-10"
					bind:value={search}
					oninput={handleSearch}
					data-testid="search-input"
				/>
			</div>

			<!-- Project Filter -->
			<select
				class="select w-full lg:w-48"
				bind:value={selectedProject}
				onchange={handleFilterChange}
				data-testid="project-filter"
			>
				<option value="">All Projects</option>
				{#each projects as project}
					<option value={project.id}>{project.name}</option>
				{/each}
			</select>

			<!-- Status Filter -->
			<select
				class="select w-full lg:w-48"
				bind:value={selectedStatus}
				onchange={handleFilterChange}
				data-testid="status-filter"
			>
				<option value="">All Statuses</option>
				<option value="PLANNED">Planned</option>
				<option value="IN_PROGRESS">In Progress</option>
				<option value="COMPLETED">Completed</option>
				<option value="ABORTED">Aborted</option>
			</select>
		</div>

		<!-- Stats -->
		<div
			class="flex items-center gap-4 text-sm text-surface-600-400"
			data-testid="filter-stats"
		>
			<span data-testid="results-count">
				{#if loading}
					Loading test runs…
				{:else}
					Showing {testRuns.length} of {total} test runs
				{/if}
			</span>
			{#if search || selectedProject || selectedStatus}
				<button
					class="text-primary-500 hover:underline"
					onclick={() => {
						search = '';
						selectedProject = '';
						selectedStatus = '';
						selectedEnvironment = '';
						selectedMilestone = '';
						page = 1;
						fetchTestRuns();
					}}
					data-testid="clear-filters-button"
				>
					Clear filters
				</button>
			{/if}
		</div>
	</div>

	<!-- Test Runs List -->
	{#if loading}
		<div class="flex items-center justify-center py-20" data-testid="runs-loading">
			<Loader2 class="h-8 w-8 animate-spin text-primary-500" />
		</div>
	{:else if testRuns.length === 0}
		<div class="card p-12 text-center" data-testid="no-runs-empty-state">
			<Play class="mx-auto mb-4 h-16 w-16 text-surface-400" />
			<h2 class="mb-2 text-xl font-bold">No test runs found</h2>
			<p class="text-surface-600-400">
				{#if search || selectedProject || selectedStatus}
					Try adjusting your filters
				{:else}
					Start by creating a test run in a project
				{/if}
			</p>
		</div>
	{:else}
		<div class="space-y-4" data-testid="runs-list">
			{#each testRuns as testRun (testRun.id)}
				<a
					href={`/projects/${projectId}/runs/${testRun.id}`}
					class="block w-full card p-6 text-left transition-all hover:border-primary-500 hover:shadow-lg"
					data-testid="run-item"
					data-run-id={testRun.id}
				>
					<div
						class="mb-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
					>
						<div class="flex-1">
							<div class="mb-2 flex items-center gap-3">
								<h3 class="text-xl font-bold" data-testid="run-name">
									{testRun.name}
								</h3>
								<span
									class="badge {getStatusColor(testRun.status)}"
									data-testid="run-status"
								>
									{testRun.status}
								</span>
								{#if testRun.environment}
									<span
										class="badge preset-outlined-surface-500"
										data-testid="run-environment"
									>
										{testRun.environment.name}
									</span>
								{/if}
							</div>
							{#if testRun.description}
								<p class="mb-2 text-surface-600-400" data-testid="run-description">
									{testRun.description}
								</p>
							{/if}
							<div
								class="flex items-center gap-4 text-sm text-surface-600-400"
								data-testid="run-metadata"
							>
								<span data-testid="run-project"
									>{testRun.project.name} ({testRun.project.key})</span
								>
								{#if testRun.milestone}
									<span data-testid="run-milestone"
										>• {testRun.milestone.name}</span
									>
								{/if}
								<span data-testid="run-creator"
									>• Created by {testRun.creator.firstName ||
										testRun.creator.email}</span
								>
							</div>
						</div>

						<!-- Pass Rate -->
						{#if testRun.stats.total > 0}
							<div
								class="text-left sm:ml-4 sm:text-center"
								data-testid="run-pass-rate"
							>
								<div
									class="mb-1 text-3xl font-bold text-primary-500"
									data-testid="pass-rate-value"
								>
									{getPassRate(testRun.stats)}%
								</div>
								<div class="text-xs text-surface-600-400">Pass Rate</div>
							</div>
						{/if}
					</div>

					<!-- Test Results Stats -->
					<div
						class="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-surface-200-800 pt-4"
						data-testid="run-stats"
					>
						<div class="flex items-center gap-2">
							<CheckCircle2 class="h-5 w-5 text-success-500" />
							<span class="font-semibold" data-testid="run-passed-count"
								>{testRun.stats.passed}</span
							>
							<span class="text-sm text-surface-600-400">Passed</span>
						</div>
						<div class="flex items-center gap-2">
							<XCircle class="h-5 w-5 text-error-500" />
							<span class="font-semibold" data-testid="run-failed-count"
								>{testRun.stats.failed}</span
							>
							<span class="text-sm text-surface-600-400">Failed</span>
						</div>
						<div class="flex items-center gap-2">
							<AlertCircle class="h-5 w-5 text-warning-500" />
							<span class="font-semibold" data-testid="run-blocked-count"
								>{testRun.stats.blocked}</span
							>
							<span class="text-sm text-surface-600-400">Blocked</span>
						</div>
						<div class="flex items-center gap-2">
							<Circle class="h-5 w-5 text-surface-500" />
							<span class="font-semibold" data-testid="run-skipped-count"
								>{testRun.stats.skipped}</span
							>
							<span class="text-sm text-surface-600-400">Skipped</span>
						</div>
						<div class="flex items-center gap-2 sm:ml-auto">
							<span class="text-sm text-surface-600-400">Total:</span>
							<span class="font-semibold" data-testid="run-total-count"
								>{testRun.stats.total}</span
							>
						</div>
					</div>

					<!-- Timestamps -->
					<div
						class="flex items-center gap-6 text-xs text-surface-600-400"
						data-testid="run-timestamps"
					>
						<div class="flex items-center gap-2">
							<Clock class="h-4 w-4" />
							<span data-testid="run-started-date"
								>Started: {formatDate(testRun.startedAt)}</span
							>
						</div>
						{#if testRun.completedAt}
							<span data-testid="run-completed-date"
								>• Completed: {formatDate(testRun.completedAt)}</span
							>
							<span data-testid="run-duration"
								>• Duration: {formatDuration(
									testRun.startedAt,
									testRun.completedAt
								)}</span
							>
						{/if}
					</div>
				</a>
			{/each}
		</div>

		<!-- Pagination -->
		{#if totalPages > 1}
			<div class="mt-6 flex items-center justify-center gap-2" data-testid="pagination">
				<button
					class="btn preset-outlined-surface-500 btn-sm"
					disabled={page === 1}
					onclick={() => goToPage(page - 1)}
					data-testid="pagination-prev"
				>
					<ChevronLeft class="h-4 w-4" />
				</button>

				{#if page > 2}
					<button
						class="btn preset-outlined-surface-500 btn-sm"
						onclick={() => goToPage(1)}
						data-testid="pagination-first"
					>
						1
					</button>
					{#if page > 3}
						<span class="text-surface-500">...</span>
					{/if}
				{/if}

				{#if page > 1}
					<button
						class="btn preset-outlined-surface-500 btn-sm"
						onclick={() => goToPage(page - 1)}
						data-testid="pagination-prev-page"
					>
						{page - 1}
					</button>
				{/if}

				<button
					class="btn preset-filled-primary-500 btn-sm"
					disabled
					data-testid="pagination-current"
				>
					{page}
				</button>

				{#if page < totalPages}
					<button
						class="btn preset-outlined-surface-500 btn-sm"
						onclick={() => goToPage(page + 1)}
						data-testid="pagination-next-page"
					>
						{page + 1}
					</button>
				{/if}

				{#if page < totalPages - 1}
					{#if page < totalPages - 2}
						<span class="text-surface-500">...</span>
					{/if}
					<button
						class="btn preset-outlined-surface-500 btn-sm"
						onclick={() => goToPage(totalPages)}
						data-testid="pagination-last"
					>
						{totalPages}
					</button>
				{/if}

				<button
					class="btn preset-outlined-surface-500 btn-sm"
					disabled={page === totalPages}
					onclick={() => goToPage(page + 1)}
					data-testid="pagination-next"
				>
					<ChevronRight class="h-4 w-4" />
				</button>
			</div>
		{/if}
	{/if}
</div>
