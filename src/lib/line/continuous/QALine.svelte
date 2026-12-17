<script lang="ts">
	import day from './qa-line-light.svg?url';
	import night from './qa-line-dark.svg?url';
	import lightTrack from './track-light.svg?url';
	import darkTrack from './track-dark.svg?url';
	import fill from './fill.svg?url';
	let { value, label = 'Loading' }: { value?: number; label?: string } = $props();
	const progress = $derived(
		value !== undefined && Number.isFinite(value)
			? Math.min(100, Math.max(0, value))
			: undefined
	);
	const angle = $derived(Math.min(100 - (progress ?? 0), progress ?? 0, 100 / 60));
</script>

<div
	class="line"
	role="progressbar"
	aria-label={label}
	aria-valuemin="0"
	aria-valuemax="100"
	aria-valuenow={progress}
>
	<img class="day" alt="" src={progress === undefined ? day : lightTrack} />
	<img class="night" alt="" src={progress === undefined ? night : darkTrack} />
	{#if progress !== undefined}
		<img
			alt=""
			src={fill}
			class="fill"
			style:clip-path={'polygon(0 0,' +
				(progress + angle) +
				'% 0,' +
				(progress - angle) +
				'% 100%,0 100%)'}
		/>
	{/if}
</div>

<style>
	.line {
		position: relative;
		width: 100%;
		aspect-ratio: 360 / 14;
	}
	img {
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
	@media (prefers-reduced-motion: no-preference) {
		.fill {
			transition: clip-path 180ms linear;
		}
	}
</style>
