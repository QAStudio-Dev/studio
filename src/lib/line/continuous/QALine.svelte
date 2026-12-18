<script lang="ts">
	import day from './qa-line-light.svg?url';
	import night from './qa-line-dark.svg?url';
	import lightTrack from './track-light.svg?url';
	import darkTrack from './track-dark.svg?url';
	import fill from './fill.svg?url';

	/** Designed SVG size and end-cap inset used to tile a seamless rectangular strip. */
	const SVG_WIDTH = 360;
	const SVG_HEIGHT = 14;
	const CAP = 12;
	const TILE_WIDTH = SVG_WIDTH - CAP * 2;
	/** Enough native-scale tiles for ultrawide viewports without stretching. */
	const STRIP_TILES = 12;

	let {
		value,
		label = 'Loading',
		fit = 'frame'
	}: {
		value?: number;
		label?: string;
		/** `frame` keeps 360×14 aspect. `strip` tiles the middle at 14px for full-bleed nav. */
		fit?: 'frame' | 'strip';
	} = $props();

	const progress = $derived(
		value !== undefined && Number.isFinite(value)
			? Math.min(100, Math.max(0, value))
			: undefined
	);
	const angle = $derived(Math.min(100 - (progress ?? 0), progress ?? 0, 100 / 60));
	const daySrc = $derived(progress === undefined ? day : lightTrack);
	const nightSrc = $derived(progress === undefined ? night : darkTrack);
	const fillClip = $derived(
		progress === undefined
			? undefined
			: `polygon(0 0,${progress + angle}% 0,${progress - angle}% 100%,0 100%)`
	);
</script>

<div
	class="line"
	class:strip={fit === 'strip'}
	role="progressbar"
	aria-label={label}
	aria-valuemin="0"
	aria-valuemax="100"
	aria-valuenow={progress}
	style:--qa-line-h="{SVG_HEIGHT}px"
	style:--qa-line-w="{SVG_WIDTH}px"
	style:--qa-line-cap="{CAP}px"
	style:--qa-line-tile="{TILE_WIDTH}px"
>
	{#if fit === 'strip'}
		<div class="rail" aria-hidden="true">
			{#each { length: STRIP_TILES } as _, i (i)}
				<span class="tile">
					<img class="day" alt="" src={daySrc} width={SVG_WIDTH} height={SVG_HEIGHT} />
					<img
						class="night"
						alt=""
						src={nightSrc}
						width={SVG_WIDTH}
						height={SVG_HEIGHT}
					/>
					{#if fillClip}
						<img
							alt=""
							src={fill}
							class="fill"
							width={SVG_WIDTH}
							height={SVG_HEIGHT}
							style:clip-path={fillClip}
						/>
					{/if}
				</span>
			{/each}
		</div>
	{:else}
		<img class="day" alt="" src={daySrc} />
		<img class="night" alt="" src={nightSrc} />
		{#if fillClip}
			<img alt="" src={fill} class="fill" style:clip-path={fillClip} />
		{/if}
	{/if}
</div>

<style>
	.line {
		position: relative;
		width: 100%;
		aspect-ratio: 360 / 14;
	}
	.line:not(.strip) > img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.line.strip {
		aspect-ratio: auto;
		height: var(--qa-line-h);
		overflow: hidden;
	}
	.rail {
		display: flex;
		height: 100%;
		width: max-content;
	}
	.tile {
		position: relative;
		flex: none;
		width: var(--qa-line-tile);
		height: var(--qa-line-h);
		overflow: hidden;
	}
	.tile img {
		position: absolute;
		top: 0;
		left: calc(var(--qa-line-cap) * -1);
		width: var(--qa-line-w);
		height: var(--qa-line-h);
		max-width: none;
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
