<script lang="ts">
	import { MetaTags, deepMerge } from 'svelte-meta-tags';
	import { page } from '$app/state';
	import Header from './Header.svelte';
	import Footer from './Footer.svelte';
	import AppToaster from '$lib/components/AppToaster.svelte';
	import '../app.css';
	import '$lib/fonts/qa-facet.css';
	import '$lib/fonts/qa-facet-scale.css';
	import { clearSelectedProject } from '$lib/stores/projectStore';
	import { browser } from '$app/environment';
	import { navigating } from '$app/stores';
	import QALine from '$lib/line/continuous/QALine.svelte';

	let { children, data } = $props();

	// Merge base meta tags with page-specific meta tags
	let metaTags = $derived(deepMerge(data.baseMetaTags || {}, page.data.pageMetaTags || {}));

	// Track the current user ID to detect user changes (sign out/switch account)
	let previousUserId = $state<string | null | undefined>(undefined);

	// Clear selected project when user changes (sign out/switch account)
	$effect(() => {
		if (browser) {
			const currentUserId = data?.userId || null;

			// If we've seen a user before and it changed, clear the selected project
			if (previousUserId !== undefined && previousUserId !== currentUserId) {
				console.log(
					'[Layout] User changed from',
					previousUserId,
					'to',
					currentUserId,
					'- clearing project'
				);
				clearSelectedProject();
			}

			previousUserId = currentUserId;
		}
	});
</script>

<svelte:head>
	<script>
		// Initialize theme before page renders to prevent flash
		(function () {
			var mode = 'light';
			try {
				var stored = localStorage.getItem('mode');
				if (stored === 'light' || stored === 'dark') mode = stored;
			} catch (_) {
				/* storage denied — keep light for this page */
			}
			document.documentElement.setAttribute('data-mode', mode);
		})();
	</script>
</svelte:head>

<MetaTags {...metaTags} />

<div class="flex min-h-screen flex-col">
	<Header />

	<!-- Loading bar: keep continuous QALine at the designed 14px height so it does not cover the header -->
	{#if $navigating}
		<div class="nav-qaline pointer-events-none fixed top-0 right-0 left-0 z-[100]">
			<QALine label="Navigating" />
		</div>
	{/if}

	<main class="flex-1">
		{@render children()}
	</main>

	<Footer />
	<AppToaster />
</div>

<style>
	.nav-qaline :global(.line) {
		aspect-ratio: auto;
		height: 14px;
	}

	.nav-qaline :global(img) {
		object-fit: fill;
	}
</style>
