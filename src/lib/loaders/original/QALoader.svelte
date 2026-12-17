<script lang="ts">
	import spinnerLight from './qa-spinner-light.svg?url';
	import spinnerDark from './qa-spinner-dark.svg?url';
	import barLight from './qa-bar-light.svg?url';
	import barDark from './qa-bar-dark.svg?url';

	let {
		variant = 'spinner',
		label = 'Loading',
		width
	}: { variant?: 'spinner' | 'bar'; label?: string; width?: number } = $props();
	const bar = $derived(variant === 'bar');
</script>

<span class="qa-loader" role="status" style:width={(width ?? (bar ? 244 : 24)) + 'px'}>
	<span class="qa-label">{label}</span>
	<img
		class="day"
		alt=""
		src={bar ? barLight : spinnerLight}
		width={bar ? 244 : 64}
		height={bar ? 12 : 64}
	/>
	<img
		class="night"
		alt=""
		src={bar ? barDark : spinnerDark}
		width={bar ? 244 : 64}
		height={bar ? 12 : 64}
	/>
</span>

<style>
	.qa-loader {
		display: inline-block;
		max-width: 100%;
		vertical-align: middle;
	}
	.qa-loader img {
		width: 100%;
		height: auto;
		display: block;
	}
	.qa-loader .night,
	:global(html[data-mode='dark']) .qa-loader .day {
		display: none;
	}
	:global(html[data-mode='dark']) .qa-loader .night {
		display: block;
	}
	.qa-label {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
