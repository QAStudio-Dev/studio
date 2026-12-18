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
		ChevronDown,
		ArrowLeft,
		Calendar,
		User,
		Folder,
		Target,
		Image as ImageIcon,
		FileText,
		Download,
		Sparkles,
		TrendingUp,
		Bug,
		Edit2,
		Trash2,
		MoreVertical
	} from '@lucide/svelte';
	import { onMount, untrack } from 'svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/stores';
	import ErrorDisplay from '$lib/components/ErrorDisplay.svelte';
	import PageSkeleton from '$lib/components/PageSkeleton.svelte';
	import { isTimeoutError } from '$lib/utils/error-formatter';
	import QALoader from '$lib/loaders/original/QALoader.svelte';

	let { data } = $props();
	let { testRun, stats } = $derived(data);

	// Get projectId from URL (reactively)
	let projectId = $derived($page.params.projectId);

	let runActionsOpen = $state(!true);
	let runActionsEl: HTMLDetailsElement | null = $state(null);

	$effect(() => {
		if (!runActionsOpen) return;
		function onPointerDown(event: PointerEvent) {
			const target = event.target as Node | null;
			if (target && runActionsEl && !runActionsEl.contains(target)) {
				runActionsOpen = !true;
			}
		}
		function onKeyDown(event: KeyboardEvent) {
			if (event.key === 'Escape') {
				runActionsOpen = !true;
			}
		}
		document.addEventListener('pointerdown', onPointerDown);
		document.addEventListener('keydown', onKeyDown);
		return () => {
			document.removeEventListener('pointerdown', onPointerDown);
			document.removeEventListener('keydown', onKeyDown);
		};
	});

	// State — hydrate from SSR first page when present
	let testResults = $state<any[]>(data.initialResults?.testResults || []);
	let loading = $state(!data.initialResults);
	let currentPage = $state(1);
	let limit = $state(50);
	let total = $state(data.initialResults?.pagination?.total || 0);
	let totalPages = $state(data.initialResults?.pagination?.totalPages || 0);
	let search = $state('');
	let searchDebounce: any = null;
	let seededRunId = $state(data.initialResults ? testRun.id : '');
	let listGeneration = $state(0);
	let skipInitialResultFilterEffect = true;

	// Filters
	let selectedStatus = $state('');
	let selectedPriority = $state('');
	let selectedType = $state('');

	// Expandable test result details
	let expandedResults = $state<Set<string>>(new Set());

	// AI features
	let aiDiagnoses = $state<
		Map<string, { diagnosis: string; generatedAt?: Date; cached?: boolean }>
	>(new Map());
	let loadingDiagnosis = $state<Set<string>>(new Set());
	let runSummary = $state<{
		summary: string;
		patternAnalysis: string | null;
		generatedAt?: Date;
		cached?: boolean;
	} | null>(null);
	let loadingSummary = $state(!true);

	// Trace analysis
	let traceAnalyses = $state<Map<string, any>>(new Map());
	let loadingTraceAnalysis = $state<Set<string>>(new Set());
	let traceAnalysisError = $state<Map<string, string>>(new Map());

	type AttachmentViewerComponent =
		typeof import('$lib/components/AttachmentViewer.svelte').default;
	type TestStepsViewerComponent = typeof import('$lib/components/TestStepsViewer.svelte').default;
	type TestAnalysisDisplayComponent =
		typeof import('$lib/components/TestAnalysisDisplay.svelte').default;
	type JiraIssueModalComponent = typeof import('$lib/components/JiraIssueModal.svelte').default;

	let AttachmentViewerCmp = $state<AttachmentViewerComponent | null>(null);
	let TestStepsViewerCmp = $state<TestStepsViewerComponent | null>(null);
	let TestAnalysisDisplayCmp = $state<TestAnalysisDisplayComponent | null>(null);
	let JiraIssueModalCmp = $state<JiraIssueModalComponent | null>(null);

	async function loadHeavyResultComponents() {
		if (AttachmentViewerCmp && TestStepsViewerCmp && TestAnalysisDisplayCmp) {
			return;
		}
		const [attachment, steps, analysis] = await Promise.all([
			import('$lib/components/AttachmentViewer.svelte'),
			import('$lib/components/TestStepsViewer.svelte'),
			import('$lib/components/TestAnalysisDisplay.svelte')
		] as const);
		AttachmentViewerCmp = attachment.default;
		TestStepsViewerCmp = steps.default;
		TestAnalysisDisplayCmp = analysis.default;
	}

	function heavyResultComponentsReady() {
		return !!(AttachmentViewerCmp && TestStepsViewerCmp && TestAnalysisDisplayCmp);
	}

	// Jira integration
	let showJiraModal = $state(!true);
	let jiraModalTestCaseId = $state<string | undefined>(undefined);
	let jiraModalTestResultId = $state<string | undefined>(undefined);
	let jiraModalSummary = $state('');
	let jiraModalDescription = $state('');

	// Edit/Delete state
	let showEditModal = $state(!true);
	let showDeleteConfirm = $state(!true);
	let editForm = $state({
		name: '',
		description: '',
		status: '',
		milestoneId: '',
		environmentId: ''
	});
	let isSubmitting = $state(!true);

	async function openJiraModal(result: any) {
		if (!JiraIssueModalCmp) {
			const mod = await import('$lib/components/JiraIssueModal.svelte');
			JiraIssueModalCmp = mod.default;
		}
		const ok = await loadResultDetail(result.id);
		if (!ok) {
			toastError('Failed to load test result details');
			return;
		}
		const hydrated = testResults.find((r) => r.id === result.id);
		if (!hydrated) {
			toastError('Failed to load test result details');
			return;
		}
		jiraModalTestCaseId = hydrated.testCase.id;
		jiraModalTestResultId = hydrated.id;
		jiraModalSummary = `Test Failure: ${hydrated.testCase.title}`;
		jiraModalDescription = `**Test Case**: ${hydrated.testCase.title}
**Test Run**: ${testRun.name}
**Environment**: ${testRun.environment?.name || 'N/A'}
**Status**: ${hydrated.status}
**Priority**: ${hydrated.testCase.priority}

${hydrated.errorMessage ? `**Error Message**:\n${hydrated.errorMessage}\n\n` : ''}${hydrated.testCase.description ? `**Test Description**:\n${hydrated.testCase.description}\n\n` : ''}**Steps to Reproduce**:
${hydrated.testCase.steps || 'See test case for details'}

**Expected Result**:
${hydrated.testCase.expectedResult || 'See test case for details'}`;
		showJiraModal = true;
	}

	// Fetch test results
	async function fetchTestResults() {
		const generation = ++listGeneration;
		loading = true;
		try {
			const params = new URLSearchParams({
				page: currentPage.toString(),
				limit: limit.toString()
			});

			if (search) params.set('search', search);
			if (selectedStatus) params.set('status', selectedStatus);
			if (selectedPriority) params.set('priority', selectedPriority);
			if (selectedType) params.set('type', selectedType);

			const res = await fetch(`/api/runs/${testRun.id}/results?${params}`);
			if (!res.ok) throw new Error('Failed to fetch test results');
			if (generation !== listGeneration) return;

			const resultData = await res.json();
			testResults = resultData.testResults;
			total = resultData.pagination.total;
			totalPages = resultData.pagination.totalPages;

			// Re-hydrate detail for rows that remain expanded after a list refresh
			const stillExpanded = [...expandedResults].filter((id) =>
				testResults.some((r) => r.id === id)
			);
			expandedResults = new Set(stillExpanded);
			await Promise.all(stillExpanded.map((id) => loadResultDetail(id, true)));
		} catch (err) {
			console.error(err);
			toastError('Failed to load test results');
		} finally {
			if (generation === listGeneration) {
				loading = !true;
			}
		}
	}

	// Same-route navigation reuses this component — reseed when the run changes
	$effect(() => {
		const runId = testRun.id;
		const next = data.initialResults;
		if (runId === seededRunId) return;

		testResults = next?.testResults || [];
		total = next?.pagination?.total || 0;
		totalPages = next?.pagination?.totalPages || 0;
		loading = !next;
		currentPage = 1;
		search = '';
		selectedStatus = '';
		selectedPriority = '';
		selectedType = '';
		expandedResults = new Set();
		listGeneration += 1;
		seededRunId = runId;
		skipInitialResultFilterEffect = true;

		if (!next) {
			untrack(() => {
				fetchTestResults();
			});
		}
	});

	// Load data on mount only when SSR did not already provide page 1
	onMount(() => {
		if (seededRunId) return;
		fetchTestResults();
	});

	// Refetch when a select changes, including back to All.
	// untrack so this does not subscribe to currentPage and undo goToPage.
	// Read seededRunId so a reseed that leaves filters at defaults still consumes the skip flag.
	$effect(() => {
		void selectedStatus;
		void selectedPriority;
		void selectedType;
		void seededRunId;
		if (skipInitialResultFilterEffect) {
			skipInitialResultFilterEffect = !true;
			return;
		}
		untrack(() => {
			currentPage = 1;
			fetchTestResults();
		});
	});

	// Page changes fetch via goToPage (supports returning to page 1)

	// Handle search with debounce
	function handleSearch() {
		clearTimeout(searchDebounce);
		searchDebounce = setTimeout(() => {
			currentPage = 1;
			fetchTestResults();
		}, 300);
	}

	// Pagination
	function goToPage(newPage: number) {
		if (newPage >= 1 && newPage <= totalPages && newPage !== currentPage) {
			currentPage = newPage;
			fetchTestResults();
		}
	}

	let loadingResultDetail = $state<Set<string>>(new Set());

	async function loadResultDetail(
		resultId: string,
		force = !true,
		isRetry = !true
	): Promise<boolean> {
		const runId = testRun.id;
		const generation = listGeneration;
		const existing = testResults.find((r) => r.id === resultId);
		if (!existing) return !true;
		const alreadyHydrated =
			Array.isArray(existing.attachments) || Array.isArray(existing.steps);
		if (alreadyHydrated && heavyResultComponentsReady() && !force) return true;

		loadingResultDetail.add(resultId);
		loadingResultDetail = new Set(loadingResultDetail);
		let ok = !true;
		let shouldRetry = !true;
		try {
			await loadHeavyResultComponents();
			const params = new URLSearchParams({
				page: '1',
				limit: '1',
				include: 'attachments,steps',
				resultId
			});
			const res = await fetch(`/api/runs/${runId}/results?${params}`);
			if (res.ok && runId === testRun.id) {
				if (generation !== listGeneration) {
					// List refreshed while in flight — retry once if the row is still present
					shouldRetry = !isRetry && testResults.some((r) => r.id === resultId);
				} else {
					const detailPayload = await res.json();
					if (runId === testRun.id && generation !== listGeneration) {
						shouldRetry = !isRetry && testResults.some((r) => r.id === resultId);
					} else if (runId === testRun.id && generation === listGeneration) {
						const detailed = (detailPayload.testResults || []).find(
							(r: any) => r.id === resultId
						);
						if (detailed) {
							// Merge only heavy/detail fields so a newer list status/priority is preserved
							testResults = testResults.map((r) =>
								r.id === resultId
									? {
											...r,
											stackTrace: detailed.stackTrace ?? null,
											errorMessage: detailed.errorMessage ?? null,
											errorSnippet: detailed.errorSnippet ?? null,
											errorLocation: detailed.errorLocation ?? null,
											attachments: detailed.attachments || [],
											steps: detailed.steps || [],
											_count: detailed._count || r._count,
											testCase: {
												...r.testCase,
												description:
													detailed.testCase?.description ??
													r.testCase?.description ??
													null,
												suitePath:
													detailed.testCase?.suitePath ||
													r.testCase?.suitePath
											}
										}
									: r
							);
							ok = true;
						}
					}
				}
			}
		} catch (err) {
			console.error('Failed to load result detail:', err);
			ok = !true;
		} finally {
			loadingResultDetail.delete(resultId);
			loadingResultDetail = new Set(loadingResultDetail);
		}
		if (shouldRetry) {
			return loadResultDetail(resultId, true, true);
		}
		return ok;
	}

	// Toggle expanded result; lazy-load attachments/steps on first expand
	function toggleResult(resultId: string) {
		if (expandedResults.has(resultId)) {
			expandedResults.delete(resultId);
		} else {
			expandedResults.add(resultId);
			void loadResultDetail(resultId);
		}
		expandedResults = new Set(expandedResults);
	}

	// Status badge styling
	function getStatusColor(status: string) {
		const colors: Record<string, string> = {
			PASSED: 'preset-filled-success-500',
			FAILED: 'preset-filled-error-500',
			BLOCKED: 'preset-filled-warning-500',
			SKIPPED: 'preset-filled-surface-500',
			RETEST: 'preset-filled-warning-500',
			UNTESTED: 'preset-outlined-surface-500'
		};
		return colors[status] || 'preset-filled-surface-500';
	}

	function getStatusIcon(status: string) {
		const icons: Record<string, any> = {
			PASSED: CheckCircle2,
			FAILED: XCircle,
			BLOCKED: AlertCircle,
			SKIPPED: Circle,
			RETEST: AlertCircle,
			UNTESTED: Circle
		};
		return icons[status] || Circle;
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

	// Format date
	function formatDate(date: string | null) {
		if (!date) return 'N/A';
		return new Date(date).toLocaleString();
	}

	// Format duration
	function formatDuration(durationMs: number | null) {
		if (!durationMs) return 'N/A';

		const seconds = Math.floor(durationMs / 1000);
		const minutes = Math.floor(seconds / 60);

		if (minutes > 0) {
			return `${minutes}m ${seconds % 60}s`;
		} else {
			return `${seconds}s`;
		}
	}

	// Calculate pass rate (excluding skipped tests - industry standard)
	function getPassRate() {
		const executedTests = stats.passed + stats.failed + stats.blocked;
		if (executedTests === 0) return 0;
		return Math.round((stats.passed / executedTests) * 100);
	}

	// Get run status color
	function getRunStatusColor(status: string) {
		const colors: Record<string, string> = {
			PLANNED: 'preset-filled-surface-500',
			IN_PROGRESS: 'preset-filled-primary-500',
			COMPLETED: 'preset-filled-success-500',
			ABORTED: 'preset-filled-error-500'
		};
		return colors[status] || 'preset-filled-surface-500';
	}

	// Group test results by suite
	function groupResultsBySuite(results: any[]) {
		const groups = new Map<
			string,
			{ suite: { id: string; name: string; path: any[] } | null; results: any[] }
		>();

		for (const result of results) {
			let groupKey = 'uncategorized';
			let suiteInfo: { id: string; name: string; path: any[] } | null = null;

			if (result.testCase.suitePath && result.testCase.suitePath.length > 0) {
				// Use the immediate parent suite (last in path)
				const parentSuite = result.testCase.suitePath[result.testCase.suitePath.length - 1];
				groupKey = parentSuite.id;
				suiteInfo = {
					id: parentSuite.id,
					name: parentSuite.name,
					path: result.testCase.suitePath
				};
			}

			if (!groups.has(groupKey)) {
				groups.set(groupKey, { suite: suiteInfo, results: [] });
			}
			groups.get(groupKey)!.results.push(result);
		}

		return Array.from(groups.values());
	}

	// Derived grouped results
	let groupedResults = $derived(groupResultsBySuite(testResults));

	// Track expanded suites (collapsed by default for faster first paint)
	let expandedSuites = $state<Set<string>>(new Set());

	function toggleSuite(suiteId: string) {
		if (expandedSuites.has(suiteId)) {
			expandedSuites.delete(suiteId);
		} else {
			expandedSuites.add(suiteId);
		}
		expandedSuites = new Set(expandedSuites);
	}

	// AI Diagnosis for individual test
	async function getDiagnosis(resultId: string, regenerate = !true) {
		if (aiDiagnoses.has(resultId) && !regenerate) return; // Already loaded

		loadingDiagnosis.add(resultId);
		loadingDiagnosis = new Set(loadingDiagnosis);

		try {
			const res = await fetch('/api/ai/diagnose-test', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ testResultId: resultId, regenerate })
			});

			if (!res.ok) {
				const errorData = await res.json();
				throw new Error(errorData.message || 'Failed to get AI diagnosis');
			}

			const { diagnosis, generatedAt, cached } = await res.json();
			aiDiagnoses.set(resultId, { diagnosis, generatedAt, cached });
			aiDiagnoses = new Map(aiDiagnoses);
		} catch (err: any) {
			console.error(err);
			toastError(String(err.message || 'Failed to get AI diagnosis'));
		} finally {
			loadingDiagnosis.delete(resultId);
			loadingDiagnosis = new Set(loadingDiagnosis);
		}
	}

	// AI Trace Analysis for test failures with trace files
	async function analyzeTrace(resultId: string) {
		if (traceAnalyses.has(resultId)) return; // Already loaded

		loadingTraceAnalysis.add(resultId);
		loadingTraceAnalysis = new Set(loadingTraceAnalysis);
		traceAnalysisError.delete(resultId);
		traceAnalysisError = new Map(traceAnalysisError);

		try {
			const res = await fetch(`/api/test-results/${resultId}/analyze-trace`, {
				method: 'POST'
			});

			if (!res.ok) {
				const errorData = await res.json();
				throw new Error(errorData.error || 'Failed to analyze trace');
			}

			const { analysis, cached, quotaRemaining } = await res.json();
			traceAnalyses.set(resultId, { ...analysis, cached, quotaRemaining });
			traceAnalyses = new Map(traceAnalyses);

			// Show quota info if limited
			if (quotaRemaining !== undefined && quotaRemaining >= 0 && quotaRemaining <= 3) {
				toastInfo(
					`You have ${quotaRemaining} AI analyses remaining this month.`,
					'Analysis complete'
				);
			}
		} catch (err: any) {
			console.error(err);
			const errorMsg = err.message || 'Failed to analyze trace';
			traceAnalysisError.set(resultId, errorMsg);
			traceAnalysisError = new Map(traceAnalysisError);
			toastError(String(errorMsg));
		} finally {
			loadingTraceAnalysis.delete(resultId);
			loadingTraceAnalysis = new Set(loadingTraceAnalysis);
		}
	}

	// AI Summary for entire test run
	async function getRunSummary(regenerate = !true) {
		if (runSummary && !regenerate) return; // Already loaded

		loadingSummary = true;

		try {
			const res = await fetch('/api/ai/summarize-run', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ testRunId: testRun.id, regenerate })
			});

			if (!res.ok) {
				const errorData = await res.json();
				throw new Error(errorData.message || 'Failed to get AI summary');
			}

			const { summary, patternAnalysis, generatedAt, cached } = await res.json();
			runSummary = { summary, patternAnalysis, generatedAt, cached };
		} catch (err: any) {
			console.error(err);
			toastError(String(err.message || 'Failed to get AI summary'));
		} finally {
			loadingSummary = !true;
		}
	}

	// Open edit modal
	function openEditModal() {
		editForm = {
			name: testRun.name,
			description: testRun.description || '',
			status: testRun.status,
			milestoneId: testRun.milestoneId || '',
			environmentId: testRun.environmentId || ''
		};
		showEditModal = true;
	}

	// Save test run changes
	async function saveTestRun() {
		isSubmitting = true;
		try {
			const res = await fetch(`/api/projects/${projectId}/runs/${testRun.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name: editForm.name,
					description: editForm.description || null,
					status: editForm.status,
					milestoneId: editForm.milestoneId || null,
					environmentId: editForm.environmentId || null
				})
			});

			if (!res.ok) {
				const error = await res.json();
				throw new Error(error.message || 'Failed to update test run');
			}

			// Invalidate all data to refresh the page with SvelteKit
			await invalidateAll();
			showEditModal = !true;
		} catch (err: any) {
			console.error(err);
			toastError(String(err.message || 'Failed to update test run'));
		} finally {
			isSubmitting = !true;
		}
	}

	// Delete test run
	async function deleteTestRun() {
		isSubmitting = true;
		try {
			const res = await fetch(`/api/projects/${projectId}/runs/${testRun.id}`, {
				method: 'DELETE'
			});

			if (!res.ok) {
				const error = await res.json();
				throw new Error(error.message || 'Failed to delete test run');
			}

			// Navigate back to test runs list
			goto(`/projects/${projectId}/runs`);
		} catch (err: any) {
			console.error(err);
			toastError(String(err.message || 'Failed to delete test run'));
		} finally {
			isSubmitting = !true;
			showDeleteConfirm = !true;
		}
	}
</script>

<div class="container mx-auto max-w-7xl px-4 py-8">
	<!-- Back Button -->
	<button
		class="mb-4 flex items-center gap-2 text-surface-600-400 transition-colors hover:text-primary-500"
		onclick={() => goto(`/projects/${projectId}/runs`)}
	>
		<ArrowLeft class="h-4 w-4" />
		<span>Back to Test Runs</span>
	</button>

	<!-- Header -->
	<div class="mb-6 card p-6">
		<div class="mb-4 flex items-start justify-between">
			<div class="flex-1">
				<div class="mb-3 flex items-center gap-3">
					<h1 class="text-3xl font-bold">{testRun.name}</h1>
					<span class="badge {getRunStatusColor(testRun.status)}">
						{testRun.status}
					</span>
					{#if testRun.environment}
						<span class="badge preset-outlined-surface-500">
							{testRun.environment.name}
						</span>
					{/if}
				</div>
				{#if testRun.description}
					<p class="mb-4 text-surface-600-400">{testRun.description}</p>
				{/if}
			</div>

			<div class="ml-4 flex flex-col items-end gap-3">
				<!-- Actions -->
				<div class="flex items-center gap-2">
					<button
						class="btn preset-outlined-surface-500 btn-sm"
						onclick={openEditModal}
						title="Edit test run"
					>
						<Edit2 class="h-4 w-4" />
						Edit
					</button>
					<details class="relative" bind:this={runActionsEl} bind:open={runActionsOpen}>
						<summary
							class="btn min-h-11 min-w-11 cursor-pointer list-none items-center justify-center preset-outlined-surface-500 btn-sm [&::-webkit-details-marker]:hidden"
							title="More actions"
							aria-label="More actions"
						>
							<MoreVertical class="h-4 w-4" />
						</summary>
						<div
							class="absolute right-0 z-20 mt-1 w-44 rounded-container border border-surface-200-800 bg-surface-100-900 p-1 shadow-xl"
						>
							<button
								class="flex min-h-11 w-full items-center gap-2 rounded-base px-3 py-2 text-left text-sm text-error-600-400 transition-colors hover:bg-surface-200-800"
								onclick={() => {
									runActionsOpen = !true;
									showDeleteConfirm = true;
								}}
							>
								<Trash2 class="h-4 w-4" />
								Delete run
							</button>
						</div>
					</details>
				</div>

				<!-- Pass Rate -->
				{#if stats.total > 0}
					<div class="text-center">
						<div class="mb-1 text-4xl font-bold text-primary-500">
							{getPassRate()}%
						</div>
						<div class="text-surface-600-400">Pass Rate</div>
					</div>
				{/if}
			</div>
		</div>

		<!-- Metadata -->
		<div
			class="mb-4 grid grid-cols-1 gap-4 border-t border-surface-200-800 pt-4 md:grid-cols-2 lg:grid-cols-4"
		>
			<div class="flex items-start gap-3">
				<Folder class="mt-1 h-5 w-5 text-surface-500" />
				<div>
					<div class="text-xs text-surface-600-400">Project</div>
					<div class="font-semibold">{testRun.project.name}</div>
					<div class="text-xs text-surface-500">{testRun.project.key}</div>
				</div>
			</div>

			{#if testRun.milestone}
				<div class="flex items-start gap-3">
					<Target class="mt-1 h-5 w-5 text-surface-500" />
					<div>
						<div class="text-xs text-surface-600-400">Milestone</div>
						<div class="font-semibold">{testRun.milestone.name}</div>
						{#if testRun.milestone.dueDate}
							<div class="text-xs text-surface-500">
								Due: {new Date(testRun.milestone.dueDate).toLocaleDateString()}
							</div>
						{/if}
					</div>
				</div>
			{/if}

			<div class="flex items-start gap-3">
				<User class="mt-1 h-5 w-5 text-surface-500" />
				<div>
					<div class="text-xs text-surface-600-400">Created By</div>
					<div class="font-semibold">
						{testRun.creator.firstName
							? `${testRun.creator.firstName} ${testRun.creator.lastName || ''}`
							: testRun.creator.email}
					</div>
				</div>
			</div>

			<div class="flex items-start gap-3">
				<Clock class="mt-1 h-5 w-5 text-surface-500" />
				<div>
					<div class="text-xs text-surface-600-400">Started</div>
					<div class="font-semibold">
						{formatDate(testRun.startedAt?.toISOString() || null)}
					</div>
					{#if testRun.completedAt}
						<div class="text-xs text-surface-500">
							Completed: {formatDate(testRun.completedAt?.toISOString())}
						</div>
					{/if}
				</div>
			</div>
		</div>

		<!-- Stats -->
		<div class="flex flex-wrap items-center gap-6 border-t border-surface-200-800 pt-4">
			<div class="flex items-center gap-2">
				<CheckCircle2 class="h-5 w-5 text-success-500" />
				<span class="font-semibold">{stats.passed}</span>
				<span class="text-sm text-surface-600-400">Passed</span>
			</div>
			<div class="flex items-center gap-2">
				<XCircle class="h-5 w-5 text-error-500" />
				<span class="font-semibold">{stats.failed}</span>
				<span class="text-sm text-surface-600-400">Failed</span>
			</div>
			<div class="flex items-center gap-2">
				<AlertCircle class="h-5 w-5 text-warning-500" />
				<span class="font-semibold">{stats.blocked}</span>
				<span class="text-sm text-surface-600-400">Blocked</span>
			</div>
			<div class="flex items-center gap-2">
				<Circle class="h-5 w-5 text-surface-500" />
				<span class="font-semibold">{stats.skipped}</span>
				<span class="text-sm text-surface-600-400">Skipped</span>
			</div>
			<div class="ml-auto flex items-center gap-2">
				<span class="text-sm text-surface-600-400">Total:</span>
				<span class="text-xl font-bold">{stats.total}</span>
			</div>
		</div>

		<!-- AI Summary Section -->
		{#if stats.total > 0}
			<div class="border-t border-surface-200-800 pt-4">
				{#if !runSummary && !loadingSummary}
					<button
						onclick={() => getRunSummary()}
						class="btn preset-tonal-primary btn-sm"
						disabled={loadingSummary}
					>
						<Sparkles class="h-4 w-4" />
						<span>Get AI Summary</span>
					</button>
				{:else if loadingSummary}
					<div class="flex items-center gap-2 text-sm text-primary-500">
						<span class="inline-flex"
							><QALoader label="Generating AI insights" width={16} /></span
						>
						<span>Generating AI insights...</span>
					</div>
				{:else if runSummary}
					<div class="space-y-4">
						<div class="flex items-center justify-between gap-2">
							<div class="flex items-center gap-2">
								<Sparkles class="h-5 w-5 text-primary-500" />
								<h3 class="font-semibold">AI Summary</h3>
								{#if runSummary.cached}
									<span class="text-xs text-surface-500">(cached)</span>
								{/if}
							</div>
							<button
								onclick={() => getRunSummary(true)}
								class="btn preset-tonal-primary btn-sm"
								title="Regenerate summary"
								disabled={loadingSummary}
							>
								<Sparkles class="h-4 w-4" />
								Regenerate
							</button>
						</div>
						<div
							class="rounded-container border border-primary-500/20 bg-primary-500/10 p-4"
						>
							<div
								class="text-surface-900-50 text-sm leading-relaxed whitespace-pre-wrap"
							>
								{runSummary.summary}
							</div>
						</div>

						{#if runSummary.patternAnalysis}
							<div class="space-y-2">
								<div class="flex items-center gap-2">
									<TrendingUp class="h-5 w-5 text-warning-500" />
									<h3 class="font-semibold">Failure Pattern Analysis</h3>
								</div>
								<div
									class="rounded-container border border-warning-500/20 bg-warning-500/10 p-4"
								>
									<div
										class="text-surface-900-50 text-sm leading-relaxed whitespace-pre-wrap"
									>
										{runSummary.patternAnalysis}
									</div>
								</div>
							</div>
						{/if}
					</div>
				{/if}
			</div>
		{/if}
	</div>

	<!-- Search and Filters -->
	<div class="mb-6 card p-6">
		<div class="mb-4 flex flex-col gap-4 lg:flex-row lg:items-center">
			<!-- Search -->
			<div class="relative flex-1">
				<Search class="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-surface-500" />
				<input
					type="text"
					placeholder="Search test cases..."
					class="input w-full pl-10"
					bind:value={search}
					oninput={handleSearch}
				/>
			</div>

			<!-- Status Filter -->
			<select class="select w-full lg:w-48" bind:value={selectedStatus}>
				<option value="">All Statuses</option>
				<option value="PASSED">Passed</option>
				<option value="FAILED">Failed</option>
				<option value="BLOCKED">Blocked</option>
				<option value="SKIPPED">Skipped</option>
				<option value="RETEST">Retest</option>
				<option value="UNTESTED">Untested</option>
			</select>

			<!-- Priority Filter -->
			<select class="select w-full lg:w-48" bind:value={selectedPriority}>
				<option value="">All Priorities</option>
				<option value="CRITICAL">Critical</option>
				<option value="HIGH">High</option>
				<option value="MEDIUM">Medium</option>
				<option value="LOW">Low</option>
			</select>

			<!-- Type Filter -->
			<select class="select w-full lg:w-48" bind:value={selectedType}>
				<option value="">All Types</option>
				<option value="FUNCTIONAL">Functional</option>
				<option value="REGRESSION">Regression</option>
				<option value="SMOKE">Smoke</option>
				<option value="INTEGRATION">Integration</option>
				<option value="PERFORMANCE">Performance</option>
				<option value="SECURITY">Security</option>
				<option value="UI">UI</option>
				<option value="API">API</option>
				<option value="UNIT">Unit</option>
				<option value="E2E">E2E</option>
			</select>
		</div>

		<!-- Results Summary -->
		<div class="flex items-center gap-4 text-sm text-surface-600-400">
			<span>
				{#if loading}
					Loading results…
				{:else}
					Showing {testResults.length} of {total} results
				{/if}
			</span>
			{#if search || selectedStatus || selectedPriority || selectedType}
				<button
					class="text-primary-500 hover:underline"
					onclick={() => {
						search = '';
						selectedStatus = '';
						selectedPriority = '';
						selectedType = '';
						currentPage = 1;
						fetchTestResults();
					}}
				>
					Clear filters
				</button>
			{/if}
		</div>
	</div>

	<!-- Test Results List -->
	{#if loading}
		<PageSkeleton rows={5} testId="run-detail-loading" />
	{:else if testResults.length === 0}
		<div class="card p-12 text-center">
			<Play class="mx-auto mb-4 h-16 w-16 text-surface-400" />
			<h2 class="mb-2 text-xl font-bold">No test results found</h2>
			<p class="text-surface-600-400">
				{#if search || selectedStatus || selectedPriority || selectedType}
					Try adjusting your filters
				{:else}
					This test run has no results yet
				{/if}
			</p>
		</div>
	{:else}
		<div class="space-y-4">
			{#each groupedResults as group}
				{@const suiteId = group.suite?.id || 'uncategorized'}
				{@const isExpanded = expandedSuites.has(suiteId)}

				<!-- Suite Group -->
				<div class="overflow-hidden card">
					<!-- Suite Header -->
					<button
						class="flex w-full items-center gap-3 border-b border-surface-200-800 bg-surface-100-900 px-4 py-3 text-left transition-colors hover:bg-surface-50-950"
						onclick={() => toggleSuite(suiteId)}
					>
						{#if isExpanded}
							<ChevronDown class="h-5 w-5 text-surface-500" />
						{:else}
							<ChevronRight class="h-5 w-5 text-surface-500" />
						{/if}
						<Folder class="h-5 w-5 text-primary-500" />
						<div class="flex-1">
							{#if group.suite}
								<div class="flex items-center gap-2">
									<h3 class="font-semibold">{group.suite.name}</h3>
									{#if group.suite.path.length > 1}
										<span class="text-xs text-surface-600-400">
											({group.suite.path
												.slice(0, -1)
												.map((s) => s.name)
												.join(' > ')})
										</span>
									{/if}
								</div>
							{:else}
								<h3 class="font-semibold">Uncategorized</h3>
							{/if}
						</div>
						<span class="badge preset-outlined-surface-500">
							{group.results.length}
							{group.results.length === 1 ? 'test' : 'tests'}
						</span>
					</button>

					<!-- Test Results in Suite -->
					{#if isExpanded}
						<div class="divide-y divide-surface-200-800">
							{#each group.results as result (result.id)}
								{@const Icon = getStatusIcon(result.status)}
								<div>
									<!-- Main Row (Clickable) -->
									<button
										class="flex w-full items-center gap-4 p-4 text-left transition-colors hover:bg-surface-50-950"
										onclick={() => toggleResult(result.id)}
									>
										<!-- Status Icon -->
										<div>
											<Icon
												class="h-6 w-6 {result.status === 'PASSED'
													? 'text-success-500'
													: result.status === 'FAILED'
														? 'text-error-500'
														: result.status === 'BLOCKED'
															? 'text-warning-500'
															: 'text-surface-500'}"
											/>
										</div>

										<!-- Test Case Info -->
										<div class="min-w-0 flex-1">
											<div class="mb-1">
												<h4 class="truncate font-medium">
													{result.testCase.title}
												</h4>
											</div>
											<div
												class="flex items-center gap-3 text-xs text-surface-600-400"
											>
												<span
													class={getPriorityColor(
														result.testCase.priority
													)}
												>
													{result.testCase.priority}
												</span>
												<span>• {result.testCase.type}</span>
												<span>• {formatDuration(result.duration)}</span>
												{#if (result._count?.attachments ?? 0) > 0}
													<span class="flex items-center gap-1">
														• <ImageIcon class="h-3 w-3" />
														{result._count.attachments}
													</span>
												{/if}
											</div>
										</div>

										<!-- Status Badge -->
										<span class="badge {getStatusColor(result.status)}">
											{result.status}
										</span>
									</button>

									<!-- Expanded Details -->
									{#if expandedResults.has(result.id)}
										<div
											class="border-t border-surface-200-800 bg-primary-50 p-4 dark:bg-primary-950/30"
										>
											<div class="space-y-4">
												{#if loadingResultDetail.has(result.id)}
													<div
														class="flex items-center gap-2 text-sm text-surface-600-400"
													>
														<span class="inline-flex"
															><QALoader
																label="Loading details"
																width={16}
															/></span
														>
														Loading details...
													</div>
												{/if}
												<!-- Test Case Details -->
												{#if result.testCase.description}
													<div>
														<h4 class="mb-1 text-sm font-semibold">
															Description
														</h4>
														<p class="text-sm text-surface-600-400">
															{result.testCase.description}
														</p>
													</div>
												{/if}

												<!-- Action Buttons Row (for failed tests) -->
												{#if result.status === 'FAILED'}
													{@const hasTraceFile = result.attachments?.some(
														(att: any) =>
															att.mimeType === 'application/zip' &&
															att.originalName.includes('trace')
													)}
													<div class="flex flex-wrap gap-2">
														<!-- Show Analyze Trace if available, otherwise show AI Diagnosis -->
														{#if hasTraceFile}
															{#if !traceAnalyses.has(result.id) && !loadingTraceAnalysis.has(result.id)}
																<button
																	onclick={() =>
																		analyzeTrace(result.id)}
																	class="btn flex-1 preset-tonal-success"
																>
																	<Sparkles class="h-4 w-4" />
																	Analyze Trace
																</button>
															{/if}
														{:else if !aiDiagnoses.has(result.id) && !loadingDiagnosis.has(result.id)}
															<button
																onclick={() =>
																	getDiagnosis(result.id)}
																class="btn flex-1 preset-tonal-success"
															>
																<Sparkles class="h-4 w-4" />
																Get AI Diagnosis
															</button>
														{/if}
														<button
															onclick={() => openJiraModal(result)}
															class="btn flex-1 preset-tonal-warning"
														>
															<Bug class="h-4 w-4" />
															Create Jira Issue
														</button>
														<a
															href="/projects/{projectId}/cases/{result
																.testCase.id}"
															class="btn flex-1 preset-tonal-tertiary"
														>
															<FileText class="h-4 w-4" />
															View Test Case
														</a>
													</div>
												{/if}

												<!-- AI Diagnosis Display (when loaded) -->
												{#if result.status === 'FAILED'}
													{#if loadingDiagnosis.has(result.id)}
														<div
															class="rounded-container border border-primary-500/20 bg-primary-500/10 p-4"
														>
															<div
																class="flex items-center gap-3 text-primary-500"
															>
																<span class="inline-flex"
																	><QALoader
																		label="Analyzing failure with AI"
																		width={20}
																	/></span
																>
																<span class="font-medium"
																	>Analyzing failure with AI...</span
																>
															</div>
														</div>
													{:else if aiDiagnoses.has(result.id)}
														<div
															class="rounded-container border border-primary-500/20 bg-primary-500/10 p-4"
														>
															<div
																class="mb-3 flex items-center justify-between gap-2"
															>
																<div
																	class="flex items-center gap-2"
																>
																	<Sparkles
																		class="h-5 w-5 text-primary-500"
																	/>
																	<h5
																		class="font-semibold text-primary-500"
																	>
																		AI Diagnosis
																	</h5>
																	{#if aiDiagnoses.get(result.id)?.cached}
																		<span
																			class="text-xs text-surface-500"
																			>(cached)</span
																		>
																	{/if}
																</div>
																<button
																	onclick={() =>
																		getDiagnosis(
																			result.id,
																			true
																		)}
																	class="btn preset-tonal-primary btn-sm"
																	title="Regenerate diagnosis"
																	disabled={loadingDiagnosis.has(
																		result.id
																	)}
																>
																	<Sparkles class="h-4 w-4" />
																	Regenerate
																</button>
															</div>
															<div
																class="text-surface-900-50 text-sm leading-relaxed whitespace-pre-wrap"
															>
																{aiDiagnoses.get(result.id)
																	?.diagnosis}
															</div>
														</div>
													{/if}

													<!-- Trace Analysis Display -->
													{#if loadingTraceAnalysis.has(result.id)}
														<div
															class="rounded-container border border-primary-500/20 bg-primary-500/10 p-4"
														>
															<div
																class="flex items-center gap-3 text-primary-500"
															>
																<span class="inline-flex"
																	><QALoader
																		label="Analyzing trace with AI"
																		width={20}
																	/></span
																>
																<span class="font-medium"
																	>Analyzing trace with AI...</span
																>
															</div>
														</div>
													{:else if traceAnalyses.has(result.id) && TestAnalysisDisplayCmp}
														<TestAnalysisDisplayCmp
															analysis={traceAnalyses.get(result.id)}
															cached={traceAnalyses.get(result.id)
																?.cached}
														/>
													{:else if traceAnalysisError.has(result.id)}
														<div
															class="rounded-container border border-error-500/20 bg-error-500/10 p-4"
														>
															<p class="text-sm text-error-500">
																{traceAnalysisError.get(result.id)}
															</p>
														</div>
													{/if}
												{/if}

												<!-- Error Details -->
												<ErrorDisplay
													errorMessage={result.errorMessage}
													stackTrace={result.stackTrace}
													compact={!true}
												/>

												<!-- Test Steps (shown for all tests) -->
												{#if result.steps && result.steps.length > 0 && TestStepsViewerCmp}
													<TestStepsViewerCmp
														steps={result.steps}
														isTimeout={isTimeoutError(
															result.errorMessage
														)}
													/>
												{/if}

												<!-- Attachments (shown for all tests) -->
												{#if result.attachments && result.attachments.length > 0 && AttachmentViewerCmp}
													<div>
														<h4 class="mb-2 text-sm font-semibold">
															Attachments
														</h4>
														<AttachmentViewerCmp
															attachments={result.attachments}
														/>
													</div>
												{/if}

												<!-- Comment -->
												{#if result.comment}
													<div>
														<h4 class="mb-1 text-sm font-semibold">
															Comment
														</h4>
														<p class="text-sm text-surface-600-400">
															{result.comment}
														</p>
													</div>
												{/if}

												<!-- Execution Info -->
												<div
													class="flex items-center gap-6 text-xs text-surface-600-400"
												>
													<span>
														Executed by: {result.executor.firstName
															? `${result.executor.firstName} ${result.executor.lastName || ''}`
															: result.executor.email}
													</span>
													<span>• {formatDate(result.executedAt)}</span>
												</div>

												<!-- View Test Case Button (for non-failed tests) -->
												{#if result.status !== 'FAILED'}
													<div>
														<a
															href="/projects/{projectId}/cases/{result
																.testCase.id}"
															class="btn w-full preset-tonal-tertiary"
														>
															<FileText class="h-4 w-4" />
															View Test Case
														</a>
													</div>
												{/if}
											</div>
										</div>
									{/if}
								</div>
							{/each}
						</div>
					{/if}
				</div>
			{/each}
		</div>

		<!-- Pagination -->
		{#if totalPages > 1}
			<div class="mt-6 flex items-center justify-center gap-2">
				<button
					class="btn preset-outlined-surface-500 btn-sm"
					disabled={currentPage === 1}
					onclick={() => goToPage(currentPage - 1)}
				>
					<ChevronLeft class="h-4 w-4" />
				</button>

				{#if currentPage > 2}
					<button
						class="btn preset-outlined-surface-500 btn-sm"
						onclick={() => goToPage(1)}
					>
						1
					</button>
					{#if currentPage > 3}
						<span class="text-surface-500">...</span>
					{/if}
				{/if}

				{#if currentPage > 1}
					<button
						class="btn preset-outlined-surface-500 btn-sm"
						onclick={() => goToPage(currentPage - 1)}
					>
						{currentPage - 1}
					</button>
				{/if}

				<button class="btn preset-filled-primary-500 btn-sm" disabled>
					{currentPage}
				</button>

				{#if currentPage < totalPages}
					<button
						class="btn preset-outlined-surface-500 btn-sm"
						onclick={() => goToPage(currentPage + 1)}
					>
						{currentPage + 1}
					</button>
				{/if}

				{#if currentPage < totalPages - 1}
					{#if currentPage < totalPages - 2}
						<span class="text-surface-500">...</span>
					{/if}
					<button
						class="btn preset-outlined-surface-500 btn-sm"
						onclick={() => goToPage(totalPages)}
					>
						{totalPages}
					</button>
				{/if}

				<button
					class="btn preset-outlined-surface-500 btn-sm"
					disabled={currentPage === totalPages}
					onclick={() => goToPage(currentPage + 1)}
				>
					<ChevronRight class="h-4 w-4" />
				</button>
			</div>
		{/if}
	{/if}
</div>

<!-- Jira Issue Modal -->
{#if JiraIssueModalCmp}
	<JiraIssueModalCmp
		bind:open={showJiraModal}
		onClose={() => (showJiraModal = !true)}
		testCaseId={jiraModalTestCaseId}
		testResultId={jiraModalTestResultId}
		prefillSummary={jiraModalSummary}
		prefillDescription={jiraModalDescription}
	/>
{/if}

<!-- Edit Test Run Modal -->
{#if showEditModal}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
		role="dialog"
		aria-modal="true"
		aria-labelledby="edit-modal-title"
		onkeydown={(e) => {
			if (e.key === 'Escape' && !isSubmitting) {
				showEditModal = !true;
			}
		}}
	>
		<div
			class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-container bg-surface-50-950 p-6 shadow-xl"
		>
			<h2 id="edit-modal-title" class="mb-4 text-2xl font-bold">Edit Test Run</h2>

			<form
				onsubmit={(e) => {
					e.preventDefault();
					saveTestRun();
				}}
				class="space-y-4"
			>
				<!-- Name -->
				<div>
					<label for="edit-name" class="mb-2 block text-sm font-medium">
						Name <span class="text-error-500">*</span>
					</label>
					<input
						id="edit-name"
						type="text"
						bind:value={editForm.name}
						required
						class="input w-full"
						placeholder="Enter test run name"
					/>
				</div>

				<!-- Description -->
				<div>
					<label for="edit-description" class="mb-2 block text-sm font-medium">
						Description
					</label>
					<textarea
						id="edit-description"
						bind:value={editForm.description}
						rows="3"
						class="textarea w-full"
						placeholder="Enter test run description (optional)"></textarea>
				</div>

				<!-- Status -->
				<div>
					<label for="edit-status" class="mb-2 block text-sm font-medium">
						Status <span class="text-error-500">*</span>
					</label>
					<select
						id="edit-status"
						bind:value={editForm.status}
						required
						class="select w-full"
					>
						<option value="PLANNED">Planned</option>
						<option value="IN_PROGRESS">In Progress</option>
						<option value="COMPLETED">Completed</option>
						<option value="ABORTED">Aborted</option>
					</select>
				</div>

				<!-- Actions -->
				<div class="flex justify-end gap-3">
					<button
						type="button"
						class="btn preset-outlined-surface-500"
						onclick={() => (showEditModal = !true)}
						disabled={isSubmitting}
					>
						Cancel
					</button>
					<button
						type="submit"
						class="btn preset-filled-primary-500"
						disabled={isSubmitting}
					>
						{#if isSubmitting}
							<span class="mr-2 inline-flex"
								><QALoader label="Saving" width={16} /></span
							>
							Saving...
						{:else}
							Save Changes
						{/if}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<!-- Delete Confirmation Modal -->
{#if showDeleteConfirm}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
		role="dialog"
		aria-modal="true"
		aria-labelledby="delete-modal-title"
		onkeydown={(e) => {
			if (e.key === 'Escape' && !isSubmitting) {
				showDeleteConfirm = !true;
			}
		}}
	>
		<div class="w-full max-w-md rounded-container bg-surface-50-950 p-6 shadow-xl">
			<h2 id="delete-modal-title" class="mb-4 text-2xl font-bold text-error-500">
				Delete Test Run
			</h2>
			<p class="mb-6 text-surface-600-400">
				Are you sure you want to delete <strong>{testRun.name}</strong>? This will
				permanently delete all test results, attachments, and associated data. This action
				cannot be undone.
			</p>

			<div class="flex justify-end gap-3">
				<button
					type="button"
					class="btn preset-outlined-surface-500"
					onclick={() => (showDeleteConfirm = !true)}
					disabled={isSubmitting}
				>
					Cancel
				</button>
				<button
					type="button"
					class="btn preset-filled-error-500"
					onclick={deleteTestRun}
					disabled={isSubmitting}
				>
					{#if isSubmitting}
						<span class="mr-2 inline-flex"
							><QALoader label="Deleting" width={16} /></span
						>
						Deleting...
					{:else}
						<Trash2 class="mr-2 h-4 w-4" />
						Delete Test Run
					{/if}
				</button>
			</div>
		</div>
	</div>
{/if}
