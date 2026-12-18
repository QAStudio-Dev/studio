<script lang="ts">
	import { browser } from '$app/environment';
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
	const fillClip = $derived(
		progress === undefined
			? undefined
			: `polygon(0 0,${progress + angle}% 0,${progress - angle}% 100%,0 100%)`
	);

	let lineEl: HTMLDivElement | undefined = $state();
	let stripTiles = $state(1);

	$effect(() => {
		if (!browser || fit !== 'strip' || !lineEl) return;
		const ro = new ResizeObserver((entries) => {
			const entry = entries[0];
			const width = entry.contentBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
			stripTiles = Math.max(1, Math.ceil(width / TILE_WIDTH) + 1);
		});
		ro.observe(lineEl);
		return () => ro.disconnect();
	});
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
	bind:this={lineEl}
>
	{#if fit === 'strip'}
		<!-- Grey track tiles at native scale (no coral animation inside). -->
		<div class="rail" aria-hidden="true">
			{#each Array.from({ length: stripTiles }, (_, i) => i) as i (i)}
				<span class="tile">
					<img
						class="day"
						alt=""
						src={lightTrack}
						width={SVG_WIDTH}
						height={SVG_HEIGHT}
					/>
					<img
						class="night"
						alt=""
						src={darkTrack}
						width={SVG_WIDTH}
						height={SVG_HEIGHT}
					/>
				</span>
			{/each}
		</div>
		<!-- One full-width coral sweep: tiled fill clipped by a single animated mask. -->
		<div
			class="fill-mask"
			class:indeterminate={progress === undefined}
			style:clip-path={fillClip}
			aria-hidden="true"
		>
			<div class="rail">
				{#each Array.from({ length: stripTiles }, (_, i) => i) as i (i)}
					<span class="tile">
						<img alt="" src={fill} width={SVG_WIDTH} height={SVG_HEIGHT} />
					</span>
				{/each}
			</div>
		</div>
	{:else}
		<img class="day" alt="" src={progress === undefined ? day : lightTrack} />
		<img class="night" alt="" src={progress === undefined ? night : darkTrack} />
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
	.fill-mask {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}
	/* Match continuous SVG static fill when motion is reduced. */
	.fill-mask.indeterminate {
		clip-path: polygon(0% 0, 50% 0, calc(50% - 12px) 100%, calc(0% - 12px) 100%);
	}
	/* Higher specificity than `.tile img` / `.line:not(.strip) > img` so theme switching works. */
	.line img.night,
	:global(html[data-mode='dark']) .line img.day {
		display: none;
	}
	:global(html[data-mode='dark']) .line img.night {
		display: block;
	}
	@media (prefers-reduced-motion: no-preference) {
		.fill {
			transition: clip-path 180ms linear;
		}
		.fill-mask:not(.indeterminate) {
			transition: clip-path 180ms linear;
		}
		.fill-mask.indeterminate {
			animation: strip-progress 2.4s linear infinite;
		}
	}
	@keyframes strip-progress {
		0% {
			clip-path: polygon(0% 0, 0% 0, calc(0% - 12px) 100%, calc(0% - 12px) 100%);
		}
		74%,
		82% {
			clip-path: polygon(0% 0, 104% 0, calc(104% - 12px) 100%, calc(0% - 12px) 100%);
		}
		97%,
		100% {
			clip-path: polygon(104% 0, 104% 0, calc(104% - 12px) 100%, calc(104% - 12px) 100%);
		}
	}
</style>
