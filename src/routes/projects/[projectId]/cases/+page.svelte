<script lang="ts">
	import { toastError, toastSuccess, toastWarning, toastInfo } from '$lib/toast';

	import {
		Plus,
		FolderOpen,
		FolderPlus,
		ChevronRight,
		ChevronDown,
		TestTube2,
		ExternalLink,
		CheckCircle2,
		AlertCircle,
		MoreVertical,
		GripVertical,
		Play,
		Trash2,
		Search
	} from '@lucide/svelte';
	import { Dialog, Portal } from '@skeletonlabs/skeleton-svelte';
	import { invalidateAll } from '$app/navigation';
	import { untrack } from 'svelte';
	import DraggableTestCase from '$lib/components/DraggableTestCase.svelte';
	import TestCaseDropZone from '$lib/components/TestCaseDropZone.svelte';
	import QALoader from '$lib/loaders/original/QALoader.svelte';
	import TestCaseInsertionZone from '$lib/components/TestCaseInsertionZone.svelte';
	import NestedTestSuite from '$lib/components/NestedTestSuite.svelte';
	import NestedSuiteTestCases from '$lib/components/NestedSuiteTestCases.svelte';
	import LoadMoreButton from '$lib/components/LoadMoreButton.svelte';
	import { setSelectedProject } from '$lib/stores/projectStore';

	let { data } = $props();
	let { project, stats } = $derived(data);
	let uncategorizedCount = $derived(data.uncategorizedCount ?? project.testCases?.length ?? 0);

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

	// State - Initialize expanded suites
	let expandedSuites = $state<Set<string>>(new Set());
	let creatingTestCase = $state<string | null>(null); // suiteId or 'root'
	let creatingSuite = $state(!true);
	let selectedTestCase = $state<any | null>(null);
	let showTestCaseModal = $state(!true);
	let showDeleteConfirm = $state(!true);
	let testCaseToDelete = $state<any | null>(null);
	let deleting = $state(!true);

	// Search / filter (client-side over SSR payload)
	let caseSearch = $state('');
	let caseSearchDebounced = $state('');
	let caseSearchDebounce: ReturnType<typeof setTimeout> | null = null;
	let modalLoading = $state(!true);
	let modalError = $state<string | null>(null);

	function handleCaseSearchInput(value: string) {
		caseSearch = value;
		if (caseSearchDebounce) clearTimeout(caseSearchDebounce);
		caseSearchDebounce = setTimeout(() => {
			caseSearchDebounced = caseSearch.trim().toLowerCase();
		}, 300);
	}

	function caseMatchesSearch(testCase: { title?: string | null }, query: string) {
		if (!query) return true;
		return (testCase.title || '').toLowerCase().includes(query);
	}

	/** Suite ids (and null for uncategorized) that have a case matching the current search. */
	let matchingSuiteIds = $state<Set<string | null>>(new Set());
	let matchingSuiteIdsQuery = $state('');

	function suiteHasMatchingCase(
		suite: any,
		allSuites: any[],
		matchIds: Set<string | null>
	): boolean {
		if (matchIds.has(suite.id)) return true;
		return allSuites
			.filter((s) => s.parentId === suite.id)
			.some((child) => suiteHasMatchingCase(child, allSuites, matchIds));
	}

	function suiteMatchesSearch(suite: any, query: string, allSuites: any[]): boolean {
		if (!query) return true;
		if ((suite.name || '').toLowerCase().includes(query)) return true;
		// Case-title hits keep this suite (and ancestors via recursive calls below).
		// Do not return early when the set is non-empty — that skipped nested suite-name matches.
		if (
			matchingSuiteIdsQuery === query &&
			suiteHasMatchingCase(suite, allSuites, matchingSuiteIds)
		) {
			return true;
		}
		// Keep parent suites that have a matching child suite name
		return allSuites
			.filter((s) => s.parentId === suite.id)
			.some((child) => suiteMatchesSearch(child, query, allSuites));
	}

	// Suites for tree: name match OR suite/descendant has a matching case title
	let filteredSuites = $derived.by(() => {
		const query = caseSearchDebounced;
		if (!query) return project.testSuites;
		void matchingSuiteIds;
		void matchingSuiteIdsQuery;
		return project.testSuites.filter((suite) =>
			suiteMatchesSearch(suite, query, project.testSuites)
		);
	});

	const PAGE_SIZE = 50;
	let uncategorizedPage = $state(1);
	let uncategorizedTotal = $state(0);
	let uncategorizedLoading = $state(!true);
	let uncategorizedHasMore = $derived((project.testCases?.length || 0) < uncategorizedTotal);

	$effect(() => {
		uncategorizedTotal = Number(data.uncategorizedCount ?? project.testCases?.length ?? 0);
		uncategorizedPage = 1;
	});

	$effect(() => {
		const query = caseSearchDebounced;
		if (!query) {
			matchingSuiteIds = new Set();
			matchingSuiteIdsQuery = '';
			return;
		}
		let cancelled = !true;
		(async () => {
			try {
				const params = new URLSearchParams({
					aggregate: 'matchingSuiteIds',
					search: query,
					fields: 'list'
				});
				const res = await fetch(`/api/projects/${project.id}/cases?${params}`);
				if (!res.ok || cancelled) return;
				const body = await res.json();
				if (cancelled) return;
				matchingSuiteIds = new Set((body.matchingSuiteIds || []) as Array<string | null>);
				matchingSuiteIdsQuery = query;
			} catch (err) {
				console.error(err);
			}
		})();
		return () => {
			cancelled = true;
		};
	});

	$effect(() => {
		// Refetch uncategorized when search changes (not when other suites expand/collapse)
		const query = caseSearchDebounced;
		const rootOpen = untrack(() => expandedSuites.has('root'));
		if (!rootOpen) return;
		void query;
		uncategorizedPage = 0;
		void loadUncategorizedPage(1, true);
	});

	async function loadUncategorizedPage(nextPage: number, replace = !true) {
		uncategorizedLoading = true;
		try {
			const params = new URLSearchParams({
				page: String(nextPage),
				limit: String(PAGE_SIZE),
				fields: 'list',
				suiteId: '__none__'
			});
			if (caseSearchDebounced) params.set('search', caseSearchDebounced);
			const res = await fetch(`/api/projects/${project.id}/cases?${params}`);
			if (!res.ok) throw new Error('Failed to load uncategorized cases');
			const body = await res.json();
			const rows = body.data || [];
			uncategorizedTotal = body.pagination?.total ?? rows.length;
			if (replace || nextPage === 1) {
				project.testCases = rows;
			} else {
				const existingIds = new Set((project.testCases || []).map((c: any) => c.id));
				project.testCases = [
					...(project.testCases || []),
					...rows.filter((c: any) => !existingIds.has(c.id))
				];
			}
			uncategorizedPage = nextPage;
		} catch (err) {
			console.error(err);
			toastError('Failed to load uncategorized cases');
		} finally {
			uncategorizedLoading = !true;
		}
	}

	// Get only root-level suites (those without a parent) after filter
	let rootSuites = $derived(filteredSuites.filter((s) => !s.parentId));

	// Drag and drop state
	let draggedTestCase = $state<any | null>(null);
	let dragOverSuite = $state<string | null>(null);
	let dragOverPosition = $state<{ suiteId: string | null; index: number } | null>(null);
	let draggedSuite = $state<any | null>(null);
	let dragOverSuitePosition = $state<number | null>(null);

	// New test case form
	let newTestCaseTitle = $state('');
	let newTestCaseDescription = $state('');
	let loading = $state(!true);

	// New suite form
	let newSuiteName = $state('');
	let newSuiteDescription = $state('');
	let newSuiteParentId = $state<string | null>(null);

	function toggleSuite(suiteId: string, forceToggle = !true) {
		if (expandedSuites.has(suiteId) && !forceToggle) {
			// Suite is already expanded - scroll to it instead of collapsing
			const element = document.getElementById(`suite-${suiteId}`);
			if (element) {
				element.scrollIntoView({ behavior: 'smooth', block: 'start' });
			}
		} else if (expandedSuites.has(suiteId) && forceToggle) {
			// Force collapse
			expandedSuites.delete(suiteId);
			expandedSuites = new Set(expandedSuites);
		} else {
			// Suite is collapsed - expand it
			expandedSuites.add(suiteId);
			expandedSuites = new Set(expandedSuites);

			if (suiteId === 'root') {
				// Reload so clearing search while collapsed does not keep stale matches
				void loadUncategorizedPage(1, true);
			}

			// Wait for DOM to update, then scroll to it
			setTimeout(() => {
				const element = document.getElementById(`suite-${suiteId}`);
				if (element) {
					element.scrollIntoView({ behavior: 'smooth', block: 'start' });
				}
			}, 100);
		}
	}

	function startCreatingTestCase(suiteId: string | null) {
		creatingTestCase = suiteId || 'root';
		newTestCaseTitle = '';
		newTestCaseDescription = '';
		if (!suiteId && !expandedSuites.has('root')) {
			expandedSuites.add('root');
			expandedSuites = new Set(expandedSuites);
		}
	}

	function cancelCreatingTestCase() {
		creatingTestCase = null;
	}

	function replaceOptimisticTestCase(
		optimisticId: string,
		savedTestCase: Record<string, unknown>,
		targetSuiteId: string | null
	) {
		if (targetSuiteId) {
			const suite = project.testSuites.find((s) => s.id === targetSuiteId);
			if (suite) {
				suite.testCases =
					suite.testCases?.map((tc) =>
						tc.id === optimisticId ? { ...tc, ...savedTestCase } : tc
					) || [];
			} else if (import.meta.env.DEV) {
				console.warn(
					`replaceOptimisticTestCase: no suite in project.testSuites for targetSuiteId=${targetSuiteId}, optimisticId=${optimisticId}`
				);
			}
		} else {
			project.testCases =
				project.testCases?.map((tc) =>
					tc.id === optimisticId ? { ...tc, ...savedTestCase } : tc
				) || [];
		}
		project = { ...project };
	}

	async function handleCreateTestCase(suiteId: string | null, keepOpen = true) {
		if (!newTestCaseTitle.trim()) return;

		// Store values before clearing
		const title = newTestCaseTitle.trim();
		const description = newTestCaseDescription.trim();

		// Create optimistic test case
		const optimisticTestCase = {
			id: `temp-${Date.now()}`,
			title,
			description,
			suiteId,
			priority: 'MEDIUM',
			type: 'FUNCTIONAL',
			automationStatus: 'NOT_AUTOMATED',
			status: 'ACTIVE',
			order: 0,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString()
		};

		// Immediately add to UI
		if (suiteId) {
			const suite = project.testSuites.find((s) => s.id === suiteId);
			if (suite) {
				suite.testCases = [...(suite.testCases || []), optimisticTestCase as any];
				suite.caseCount = (suite.caseCount ?? 0) + 1;
			}
		} else {
			project.testCases = [...(project.testCases || []), optimisticTestCase as any];
			uncategorizedTotal += 1;
		}
		project = { ...project };

		// Clear form immediately for next entry
		newTestCaseTitle = '';
		newTestCaseDescription = '';

		// Focus back to title input immediately
		setTimeout(() => {
			const input = document.querySelector<HTMLInputElement>(
				'input[placeholder="Test case title (press Enter to create)"]'
			);
			input?.focus();
		}, 10);

		// Make API call in background
		try {
			const res = await fetch(`/api/projects/${project.id}/cases`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					title,
					description,
					suiteId
				})
			});

			if (!res.ok) throw new Error('Failed to create test case');

			const { testCase: savedTestCase } = await res.json();
			replaceOptimisticTestCase(optimisticTestCase.id, savedTestCase, suiteId);

			// Refresh data in background for full consistency (order, stats, etc.)
			void invalidateAll();
		} catch (err) {
			console.error(err);
			// Remove optimistic test case on error
			if (suiteId) {
				const suite = project.testSuites.find((s) => s.id === suiteId);
				if (suite) {
					suite.testCases =
						suite.testCases?.filter((tc) => tc.id !== optimisticTestCase.id) || [];
				}
			} else {
				project.testCases =
					project.testCases?.filter((tc) => tc.id !== optimisticTestCase.id) || [];
			}
			project = { ...project };
			toastError(
				'Failed to create test case: ' +
					(err instanceof Error ? err.message : 'Unknown error')
			);
		}
	}

	function startCreatingSuite(parentId: string | null = null) {
		creatingSuite = true;
		newSuiteName = '';
		newSuiteDescription = '';
		newSuiteParentId = parentId;
	}

	function cancelCreatingSuite() {
		creatingSuite = !true;
	}

	async function handleCreateSuite(event?: Event) {
		event?.preventDefault();
		if (!newSuiteName.trim()) return;

		loading = true;
		try {
			const res = await fetch(`/api/projects/${project.id}/suites`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name: newSuiteName,
					description: newSuiteDescription,
					parentId: newSuiteParentId
				})
			});

			if (!res.ok) throw new Error('Failed to create suite');

			await invalidateAll();
			creatingSuite = !true;
		} catch (err) {
			console.error(err);
			toastError('Failed to create suite');
		} finally {
			loading = !true;
		}
	}

	let modalLoadId = 0;

	async function openTestCaseModal(testCase: any) {
		const loadId = ++modalLoadId;
		selectedTestCase = testCase;
		showTestCaseModal = true;
		modalLoading = true;
		modalError = null;
		try {
			const res = await fetch(`/api/projects/${project.id}/cases/${testCase.id}`);
			if (loadId !== modalLoadId) return;
			if (res.ok) {
				const full = await res.json();
				if (loadId !== modalLoadId) return;
				selectedTestCase = { ...testCase, ...full };
			} else {
				modalError = 'Failed to load test case details. Please try again.';
			}
		} catch (err) {
			if (loadId !== modalLoadId) return;
			console.error('Failed to load test case details:', err);
			modalError = 'Failed to load test case details. Please try again.';
		} finally {
			if (loadId === modalLoadId) modalLoading = !true;
		}
	}

	function requestDeleteTestCase(testCase: any) {
		testCaseToDelete = testCase;
		showDeleteConfirm = true;
		if (showTestCaseModal) {
			modalLoadId++;
			showTestCaseModal = !true;
		}
	}

	function removeTestCaseFromProject(testCaseId: string, suiteId: string | null) {
		if (suiteId) {
			const suite = project.testSuites.find((s) => s.id === suiteId);
			if (suite) {
				suite.testCases = suite.testCases?.filter((tc) => tc.id !== testCaseId) || [];
				suite.caseCount = Math.max(0, (suite.caseCount ?? 1) - 1);
			}
		} else {
			project.testCases = project.testCases?.filter((tc) => tc.id !== testCaseId) || [];
			uncategorizedTotal = Math.max(0, uncategorizedTotal - 1);
		}
		project = { ...project };
	}

	async function confirmDeleteTestCase() {
		if (!testCaseToDelete) return;

		const { id: testCaseId, suiteId } = testCaseToDelete;
		deleting = true;

		try {
			const res = await fetch(`/api/projects/${project.id}/cases/${testCaseId}`, {
				method: 'DELETE'
			});

			if (!res.ok) {
				const errorData = await res.json();
				throw new Error(errorData.message || 'Failed to delete test case');
			}

			removeTestCaseFromProject(testCaseId, suiteId ?? null);
			showDeleteConfirm = !true;
			testCaseToDelete = null;
			void invalidateAll();
		} catch (err) {
			console.error(err);
			toastError(
				'Failed to delete test case: ' +
					(err instanceof Error ? err.message : 'Unknown error')
			);
		} finally {
			deleting = !true;
		}
	}

	// Drag and drop handlers
	// Store the ID for use in async operation
	let originalTestCaseId = $state<string | null>(null);

	function handleDragStart(event: DragEvent, testCase: any) {
		if (caseSearchDebounced) {
			event.preventDefault();
			toastWarning('Clear search before reordering test cases');
			return;
		}
		draggedTestCase = testCase;
		originalTestCaseId = testCase.id;
		if (event.dataTransfer) {
			event.dataTransfer.effectAllowed = 'move';
			const target = event.currentTarget as HTMLElement;
			event.dataTransfer.setData('text/html', target.innerHTML);
		}
	}

	function handleDragEnd() {
		// unchanged
		draggedTestCase = null;
		dragOverSuite = null;
		dragOverPosition = null;
		originalTestCaseId = null;
	}

	function handleDragOver(event: DragEvent, suiteId: string | null) {
		event.preventDefault();
		if (event.dataTransfer) {
			event.dataTransfer.dropEffect = 'move';
		}
		dragOverSuite = suiteId;
	}

	function handleDragLeave() {
		dragOverSuite = null;
	}

	function handleInsertionDragOver(event: DragEvent, suiteId: string | null, index: number) {
		event.preventDefault();
		event.stopPropagation();
		if (event.dataTransfer) {
			event.dataTransfer.dropEffect = 'move';
		}
		dragOverPosition = { suiteId, index };
	}

	function handleInsertionDragLeave() {
		dragOverPosition = null;
	}

	// Suite drag handlers
	function handleSuiteDragStart(event: DragEvent, suite: any) {
		draggedSuite = suite;
		if (event.dataTransfer) {
			event.dataTransfer.effectAllowed = 'move';
		}
	}

	function handleSuiteDragEnd() {
		draggedSuite = null;
		dragOverSuitePosition = null;
	}

	async function handleDropSuiteOnSuite(draggedSuiteId: string, targetSuiteId: string) {
		// Move suite to be a child of target suite
		try {
			const res = await fetch(`/api/suites/${draggedSuiteId}/move-to-parent`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					parentId: targetSuiteId
				})
			});

			if (!res.ok) {
				throw new Error('Failed to move suite');
			}

			// Refresh data
			await invalidateAll();
		} catch (err) {
			console.error(err);
			toastError('Failed to move suite');
		}
	}

	function handleSuiteDragOver(event: DragEvent, index: number) {
		event.preventDefault();
		event.stopPropagation();
		if (event.dataTransfer) {
			event.dataTransfer.dropEffect = 'move';
		}
		dragOverSuitePosition = index;
	}

	function handleSuiteDragLeave() {
		dragOverSuitePosition = null;
	}

	async function handleSuiteDrop(event: DragEvent, targetIndex: number) {
		event.preventDefault();
		event.stopPropagation();

		if (!draggedSuite) return;

		const suiteId = draggedSuite.id;
		const movedSuite = { ...draggedSuite };

		// Clear drag state
		draggedSuite = null;
		dragOverSuitePosition = null;

		// Find current index
		const currentIndex = project.testSuites.findIndex((s) => s.id === suiteId);
		if (currentIndex === -1) return;

		// Adjust target index if moving down
		let adjustedIndex = targetIndex;
		if (currentIndex < targetIndex) {
			adjustedIndex = targetIndex - 1;
		}

		// Optimistically update local data
		const suites = [...project.testSuites];
		suites.splice(currentIndex, 1);
		suites.splice(adjustedIndex, 0, movedSuite);
		project.testSuites = suites;
		project = { ...project };

		try {
			const res = await fetch(`/api/suites/${suiteId}/reorder`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ order: adjustedIndex })
			});

			if (!res.ok) throw new Error('Failed to reorder suite');

			invalidateAll();
		} catch (err) {
			console.error(err);
			toastError('Failed to move suite. Rolling back...');
			await invalidateAll();
		}
	}

	async function handleInsertionDrop(
		event: DragEvent,
		targetSuiteId: string | null,
		targetIndex: number
	) {
		event.preventDefault();
		event.stopPropagation();

		if (!draggedTestCase) return;

		// Search results are a filtered page — do not treat their index as suite order
		if (caseSearchDebounced) {
			draggedTestCase = null;
			dragOverSuite = null;
			dragOverPosition = null;
			toastWarning('Clear search before reordering test cases');
			return;
		}

		// Store the test case ID and details before clearing draggedTestCase
		const testCaseId = draggedTestCase.id;
		const movedTestCase = { ...draggedTestCase };
		const currentSuiteId = movedTestCase.suiteId;

		// Clear drag state immediately
		draggedTestCase = null;
		dragOverSuite = null;
		dragOverPosition = null;

		// Optimistically update the local data
		// Remove from current location
		let removedIndex = -1;
		if (currentSuiteId === null) {
			removedIndex = project.testCases?.findIndex((tc) => tc.id === testCaseId) ?? -1;
			project.testCases = project.testCases?.filter((tc) => tc.id !== testCaseId) || [];
		} else {
			const suite = project.testSuites.find((s) => s.id === currentSuiteId);
			if (suite) {
				removedIndex = suite.testCases?.findIndex((tc) => tc.id === testCaseId) ?? -1;
				suite.testCases = suite.testCases?.filter((tc) => tc.id !== testCaseId) || [];
			}
		}

		// Adjust target index if moving within same suite and moving down
		let adjustedIndex = targetIndex;
		if (currentSuiteId === targetSuiteId && removedIndex !== -1 && removedIndex < targetIndex) {
			adjustedIndex = targetIndex - 1;
		}

		// Add to new location at specific position
		movedTestCase.suiteId = targetSuiteId;
		movedTestCase.order = adjustedIndex;

		if (targetSuiteId === null) {
			const cases = project.testCases || [];
			cases.splice(adjustedIndex, 0, movedTestCase);
			project.testCases = cases;
		} else {
			const targetSuite = project.testSuites.find((s) => s.id === targetSuiteId);
			if (targetSuite) {
				const cases = targetSuite.testCases || [];
				cases.splice(adjustedIndex, 0, movedTestCase);
				targetSuite.testCases = cases;
			}
		}

		// Trigger re-render with optimistic data
		project = { ...project };

		try {
			// Make the API call in the background
			const res = await fetch(`/api/cases/${testCaseId}/reorder`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					suiteId: targetSuiteId,
					order: adjustedIndex
				})
			});

			if (!res.ok) throw new Error('Failed to reorder');

			// Refresh to get the actual state from server (in background)
			invalidateAll();
		} catch (err) {
			console.error(err);
			toastError('Failed to move test case. Rolling back...');

			// Rollback on failure
			await invalidateAll();
		}
	}

	async function handleDrop(event: DragEvent, targetSuiteId: string | null, testCases: any[]) {
		event.preventDefault();

		if (!draggedTestCase) return;

		// Use insertion drop at the end
		handleInsertionDrop(event, targetSuiteId, testCases.length);
	}

	function getPriorityColor(priority: string) {
		const colors: Record<string, string> = {
			CRITICAL: 'text-error-500',
			HIGH: 'text-warning-500',
			MEDIUM: 'text-primary-500',
			LOW: 'text-surface-500'
		};
		return colors[priority] || 'text-surface-500';
	}
</script>

<div class="container mx-auto max-w-7xl px-4 py-8">
	<!-- Header -->
	<div class="mb-8">
		<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
			<div class="min-w-0">
				<div class="mb-2 flex flex-wrap items-center gap-3">
					<h1 class="text-4xl font-bold break-words">{project.name}</h1>
					<span class="badge preset-filled-surface-500">{project.key}</span>
				</div>
				{#if project.description}
					<p class="text-lg text-surface-600-400">{project.description}</p>
				{/if}
			</div>
			<div class="shrink-0">
				<a href="/projects/{project.id}/runs" class="btn preset-filled-primary-500">
					<Play class="mr-2 h-4 w-4" />
					View Test Runs
				</a>
			</div>
		</div>

		<!-- Stats -->
		<div class="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-surface-600-400">
			<div class="flex items-center gap-2">
				<FolderOpen class="h-4 w-4" />
				<span>{stats.totalSuites} suites</span>
			</div>
			<div class="flex items-center gap-2">
				<TestTube2 class="h-4 w-4" />
				<span>{stats.totalTestCases} test cases</span>
			</div>
		</div>

		<div class="relative mt-6">
			<Search class="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-surface-500" />
			<input
				type="search"
				placeholder="Search test cases..."
				class="input w-full pl-10"
				value={caseSearch}
				oninput={(e) => handleCaseSearchInput(e.currentTarget.value)}
				data-testid="cases-search-input"
			/>
		</div>
	</div>

	<div class="grid gap-6 lg:grid-cols-[350px_1fr]">
		<!-- Sidebar - Test Suites -->
		<div
			class="sticky top-4 h-fit max-h-[calc(100vh-2rem)] overflow-y-auto card p-4"
			data-testid="test-suites-container"
		>
			<div class="mb-4 flex items-center justify-between">
				<h2 class="font-bold">Test Suites</h2>
				<button
					onclick={() => startCreatingSuite(null)}
					class="btn preset-filled-primary-500 btn-sm"
					title="Create Suite"
				>
					<FolderPlus class="h-4 w-4" />
				</button>
			</div>

			{#if creatingSuite}
				<form
					onsubmit={handleCreateSuite}
					class="mb-4 rounded-container border border-primary-500 bg-surface-50-950 p-3"
				>
					<input
						type="text"
						class="input-sm input mb-2"
						placeholder="Suite name (press Enter to create)"
						bind:value={newSuiteName}
						disabled={loading}
						autofocus
					/>
					<div class="flex gap-2">
						<button
							type="submit"
							class="btn flex-1 preset-filled-success-500 btn-sm"
							disabled={loading || !newSuiteName.trim()}
						>
							Create
						</button>
						<button
							type="button"
							onclick={cancelCreatingSuite}
							class="btn preset-outlined-surface-500 btn-sm"
							disabled={loading}
						>
							Cancel
						</button>
					</div>
				</form>
			{/if}

			<div class="space-y-1">
				<!-- Test Suites - Recursive rendering -->
				{#each rootSuites as suite (suite.id)}
					<NestedTestSuite
						{suite}
						{expandedSuites}
						{toggleSuite}
						onDragStart={handleSuiteDragStart}
						onDragEnd={handleSuiteDragEnd}
						onDropOnSuite={handleDropSuiteOnSuite}
						{draggedSuite}
						allSuites={filteredSuites}
						level={0}
					/>
				{/each}

				<!-- Final insertion zone at the end -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					ondragover={(e) => handleSuiteDragOver(e, project.testSuites.length)}
					ondragleave={handleSuiteDragLeave}
					ondrop={(e) => handleSuiteDrop(e, project.testSuites.length)}
					class="h-1 transition-all {!!draggedSuite
						? 'opacity-100'
						: 'opacity-0'} {dragOverSuitePosition === project.testSuites.length
						? 'h-6 bg-primary-500/20'
						: ''}"
				>
					{#if dragOverSuitePosition === project.testSuites.length}
						<div class="mx-2 h-0.5 bg-primary-500"></div>
					{/if}
				</div>

				<!-- Root test cases (no suite) - at the bottom -->
				<button
					onclick={() => toggleSuite('root')}
					class="flex w-full min-w-0 items-center gap-2 rounded-base px-3 py-2 text-left transition-colors hover:bg-surface-100-900"
				>
					{#if expandedSuites.has('root')}
						<ChevronDown class="h-4 w-4 flex-shrink-0" />
					{:else}
						<ChevronRight class="h-4 w-4 flex-shrink-0" />
					{/if}
					<FolderOpen class="h-4 w-4 flex-shrink-0 text-surface-500" />
					<span class="min-w-0 flex-1 truncate">Uncategorized</span>
					<span
						class="flex-shrink-0 rounded-full bg-gray-200 px-1.5 py-0.5 text-[10px] font-medium dark:bg-gray-700"
					>
						{uncategorizedTotal}
					</span>
				</button>
			</div>
		</div>

		<!-- Main Content - Test Cases -->
		<div class="card p-6" data-testid="test-cases-main">
			<div class="mb-6 flex items-center justify-between">
				<h2 class="text-2xl font-bold">Test Cases</h2>
				<button
					onclick={() => startCreatingTestCase(null)}
					class="btn preset-filled-primary-500"
					data-testid="new-test-case-button"
				>
					<Plus class="mr-2 h-4 w-4" />
					New Test Case
				</button>
			</div>

			<!-- Display test cases based on expanded suites - Recursive rendering -->
			{#each rootSuites as suite (suite.id)}
				<NestedSuiteTestCases
					{suite}
					projectId={project.id}
					{expandedSuites}
					allSuites={filteredSuites}
					{creatingTestCase}
					{newTestCaseTitle}
					{newTestCaseDescription}
					{loading}
					{draggedTestCase}
					{dragOverSuite}
					{dragOverPosition}
					onCreateTestCase={handleCreateTestCase}
					onStartCreatingTestCase={startCreatingTestCase}
					onUpdateNewTestCaseTitle={(value) => (newTestCaseTitle = value)}
					onDragStart={handleDragStart}
					onDragEnd={handleDragEnd}
					onDrop={handleDrop}
					onDragOver={handleDragOver}
					onDragLeave={handleDragLeave}
					onInsertionDragOver={handleInsertionDragOver}
					onInsertionDragLeave={handleInsertionDragLeave}
					onInsertionDrop={handleInsertionDrop}
					onOpenModal={openTestCaseModal}
					onDelete={requestDeleteTestCase}
					searchQuery={caseSearchDebounced}
				/>
			{/each}

			<!-- Uncategorized - at the bottom -->
			{#if expandedSuites.has('root')}
				<div class="mb-8">
					<h3 class="mb-4 flex items-center gap-2 text-lg font-bold">
						<FolderOpen class="h-5 w-5 text-surface-500" />
						Uncategorized
						{#if uncategorizedTotal}
							<span class="text-sm font-normal text-surface-500"
								>({uncategorizedTotal})</span
							>
						{/if}
					</h3>

					{#if creatingTestCase === 'root'}
						<form
							onsubmit={(e) => {
								e.preventDefault();
								handleCreateTestCase(null);
							}}
							class="mb-3 rounded-container border border-primary-500 bg-surface-50-950 p-3"
						>
							<div class="flex gap-2">
								<input
									type="text"
									class="input-sm input flex-1"
									placeholder="Test case title (press Enter to create)"
									bind:value={newTestCaseTitle}
									disabled={loading}
									autofocus
								/>
								<button
									type="submit"
									class="btn preset-filled-success-500 btn-sm"
									disabled={loading || !newTestCaseTitle.trim()}
								>
									Add
								</button>
							</div>
						</form>
					{/if}

					<TestCaseDropZone
						ondrop={(e) => handleDrop(e, null, project.testCases || [])}
						ondragover={(e) => handleDragOver(e, null)}
						ondragleave={handleDragLeave}
						onCreate={() => startCreatingTestCase(null)}
						isOver={dragOverSuite === null && !!draggedTestCase}
						isEmpty={!project.testCases?.length &&
							creatingTestCase !== 'root' &&
							!uncategorizedLoading}
						isDragging={!!draggedTestCase}
					>
						<div>
							{#if uncategorizedLoading && uncategorizedPage <= 1 && !project.testCases?.length}
								<div
									class="flex items-center gap-2 py-4 text-sm text-surface-600-400"
								>
									<span class="inline-flex"
										><QALoader label="Loading test cases" width={16} /></span
									>
									Loading test cases…
								</div>
							{/if}
							{#each project.testCases || [] as testCase, index (testCase.id)}
								<TestCaseInsertionZone
									ondragover={(e) => handleInsertionDragOver(e, null, index)}
									ondragleave={handleInsertionDragLeave}
									ondrop={(e) => handleInsertionDrop(e, null, index)}
									isOver={dragOverPosition?.suiteId === null &&
										dragOverPosition?.index === index}
									isDragging={!!draggedTestCase &&
										draggedTestCase.id !== testCase.id}
								/>
								<DraggableTestCase
									{testCase}
									projectId={project.id}
									onDragStart={handleDragStart}
									onDragEnd={handleDragEnd}
									onOpenModal={openTestCaseModal}
									onDelete={requestDeleteTestCase}
									isDragging={draggedTestCase?.id === testCase.id}
								/>
							{/each}
							{#if uncategorizedHasMore}
								<div class="mt-2">
									<LoadMoreButton
										hasMore={uncategorizedHasMore}
										loading={uncategorizedLoading}
										onLoadMore={() =>
											loadUncategorizedPage(uncategorizedPage + 1)}
									/>
								</div>
							{:else}
								<TestCaseInsertionZone
									ondragover={(e) =>
										handleInsertionDragOver(
											e,
											null,
											project.testCases?.length || 0
										)}
									ondragleave={handleInsertionDragLeave}
									ondrop={(e) =>
										handleInsertionDrop(
											e,
											null,
											project.testCases?.length || 0
										)}
									isOver={dragOverPosition?.suiteId === null &&
										dragOverPosition?.index ===
											(project.testCases?.length || 0)}
									isDragging={!!draggedTestCase}
								/>
							{/if}

							{#if project.testCases?.length && creatingTestCase !== 'root'}
								<button
									onclick={() => startCreatingTestCase(null)}
									class="mt-1 flex w-full items-center justify-center gap-2 rounded-base p-2 text-sm text-surface-600-400 transition-colors hover:bg-surface-100-900 hover:text-primary-500"
								>
									<Plus class="h-4 w-4" />
									<span>Add test case</span>
								</button>
							{/if}
						</div>
					</TestCaseDropZone>
				</div>
			{/if}

			{#if !expandedSuites.size}
				<div class="py-12 text-center text-surface-600-400">
					<FolderOpen class="mx-auto mb-4 h-16 w-16 opacity-50" />
					<p>Select a suite from the sidebar to view test cases</p>
				</div>
			{/if}
		</div>
	</div>
</div>

<!-- Test Case Quick View Modal -->
<Dialog
	open={showTestCaseModal}
	onOpenChange={(details) => {
		showTestCaseModal = details.open;
		if (!details.open) modalLoadId++;
	}}
>
	<Portal>
		<Dialog.Backdrop class="fixed inset-0 z-40 bg-black/50" />
		<Dialog.Positioner class="fixed inset-0 z-50 flex items-center justify-center p-4">
			<Dialog.Content
				class="max-h-[90vh] w-full max-w-2xl overflow-y-auto card bg-surface-50-950 p-6 shadow-xl"
			>
				{#if selectedTestCase}
					<div class="mb-6">
						<div class="mb-4 flex items-start justify-between gap-3">
							<div class="min-w-0 flex-1">
								<Dialog.Title class="mb-2 flex items-start gap-3">
									<TestTube2 class="mt-1 h-6 w-6 shrink-0 text-primary-500" />
									<h2 class="text-2xl font-bold break-words">
										{selectedTestCase.title}
									</h2>
								</Dialog.Title>
								<div class="flex flex-wrap items-center gap-3">
									<span
										class="badge {getPriorityColor(selectedTestCase.priority)}"
									>
										{selectedTestCase.priority}
									</span>
									<span class="badge preset-filled-surface-500"
										>{selectedTestCase.type}</span
									>
									<span class="badge preset-outlined-surface-500">
										{selectedTestCase.automationStatus}
									</span>
								</div>
							</div>
							<Dialog.CloseTrigger class="preset-ghost-surface-500 btn btn-sm">
								✕
							</Dialog.CloseTrigger>
						</div>

						<Dialog.Description class="space-y-6">
							{#if modalLoading}
								<div class="flex items-center gap-2 text-sm text-surface-600-400">
									<span class="inline-flex"
										><QALoader label="Loading details" width={16} /></span
									>
									Loading details…
								</div>
							{:else if modalError}
								<div
									class="rounded-container border border-error-500/30 bg-error-500/10 p-4"
									data-testid="quick-view-error"
								>
									<p class="mb-3 text-sm text-error-600-400">{modalError}</p>
									<button
										type="button"
										class="btn preset-outlined-error-500 btn-sm"
										onclick={() => openTestCaseModal(selectedTestCase)}
									>
										Retry
									</button>
								</div>
							{/if}
							{#if selectedTestCase.description}
								<div>
									<h3 class="mb-2 font-bold">Description</h3>
									<p class="text-surface-600-400">
										{selectedTestCase.description}
									</p>
								</div>
							{/if}

							{#if selectedTestCase.preconditions}
								<div>
									<h3 class="mb-2 font-bold">Preconditions</h3>
									<p class="text-surface-600-400">
										{selectedTestCase.preconditions}
									</p>
								</div>
							{/if}

							{#if selectedTestCase.expectedResult}
								<div>
									<h3 class="mb-2 font-bold">Expected Result</h3>
									<p class="text-surface-600-400">
										{selectedTestCase.expectedResult}
									</p>
								</div>
							{/if}
						</Dialog.Description>

						<div class="flex gap-3 border-t border-surface-200-800 pt-4">
							<a
								href="/projects/{project.id}/cases/{selectedTestCase.id}"
								class="btn flex-1 preset-filled-primary-500"
							>
								<ExternalLink class="mr-2 h-4 w-4" />
								Open Full View
							</a>
							<button
								class="btn preset-outlined-error-500"
								onclick={() => requestDeleteTestCase(selectedTestCase)}
							>
								<Trash2 class="mr-2 h-4 w-4" />
								Delete
							</button>
						</div>
					</div>
				{/if}
			</Dialog.Content>
		</Dialog.Positioner>
	</Portal>
</Dialog>

{#if showDeleteConfirm && testCaseToDelete}
	<div
		class="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
		role="dialog"
		aria-modal="true"
		aria-labelledby="delete-test-case-list-modal-title"
		onkeydown={(e) => {
			if (e.key === 'Escape' && !deleting) {
				showDeleteConfirm = !true;
				testCaseToDelete = null;
			}
		}}
	>
		<div class="w-full max-w-md rounded-container bg-surface-50-950 p-6 shadow-xl">
			<h2
				id="delete-test-case-list-modal-title"
				class="mb-4 text-2xl font-bold text-error-500"
			>
				Delete Test Case
			</h2>
			<p class="mb-6 text-surface-600-400">
				Are you sure you want to delete <strong>{testCaseToDelete.title}</strong>? This will
				permanently delete all execution history, attachments, and associated data. This
				action cannot be undone.
			</p>

			<div class="flex justify-end gap-3">
				<button
					type="button"
					class="btn preset-outlined-surface-500"
					onclick={() => {
						showDeleteConfirm = !true;
						testCaseToDelete = null;
					}}
					disabled={deleting}
					autofocus
				>
					Cancel
				</button>
				<button
					type="button"
					class="btn preset-filled-error-500"
					onclick={confirmDeleteTestCase}
					disabled={deleting}
				>
					{#if deleting}
						<span class="mr-2 inline-flex"
							><QALoader label="Deleting" width={16} /></span
						>
						Deleting...
					{:else}
						<Trash2 class="mr-2 h-4 w-4" />
						Delete Test Case
					{/if}
				</button>
			</div>
		</div>
	</div>
{/if}
