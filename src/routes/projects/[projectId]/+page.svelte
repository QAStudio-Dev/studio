<script lang="ts">
	import {
		FolderOpen,
		TestTube2,
		PlayCircle,
		TrendingUp,
		Calendar,
		Users,
		Settings,
		FileText,
		Sparkles,
		Edit,
		Trash2,
		MoreVertical
	} from '@lucide/svelte';
	import { setSelectedProject, triggerProjectsRefresh } from '$lib/stores/projectStore';
	import { Dialog } from '@skeletonlabs/skeleton-svelte';
	import { goto, invalidateAll } from '$app/navigation';

	let { data } = $props();
	let { project, stats, recentRuns } = $derived(data);

	let projectActionsOpen = $state(!true);
	let projectActionsEl: HTMLDetailsElement | null = $state(null);

	$effect(() => {
		if (!projectActionsOpen) return;
		function onPointerDown(event: PointerEvent) {
			const target = event.target as Node | null;
			if (target && projectActionsEl && !projectActionsEl.contains(target)) {
				projectActionsOpen = !true;
			}
		}
		function onKeyDown(event: KeyboardEvent) {
			if (event.key === 'Escape') {
				projectActionsOpen = !true;
			}
		}
		document.addEventListener('pointerdown', onPointerDown);
		document.addEventListener('keydown', onKeyDown);
		return () => {
			document.removeEventListener('pointerdown', onPointerDown);
			document.removeEventListener('keydown', onKeyDown);
		};
	});

	// Edit modal state
	let showEditModal = $state(false);
	let editName = $state(project.name);
	let editKey = $state(project.key);
	let editDescription = $state(project.description || '');
	let isSaving = $state(false);
	let errorMessage = $state('');

	// Delete modal state
	let showDeleteModal = $state(false);
	let deleteConfirmation = $state('');
	let isDeleting = $state(false);
	let deleteError = $state('');

	// Set this project as selected when page loads
	$effect(() => {
		if (project) {
			setSelectedProject({
				id: project.id,
				name: project.name,
				key: project.key
			});
		}
	});

	function getStatusColor(status: string) {
		const colors: Record<string, string> = {
			PASSED: 'text-success-500',
			FAILED: 'text-error-500',
			BLOCKED: 'text-warning-500',
			SKIPPED: 'text-surface-500',
			IN_PROGRESS: 'text-primary-500'
		};
		return colors[status] || 'text-surface-500';
	}

	function getStatusBgColor(status: string) {
		const colors: Record<string, string> = {
			PASSED: 'bg-success-500/10',
			FAILED: 'bg-error-500/10',
			BLOCKED: 'bg-warning-500/10',
			SKIPPED: 'bg-surface-500/10',
			IN_PROGRESS: 'bg-primary-500/10'
		};
		return colors[status] || 'bg-surface-500/10';
	}

	function openEditModal() {
		editName = project.name;
		editKey = project.key;
		editDescription = project.description || '';
		errorMessage = '';
		showEditModal = true;
	}

	async function saveProject() {
		if (!editName.trim() || !editKey.trim()) {
			errorMessage = 'Name and key are required';
			return;
		}

		isSaving = true;
		errorMessage = '';

		try {
			const response = await fetch(`/api/projects/${project.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name: editName.trim(),
					key: editKey.trim().toUpperCase(),
					description: editDescription.trim() || null
				})
			});

			if (!response.ok) {
				const error = await response.json();
				errorMessage = error.error || 'Failed to update project';
				return;
			}

			// Update the selected project in the store
			setSelectedProject({
				id: project.id,
				name: editName.trim(),
				key: editKey.trim().toUpperCase()
			});

			// Refresh the page data
			await invalidateAll();
			showEditModal = false;
		} catch (error) {
			console.error('Error updating project:', error);
			errorMessage = 'Failed to update project';
		} finally {
			isSaving = false;
		}
	}

	function openDeleteModal() {
		projectActionsOpen = !true;
		deleteConfirmation = '';
		deleteError = '';
		showDeleteModal = true;
	}

	async function deleteProject() {
		if (deleteConfirmation !== project.key) {
			deleteError = `Please type "${project.key}" to confirm deletion`;
			return;
		}

		isDeleting = true;
		deleteError = '';

		try {
			const response = await fetch(`/api/projects/${project.id}`, {
				method: 'DELETE'
			});

			if (!response.ok) {
				const error = await response.json();
				deleteError = error.message || 'Failed to delete project';
				return;
			}

			// Close modal immediately to prevent showing error state
			showDeleteModal = false;

			// Clear the selected project from the store
			setSelectedProject(null);

			// Trigger project list refresh in header
			triggerProjectsRefresh();

			// Redirect to projects list (this will navigate away before any data refresh)
			goto('/projects');
		} catch (error) {
			console.error('Error deleting project:', error);
			deleteError = 'Failed to delete project';
		} finally {
			isDeleting = false;
		}
	}
</script>

<div class="container mx-auto max-w-7xl px-4 py-8" data-testid="project-detail-page">
	<!-- Header -->
	<div class="mb-8" data-testid="project-header">
		<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
			<div class="min-w-0 flex-1">
				<div class="mb-2 flex flex-wrap items-center gap-3">
					<h1 class="text-4xl font-bold break-words" data-testid="project-name">
						{project.name}
					</h1>
					<span class="badge preset-filled-surface-500" data-testid="project-key"
						>{project.key}</span
					>
				</div>
				{#if project.description}
					<p class="text-lg text-surface-600-400" data-testid="project-description">
						{project.description}
					</p>
				{/if}
			</div>
			<div class="flex shrink-0 flex-wrap items-center gap-2">
				<button
					onclick={openEditModal}
					class="btn flex items-center gap-2 preset-filled-primary-500"
					data-testid="edit-project-button"
				>
					<Edit class="h-4 w-4" />
					Edit
				</button>
				<details
					class="relative"
					bind:this={projectActionsEl}
					bind:open={projectActionsOpen}
				>
					<summary
						class="btn flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center gap-2 preset-outlined-surface-500 [&::-webkit-details-marker]:hidden"
						title="More actions"
						aria-label="More actions"
						data-testid="project-more-actions"
					>
						<MoreVertical class="h-4 w-4" />
					</summary>
					<div
						class="absolute right-0 z-20 mt-1 w-48 rounded-container border border-surface-200-800 bg-surface-100-900 p-1 shadow-xl"
					>
						<button
							onclick={openDeleteModal}
							class="flex min-h-11 w-full items-center gap-2 rounded-base px-3 py-2 text-left text-sm text-error-600-400 transition-colors hover:bg-surface-200-800"
							data-testid="delete-project-button"
						>
							<Trash2 class="h-4 w-4" />
							Delete project
						</button>
					</div>
				</details>
			</div>
		</div>

		<!-- Stats Cards -->
		<div
			class="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4"
			data-testid="project-stats"
		>
			<a
				href="/projects/{project.id}/cases"
				class="card p-4 transition-shadow hover:shadow-lg"
				data-testid="stat-card-test-cases"
			>
				<div class="flex items-center gap-3">
					<div class="rounded-container bg-primary-500/10 p-2">
						<TestTube2 class="h-5 w-5 text-primary-500" />
					</div>
					<div>
						<p class="text-sm text-surface-600-400">Test Cases</p>
						<p class="text-2xl font-bold" data-testid="total-test-cases">
							{stats.totalTestCases}
						</p>
					</div>
				</div>
			</a>

			<a
				href="/projects/{project.id}/cases"
				class="card p-4 transition-shadow hover:shadow-lg"
				data-testid="stat-card-test-suites"
			>
				<div class="flex items-center gap-3">
					<div class="rounded-container bg-secondary-500/10 p-2">
						<FolderOpen class="h-5 w-5 text-secondary-500" />
					</div>
					<div>
						<p class="text-sm text-surface-600-400">Test Suites</p>
						<p class="text-2xl font-bold" data-testid="total-suites">
							{stats.totalSuites}
						</p>
					</div>
				</div>
			</a>

			<a
				href="/projects/{project.id}/runs"
				class="card p-4 transition-shadow hover:shadow-lg"
				data-testid="stat-card-test-runs"
			>
				<div class="flex items-center gap-3">
					<div class="rounded-container bg-tertiary-500/10 p-2">
						<PlayCircle class="h-5 w-5 text-tertiary-500" />
					</div>
					<div>
						<p class="text-sm text-surface-600-400">Test Runs</p>
						<p class="text-2xl font-bold" data-testid="total-test-runs">
							{stats.totalTestRuns}
						</p>
					</div>
				</div>
			</a>

			<div class="card p-4" data-testid="stat-card-pass-rate">
				<div class="flex items-center gap-3">
					<div class="rounded-container bg-success-500/10 p-2">
						<TrendingUp class="h-5 w-5 text-success-500" />
					</div>
					<div>
						<p class="text-sm text-surface-600-400">Pass Rate</p>
						<p class="text-2xl font-bold">
							{stats.totalResults > 0
								? Math.round((stats.passedResults / stats.totalResults) * 100)
								: 0}%
						</p>
					</div>
				</div>
			</div>
		</div>
	</div>

	<div class="grid gap-6 lg:grid-cols-2">
		<!-- Recent Test Runs -->
		<div class="card p-6" data-testid="recent-test-runs">
			<div class="mb-4 flex items-center justify-between">
				<h2 class="text-xl font-bold">Recent Test Runs</h2>
				<a
					href="/projects/{project.id}/runs"
					class="text-sm text-primary-500 hover:underline"
					data-testid="view-all-runs-link"
				>
					View All
				</a>
			</div>

			{#if recentRuns.length === 0}
				<div
					class="py-8 text-center text-surface-600-400"
					data-testid="no-runs-empty-state"
				>
					<PlayCircle class="mx-auto mb-4 h-12 w-12 opacity-50" />
					<p>No test runs yet</p>
					<a
						href="/projects/{project.id}/runs"
						class="mt-2 inline-block text-primary-500 hover:underline"
						data-testid="create-first-run-link"
					>
						Create your first test run
					</a>
				</div>
			{:else}
				<div class="space-y-3">
					{#each recentRuns as run}
						<a
							href="/projects/{project.id}/runs/{run.id}"
							class="block rounded-container border border-surface-200-800 p-4 transition-colors hover:bg-surface-100-900"
							data-testid="recent-run-item"
						>
							<div
								class="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
							>
								<h3 class="min-w-0 font-medium break-words" data-testid="run-name">
									{run.name}
								</h3>
								<span
									class="badge shrink-0 self-start {getStatusBgColor(
										run.status
									)} {getStatusColor(run.status)}"
									data-testid="run-status"
								>
									{run.status}
								</span>
							</div>
							<div
								class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-surface-600-400"
								data-testid="run-metadata"
							>
								{#if run.environment}
									<span data-testid="run-environment">{run.environment.name}</span
									>
								{/if}
								{#if run.milestone}
									<span data-testid="run-milestone">{run.milestone.name}</span>
								{/if}
								<span data-testid="run-created-date"
									>{new Date(run.createdAt).toLocaleDateString()}</span
								>
							</div>
							{#if run._count}
								<div
									class="mt-2 flex items-center gap-3 text-sm"
									data-testid="run-results-summary"
								>
									<span class="text-success-500" data-testid="run-passed-count"
										>{run._count.passedResults || 0} passed</span
									>
									<span class="text-error-500" data-testid="run-failed-count"
										>{run._count.failedResults || 0} failed</span
									>
									<span class="text-surface-600-400" data-testid="run-total-count"
										>{run._count.totalResults || 0} total</span
									>
								</div>
							{/if}
						</a>
					{/each}
				</div>
			{/if}
		</div>

		<!-- Quick Links -->
		<div class="card p-6" data-testid="quick-actions">
			<h2 class="mb-4 text-xl font-bold">Quick Actions</h2>
			<div class="grid gap-3">
				<a
					href="/projects/{project.id}/cases"
					class="flex items-center gap-3 rounded-container border border-surface-200-800 p-4 transition-colors hover:bg-surface-100-900"
					data-testid="quick-action-manage-cases"
				>
					<TestTube2 class="h-5 w-5 text-primary-500" />
					<div>
						<p class="font-medium">Manage Test Cases</p>
						<p class="text-sm text-surface-600-400">Create and organize test cases</p>
					</div>
				</a>

				<a
					href="/projects/{project.id}/runs"
					class="flex items-center gap-3 rounded-container border border-surface-200-800 p-4 transition-colors hover:bg-surface-100-900"
					data-testid="quick-action-view-runs"
				>
					<PlayCircle class="h-5 w-5 text-tertiary-500" />
					<div>
						<p class="font-medium">View Test Runs</p>
						<p class="text-sm text-surface-600-400">Track test execution history</p>
					</div>
				</a>

				<a
					href="/projects/{project.id}/healing"
					class="flex items-center gap-3 rounded-container border border-surface-200-800 p-4 transition-colors hover:bg-surface-100-900"
					data-testid="quick-action-healing"
				>
					<Sparkles class="h-5 w-5 text-warning-500" />
					<div>
						<p class="font-medium">AI Healing</p>
						<p class="text-sm text-surface-600-400">
							Review suggested fixes for failing tests
						</p>
					</div>
				</a>

				<a
					href="/docs"
					class="flex items-center gap-3 rounded-container border border-surface-200-800 p-4 transition-colors hover:bg-surface-100-900"
					data-testid="quick-action-api-docs"
				>
					<FileText class="h-5 w-5 text-secondary-500" />
					<div>
						<p class="font-medium">API Documentation</p>
						<p class="text-sm text-surface-600-400">
							Integrate with your test framework
						</p>
					</div>
				</a>
			</div>
		</div>
	</div>

	<!-- Project Details -->
	<div class="mt-6 card p-6" data-testid="project-details">
		<h2 class="mb-4 text-xl font-bold">Project Details</h2>
		<div class="grid gap-4 md:grid-cols-2">
			<div>
				<p class="mb-1 text-sm text-surface-600-400">Created by</p>
				<p class="font-medium" data-testid="project-creator">
					{project.creator.firstName || project.creator.email}
				</p>
			</div>
			{#if project.team}
				<div>
					<p class="mb-1 text-sm text-surface-600-400">Team</p>
					<p class="font-medium" data-testid="project-team">{project.team.name}</p>
				</div>
			{/if}
			<div>
				<p class="mb-1 text-sm text-surface-600-400">Created on</p>
				<p class="font-medium" data-testid="project-created-date">
					{new Date(project.createdAt).toLocaleDateString()}
				</p>
			</div>
			<div>
				<p class="mb-1 text-sm text-surface-600-400">Last updated</p>
				<p class="font-medium" data-testid="project-updated-date">
					{new Date(project.updatedAt).toLocaleDateString()}
				</p>
			</div>
		</div>
	</div>
</div>

<!-- Edit Project Dialog -->
<Dialog open={showEditModal} onOpenChange={(e) => (showEditModal = e.open)}>
	<Dialog.Backdrop class="fixed inset-0 z-40 bg-black/50" />
	<Dialog.Positioner class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<Dialog.Content class="w-full max-w-lg" data-testid="edit-project-dialog">
			<div class="card rounded-container bg-surface-50-950 p-6 shadow-xl">
				<div class="mb-6 flex items-center justify-between">
					<h2 class="text-2xl font-bold">Edit Project</h2>
					<Dialog.CloseTrigger
						class="btn-icon preset-tonal"
						data-testid="close-edit-dialog"
					>
						<span class="text-xl">&times;</span>
					</Dialog.CloseTrigger>
				</div>

				{#if errorMessage}
					<div
						class="mb-4 rounded-container bg-error-500/10 p-3 text-sm text-error-500"
						data-testid="edit-error-message"
					>
						{errorMessage}
					</div>
				{/if}

				<form
					onsubmit={(e) => {
						e.preventDefault();
						saveProject();
					}}
					class="space-y-4"
					data-testid="edit-project-form"
				>
					<!-- Project Name -->
					<div>
						<label for="edit-name" class="mb-2 block text-sm font-medium">
							Project Name <span class="text-error-500">*</span>
						</label>
						<input
							id="edit-name"
							type="text"
							bind:value={editName}
							required
							class="input"
							placeholder="My Project"
							data-testid="edit-name-input"
						/>
					</div>

					<!-- Project Key -->
					<div>
						<label for="edit-key" class="mb-2 block text-sm font-medium">
							Project Key <span class="text-error-500">*</span>
						</label>
						<input
							id="edit-key"
							type="text"
							bind:value={editKey}
							required
							maxlength="10"
							pattern="[A-Z0-9]+"
							class="input uppercase"
							placeholder="PROJ"
							data-testid="edit-key-input"
							oninput={(e) => {
								const target = e.target as HTMLInputElement;
								target.value = target.value.toUpperCase();
							}}
						/>
						<p class="mt-1 text-xs text-surface-600-400">
							3-10 uppercase letters/numbers (e.g., PROJ, QA, TEST123)
						</p>
					</div>

					<!-- Description -->
					<div>
						<label for="edit-description" class="mb-2 block text-sm font-medium">
							Description
						</label>
						<textarea
							id="edit-description"
							bind:value={editDescription}
							rows="3"
							class="input"
							placeholder="Optional description"
							data-testid="edit-description-input"></textarea>
					</div>

					<!-- Actions -->
					<div class="flex justify-end gap-3 pt-4">
						<button
							type="button"
							onclick={() => (showEditModal = false)}
							class="btn preset-outlined"
							disabled={isSaving}
							data-testid="cancel-edit-button"
						>
							Cancel
						</button>
						<button
							type="submit"
							class="btn preset-filled-primary-500"
							disabled={isSaving}
							data-testid="save-project-button"
						>
							{isSaving ? 'Saving...' : 'Save Changes'}
						</button>
					</div>
				</form>
			</div>
		</Dialog.Content>
	</Dialog.Positioner>
</Dialog>

<!-- Delete Project Dialog -->
<Dialog open={showDeleteModal} onOpenChange={(e) => (showDeleteModal = e.open)}>
	<Dialog.Backdrop class="fixed inset-0 z-40 bg-black/50" />
	<Dialog.Positioner class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<Dialog.Content class="w-full max-w-lg" data-testid="delete-project-dialog">
			<div class="card rounded-container bg-surface-50-950 p-6 shadow-xl">
				<div class="mb-6 flex items-center justify-between">
					<h2 class="text-2xl font-bold text-error-500">Delete Project</h2>
					<Dialog.CloseTrigger
						class="btn-icon preset-tonal"
						data-testid="close-delete-dialog"
					>
						<span class="text-xl">&times;</span>
					</Dialog.CloseTrigger>
				</div>

				<div class="mb-6 space-y-4">
					<!-- Warning -->
					<div
						class="rounded-container border border-error-500/20 bg-error-500/10 p-4"
						data-testid="delete-warning"
					>
						<div class="flex items-start gap-3">
							<Trash2 class="mt-0.5 h-5 w-5 flex-shrink-0 text-error-500" />
							<div class="flex-1">
								<p class="mb-2 font-semibold text-error-500">
									This action cannot be undone!
								</p>
								<p class="text-sm text-surface-600-400">
									Deleting this project will permanently remove:
								</p>
								<ul class="mt-2 space-y-1 text-sm text-surface-600-400">
									<li>• All test cases ({stats.totalTestCases})</li>
									<li>• All test suites ({stats.totalSuites})</li>
									<li>• All test runs ({stats.totalTestRuns})</li>
									<li>• All test results ({stats.totalResults})</li>
									<li>• All attachments and files</li>
									<li>• All milestones and environments</li>
								</ul>
							</div>
						</div>
					</div>

					<!-- Project Info -->
					<div
						class="rounded-container border border-surface-200-800 bg-surface-100-900 p-4"
						data-testid="delete-project-info"
					>
						<p class="mb-2 text-sm text-surface-600-400">You are about to delete:</p>
						<p class="text-lg font-semibold">{project.name}</p>
						<p class="mt-1 text-sm text-surface-600-400">Key: {project.key}</p>
					</div>

					{#if deleteError}
						<div
							class="rounded-container bg-error-500/10 p-3 text-sm text-error-500"
							data-testid="delete-error-message"
						>
							{deleteError}
						</div>
					{/if}

					<!-- Confirmation Input -->
					<div>
						<label for="delete-confirmation" class="mb-2 block text-sm font-medium">
							Type <code
								class="rounded bg-surface-200-800 px-1.5 py-0.5 font-mono text-sm"
								>{project.key}</code
							> to confirm deletion
						</label>
						<input
							id="delete-confirmation"
							type="text"
							bind:value={deleteConfirmation}
							class="input"
							placeholder={project.key}
							autocomplete="off"
							disabled={isDeleting}
							data-testid="delete-confirmation-input"
						/>
					</div>
				</div>

				<!-- Actions -->
				<div class="flex justify-end gap-3">
					<button
						type="button"
						onclick={() => (showDeleteModal = false)}
						class="btn preset-outlined"
						disabled={isDeleting}
						data-testid="cancel-delete-button"
					>
						Cancel
					</button>
					<button
						type="button"
						onclick={deleteProject}
						class="btn preset-filled-error-500"
						disabled={isDeleting || deleteConfirmation !== project.key}
						data-testid="confirm-delete-button"
					>
						{isDeleting ? 'Deleting...' : 'Delete Project'}
					</button>
				</div>
			</div>
		</Dialog.Content>
	</Dialog.Positioner>
</Dialog>
