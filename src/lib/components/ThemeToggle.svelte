<script lang="ts">
	import { MoonIcon, SunIcon } from '@lucide/svelte';
	import { Switch } from '@skeletonlabs/skeleton-svelte';

	let checked = $state(false);

	$effect(() => {
		let mode = 'light';
		try {
			const stored = localStorage.getItem('mode');
			if (stored === 'light' || stored === 'dark') mode = stored;
		} catch {
			/* storage denied */
		}
		checked = mode === 'dark';
	});

	const onCheckedChange = (event: { checked: boolean }) => {
		const mode = event.checked ? 'dark' : 'light';
		document.documentElement.setAttribute('data-mode', mode);
		try {
			localStorage.setItem('mode', mode);
		} catch {
			/* still apply mode for this page if persistence fails */
		}
		checked = event.checked;
	};
</script>

<Switch {checked} {onCheckedChange} name="dark-mode">
	<Switch.Control aria-label="Dark mode">
		<Switch.Thumb>
			<Switch.Context>
				{#snippet children(switch_)}
					{#if switch_().checked}
						<SunIcon class="size-3" />
					{:else}
						<MoonIcon class="size-3" />
					{/if}
				{/snippet}
			</Switch.Context>
		</Switch.Thumb>
	</Switch.Control>
	<Switch.HiddenInput aria-label="Dark mode" />
</Switch>
