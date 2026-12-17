<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import { Download } from '@lucide/svelte';

	const kitZip = asset('/brand/qa-facet-mixed-2.1.zip');

	const weights = [
		{ label: 'Regular', weight: 400, sample: 'Investigate fast · Ss QO0 I1' },
		{ label: 'Medium', weight: 500, sample: 'Watch the run · Cases & suites' },
		{ label: 'Bold', weight: 700, sample: 'Ship quality software' }
	] as const;

	const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ\nabcdefghijklmnopqrstuvwxyz\n0123456789 · ÁÉÍÑÓÚ';
</script>

<svelte:head>
	<title>QA Facet Mixed 2.1 — Brand typeface | QA Studio</title>
	<meta
		name="description"
		content="Download QA Facet Mixed 2.1, the brand typeface for QA Studio. Designed by Ben Spurlock. SIL Open Font License 1.1."
	/>
</svelte:head>

<section class="qa-page qa-section border-b border-qa-line">
	<div class="qa-wrap max-w-3xl">
		<p class="mb-4 text-sm tracking-[0.08em] text-qa-coral uppercase">Brand typeface</p>
		<h1 class="qa-title mb-5 max-w-[12ch]">QA Facet</h1>
		<p class="qa-lead mb-8 max-w-[40ch]">
			Mixed-case display face for QA Studio — solid headings, faceted color titles, three
			weights. Designed by
			<a href="https://spurlock.app" target="_blank" rel="noopener noreferrer" class="qa-link"
				>Ben Spurlock</a
			>.
		</p>
		<div class="flex flex-wrap gap-3">
			<a
				href={kitZip}
				class="qa-primary btn"
				download="qa-facet-mixed-2.1.zip"
				data-sveltekit-reload
			>
				<Download class="mr-2 h-5 w-5" />
				Download 2.1 kit
			</a>
			<a href={resolve('/about')} class="qa-secondary btn">About QA Studio</a>
		</div>
		<p class="mt-4 text-sm text-qa-copy">
			SIL Open Font License 1.1 · Six WOFF2s, CSS helpers, and coverage map
		</p>
	</div>
</section>

<section class="qa-section border-b border-qa-line">
	<div class="qa-wrap">
		<h2 class="qa-heading mb-3">Solid weights</h2>
		<p class="qa-lead mb-10 max-w-[42ch]">
			Use Regular, Medium, or Bold for titles. Real lowercase — no uppercase transform needed.
		</p>
		<div class="space-y-8">
			{#each weights as row (row.weight)}
				<div>
					<p class="mb-2 text-sm text-qa-edge">{row.label} · {row.weight}</p>
					<p
						class="qa-solid"
						style="--qa-weight: {row.weight}; --qa-size: clamp(1.75rem, 1.2rem + 2vw, 2.75rem)"
					>
						{row.sample}
					</p>
				</div>
			{/each}
		</div>
	</div>
</section>

<section class="qa-section border-b border-qa-line bg-qa-canvas">
	<div class="qa-wrap">
		<h2 class="qa-heading mb-3">Faceted color</h2>
		<p class="qa-lead mb-10 max-w-[42ch]">
			COLR cut follows the site day/night palette via <code class="text-sm">data-mode</code>.
		</p>
		<p
			class="qa-display whitespace-pre-line"
			style="--qa-weight: 500; --qa-size: clamp(1.5rem, 1rem + 2.5vw, 2.5rem)"
		>
			{alphabet}
		</p>
	</div>
</section>

<section class="qa-section">
	<div class="qa-wrap max-w-2xl">
		<h2 class="qa-heading mb-3">In the kit</h2>
		<ul class="qa-lead mb-8 list-disc space-y-2 pl-5">
			<li>QA Facet Mixed — Regular, Medium, Bold (faceted)</li>
			<li>QA Facet Mixed Solid — Regular, Medium, Bold</li>
			<li><code class="text-sm">qa-facet.css</code> with palette helpers</li>
			<li>Coverage map and OFL license</li>
		</ul>
		<a
			href={kitZip}
			class="qa-primary btn"
			download="qa-facet-mixed-2.1.zip"
			data-sveltekit-reload
		>
			<Download class="mr-2 h-5 w-5" />
			Download QA Facet Mixed 2.1
		</a>
	</div>
</section>
