<script lang="ts">
	import { Portal, Toast } from '@skeletonlabs/skeleton-svelte';
	import { toaster } from '$lib/toast';
</script>

{#if toaster}
	<Portal>
		<Toast.Group {toaster} class="z-[200]">
			{#snippet children(toast)}
				<Toast
					{toast}
					class="card preset-filled-surface-100-900 flex max-w-sm items-start gap-3 p-4 shadow-xl"
				>
					<Toast.Message>
						{#if toast.title}
							<Toast.Title class="font-semibold">{toast.title}</Toast.Title>
						{/if}
						{#if toast.description}
							<Toast.Description class="text-sm text-surface-600-400"
								>{toast.description}</Toast.Description
							>
						{/if}
					</Toast.Message>
					<Toast.CloseTrigger class="btn-icon preset-tonal btn-sm" aria-label="Dismiss" />
				</Toast>
			{/snippet}
		</Toast.Group>
	</Portal>
{/if}
