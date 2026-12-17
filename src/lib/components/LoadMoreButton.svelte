<script lang="ts">
	import QALoader from '$lib/loaders/original/QALoader.svelte';

	interface Props {
		loading?: boolean;
		hasMore?: boolean;
		onLoadMore: () => void;
		class?: string;
	}

	let { loading = false, hasMore = true, onLoadMore, class: className = '' }: Props = $props();
</script>

{#if hasMore}
	<button onclick={onLoadMore} disabled={loading} class="btn w-full preset-tonal {className}">
		{#if loading}
			<span class="inline-flex"><QALoader label="Loading" width={16} /></span>
			<span>Loading...</span>
		{:else}
			<span>Load More</span>
		{/if}
	</button>
{:else if !hasMore}
	<div class="py-2 text-center text-sm text-surface-600-400">No more items to load</div>
{/if}

<style>
	.btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
	}
</style>
