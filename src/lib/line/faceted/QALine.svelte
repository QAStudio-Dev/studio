<script lang="ts">
	import day from './qa-line-facets-light.svg?url';
	import night from './qa-line-facets-dark.svg?url';
	import { colors, tiles } from './facets';
	let { value, label = 'Loading' }: { value?: number; label?: string } = $props();
	const progress = $derived(
		value !== undefined && Number.isFinite(value)
			? Math.min(100, Math.max(0, value))
			: undefined
	);
	const tilt = $derived(Math.min(100 - (progress ?? 0), progress ?? 0, 100 / 60));
</script>

<div
	class="line"
	role="progressbar"
	aria-label={label}
	aria-valuemin="0"
	aria-valuemax="100"
	aria-valuenow={progress}
>
	{#if progress === undefined}
		<img class="day" alt="" src={day} />
		<img class="night" alt="" src={night} />
	{:else}
		<svg viewBox="0 0 360 14" aria-hidden="true">
			<path class="base" d="M0 7 12 0H348L360 7 348 14H12Z" />
			{#each tiles as tile (tile.d)}
				<path
					class="track"
					d={tile.d}
					style:--day={colors[0][tile.k]}
					style:--night={colors[1][tile.k]}
				/>
			{/each}
		</svg>
		<svg
			viewBox="0 0 360 14"
			aria-hidden="true"
			style:clip-path={'polygon(0 0,' +
				(progress + tilt) +
				'% 0,' +
				(progress - tilt) +
				'% 100%,0 100%)'}
		>
			<path fill="#f45e54" d="M0 7 12 0H348L360 7 348 14H12Z" />
			{#each tiles as tile (tile.d)}
				<path
					class={progress >= tile.at ? 'lit' : undefined}
					d={tile.d}
					fill={colors[2][tile.k]}
					style:--peak={tile.peak}
				/>
			{/each}
		</svg>
	{/if}
</div>

<style>
	.line {
		position: relative;
		width: 100%;
		aspect-ratio: 360 / 14;
	}
	img,
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.night,
	:global(html[data-mode='dark']) .day {
		display: none;
	}
	:global(html[data-mode='dark']) .night {
		display: block;
	}
	.base {
		fill: #333942;
	}
	.track {
		fill: var(--day);
	}
	:global(html[data-mode='dark']) .base {
		fill: #b9c6d6;
	}
	:global(html[data-mode='dark']) .track {
		fill: var(--night);
	}
	@media (prefers-reduced-motion: no-preference) {
		.lit {
			animation: gleam 350ms ease-out;
		}
		@keyframes gleam {
			20% {
				fill: var(--peak);
			}
		}
	}
</style>
