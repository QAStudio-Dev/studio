<script lang="ts">
	import QALine from '$lib/line/faceted/QALine.svelte';

	interface Props {
		rows?: number;
		testId?: string;
	}

	let { rows = 4, testId = 'page-skeleton' }: Props = $props();
</script>

<div class="space-y-4 py-4" data-testid={testId} aria-busy="true" aria-live="polite">
	<QALine label="Loading page" />
	<div class="animate-pulse space-y-4">
		<div class="h-8 w-1/3 max-w-xs rounded-base bg-surface-200-800"></div>
		<div class="h-4 w-1/2 max-w-md rounded-base bg-surface-200-800"></div>
		{#each Array.from({ length: rows }, (_, i) => i) as i (i)}
			<div class="space-y-3 card p-6">
				<div class="h-5 w-2/3 max-w-lg rounded-base bg-surface-200-800"></div>
				<div class="h-4 w-full rounded-base bg-surface-200-800"></div>
				<div class="h-4 w-5/6 rounded-base bg-surface-200-800"></div>
			</div>
		{/each}
	</div>
</div>
