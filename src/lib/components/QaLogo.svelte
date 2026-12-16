<script lang="ts">
	interface Props {
		class?: string;
		width?: number;
		height?: number;
	}

	let { class: className = '', width = 80, height = 49 }: Props = $props();
</script>

<span class="qa-logo-wrap {className}">
	<img
		src="/qa-logo-clean.svg"
		alt="QA Studio"
		class="qa-logo qa-logo--on-light"
		{width}
		{height}
	/>
	<img
		src="/qa-logo-on-dark.svg"
		alt=""
		class="qa-logo qa-logo--on-dark"
		{width}
		{height}
		aria-hidden="true"
	/>
</span>
