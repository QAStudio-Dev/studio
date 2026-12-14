import { browser } from '$app/environment';
import { createToaster } from '@skeletonlabs/skeleton-svelte';

/**
 * App-wide toaster. Only created in the browser so SSR does not share mutable toast state.
 */
export const toaster = browser
	? createToaster({
			placement: 'bottom-end',
			overlap: true,
			gap: 12
		})
	: null;

function show(
	type: 'info' | 'success' | 'warning' | 'error',
	title: string,
	description?: string
) {
	if (!toaster) return;
	toaster[type]({
		title,
		description: description || undefined,
		duration: type === 'error' ? 6000 : 4000
	});
}

export function toastInfo(message: string, title = 'Info') {
	show('info', title, message);
}

export function toastSuccess(message: string, title = 'Success') {
	show('success', title, message);
}

export function toastWarning(message: string, title = 'Warning') {
	show('warning', title, message);
}

export function toastError(message: string, title = 'Error') {
	show('error', title, message);
}
