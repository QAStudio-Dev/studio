<script lang="ts">
	interface Props {
		class?: string;
		/** Compact faceted mark (header) or full “QA STUDIO” wordmark (auth/footer). */
		variant?: 'mark' | 'wordmark';
		width?: number;
		height?: number;
	}

	let {
		class: className = '',
		variant = 'mark',
		width = variant === 'wordmark' ? 240 : 80,
		height = variant === 'wordmark' ? 40 : 49
	}: Props = $props();

	const isWordmark = $derived(variant === 'wordmark');
	const onLightSrc = $derived(isWordmark ? '/qa-wordmark-on-light.png' : '/qa-logo-clean.svg');
	const onDarkSrc = $derived(isWordmark ? '/qa-wordmark-on-dark.png' : '/qa-logo-on-dark.svg');
	const imgClass = $derived(isWordmark ? 'qa-wordmark' : 'qa-logo');
</script>

<span class="qa-logo-wrap {className}">
	<img src={onLightSrc} alt="QA Studio" class="{imgClass} qa-logo--on-light" {width} {height} />
	<img
		src={onDarkSrc}
		alt=""
		class="{imgClass} qa-logo--on-dark"
		{width}
		{height}
		aria-hidden="true"
	/>
</span>
