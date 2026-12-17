<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import {
		MessageSquare,
		Send,
		AlertCircle,
		Check,
		RefreshCw,
		ArrowUpRight,
		ArrowDownLeft,
		Clock,
		Settings
	} from '@lucide/svelte';
	import { E164_PHONE_REGEX } from '$lib/validation/twilio';
	import QALoader from '$lib/loaders/original/QALoader.svelte';
	import QABar from '$lib/loaders/o-spinner/QALoader.svelte';

	// Constants
	const AUTO_REFRESH_INTERVAL_MS = 5000; // Poll for new messages every 5 seconds
	const SUCCESS_DISMISS_MS = 3000; // Success messages disappear after 3 seconds
	const ERROR_DISMISS_MS = 10000; // Error messages stay visible for 10 seconds
	const MAX_SMS_LENGTH = 1600; // Twilio max for concatenated SMS

	type SmsMessage = {
		id: string;
		direction: 'INBOUND' | 'OUTBOUND';
		messageSid: string;
		from: string;
		to: string;
		body: string | null;
		status?: string;
		createdAt: string;
		sentBy?: string;
		errorMessage?: string;
	};

	type RefreshState = {
		[messageSid: string]: {
			loading: boolean;
			error?: string;
			lastRefreshed?: number;
		};
	};

	// State
	let messages = $state<SmsMessage[]>([]);
	let loading = $state(true);
	let loadingMessages = $state(false);
	let loadError = $state<string | null>(null);
	let twilioEnabled = $state(false);
	let twilioPhoneNumber = $state<string | null>(null);

	// Send SMS form state
	let recipientNumber = $state('');
	let messageBody = $state('');
	let sending = $state(false);
	let sendError = $state<string | null>(null);
	let sendSuccess = $state<string | null>(null);

	// Auto-refresh
	let autoRefresh = $state(false);
	let refreshInterval: NodeJS.Timeout | null = null;

	// Refresh state for individual messages
	let refreshState = $state<RefreshState>({});

	// Track timeouts for cleanup
	const errorTimeouts = new Map<string, NodeJS.Timeout>();

	// Track AbortControllers for in-flight requests
	const abortControllers = new Map<string, AbortController>();

	onMount(() => {
		// Load config first, then messages (sequential to avoid race condition)
		loadConfig().then(() => {
			loadMessages();
		});

		// Set up periodic cleanup of old refresh states (every hour)
		const cleanupInterval = setInterval(cleanupOldRefreshStates, 3600000);

		return () => {
			// Clean up auto-refresh interval on unmount
			autoRefresh = false;
			stopAutoRefresh();

			// Clean up periodic cleanup interval
			clearInterval(cleanupInterval);
		};
	});

	onDestroy(() => {
		// Cancel all in-flight refresh requests
		abortControllers.forEach((controller) => controller.abort());
		abortControllers.clear();

		// Clean up all pending error message timeouts
		errorTimeouts.forEach((timeout) => clearTimeout(timeout));
		errorTimeouts.clear();

		// Clean up auto-refresh interval
		stopAutoRefresh();
	});

	async function loadConfig() {
		try {
			const res = await fetch('/api/integrations/twilio');
			if (res.ok) {
				const data = await res.json();
				twilioEnabled = data.twilioEnabled;
				twilioPhoneNumber = data.twilioPhoneNumber;
			}
		} catch (err) {
			console.error('Failed to load Twilio config:', err);
		} finally {
			loading = false;
		}
	}

	async function loadMessages() {
		if (!twilioEnabled) return;
		loadingMessages = true;
		loadError = null;
		try {
			const res = await fetch('/api/integrations/twilio/messages');
			if (res.ok) {
				const data = await res.json();
				// Handle new pagination response format (backwards compatible)
				messages = data.messages || data;
			} else {
				const error = await res.json();
				loadError = error.message || 'Failed to load messages';
			}
		} catch (err) {
			console.error('Failed to load messages:', err);
			loadError = 'Failed to load messages. Please try again.';
		} finally {
			loadingMessages = false;
			// Clean up old refresh states after loading messages
			cleanupOldRefreshStates();
		}
	}

	async function handleSendSms(e: Event) {
		e.preventDefault();
		sendError = null;
		sendSuccess = null;

		// Validation
		if (!recipientNumber || !messageBody) {
			sendError = 'Recipient number and message are required';
			setTimeout(() => (sendError = null), ERROR_DISMISS_MS);
			return;
		}

		// Sanitize phone number - remove spaces, dashes, parentheses for better UX
		const sanitizedNumber = recipientNumber.replace(/[\s\-\(\)]/g, '');

		if (!E164_PHONE_REGEX.test(sanitizedNumber)) {
			sendError = 'Invalid phone number format. Must be E.164 format (e.g., +15551234567)';
			setTimeout(() => (sendError = null), ERROR_DISMISS_MS);
			return;
		}

		if (messageBody.length > MAX_SMS_LENGTH) {
			sendError = `Message must be ${MAX_SMS_LENGTH} characters or less`;
			setTimeout(() => (sendError = null), ERROR_DISMISS_MS);
			return;
		}

		sending = true;

		try {
			const res = await fetch('/api/integrations/twilio/sms/send', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					to: sanitizedNumber,
					body: messageBody
				})
			});

			const data = await res.json();

			if (!res.ok) {
				sendError = data.message || 'Failed to send SMS';
				setTimeout(() => (sendError = null), ERROR_DISMISS_MS);
				return;
			}

			sendSuccess = `Message sent successfully! (${data.messageSid})`;
			setTimeout(() => (sendSuccess = null), SUCCESS_DISMISS_MS);
			recipientNumber = '';
			messageBody = '';

			// Reload messages - with error recovery
			try {
				await loadMessages();
			} catch (refreshErr) {
				console.warn('Message sent successfully but failed to refresh list:', refreshErr);
				// Don't overwrite the success message - user still sent the message successfully
				sendSuccess = `Message sent! (Refresh the page to see it in the list)`;
			}
		} catch (err) {
			sendError = err instanceof Error ? err.message : 'An unexpected error occurred';
			setTimeout(() => (sendError = null), ERROR_DISMISS_MS);
		} finally {
			sending = false;
		}
	}

	function startAutoRefresh() {
		stopAutoRefresh();
		refreshInterval = setInterval(async () => {
			try {
				await loadMessages();
			} catch (err) {
				console.error('Auto-refresh failed:', err);
				// Don't stop auto-refresh on error, just log it
			}
		}, AUTO_REFRESH_INTERVAL_MS);
	}

	function stopAutoRefresh() {
		if (refreshInterval) {
			clearInterval(refreshInterval);
			refreshInterval = null;
		}
	}

	function toggleAutoRefresh() {
		autoRefresh = !autoRefresh;
		autoRefresh ? startAutoRefresh() : stopAutoRefresh();
	}

	function formatDate(date: string) {
		const d = new Date(date);
		const now = new Date();
		const diffMs = now.getTime() - d.getTime();
		const diffMins = Math.floor(diffMs / 60000);
		const diffHours = Math.floor(diffMs / 3600000);
		const diffDays = Math.floor(diffMs / 86400000);

		if (diffMins < 1) return 'Just now';
		if (diffMins < 60) return `${diffMins}m ago`;
		if (diffHours < 24) return `${diffHours}h ago`;
		if (diffDays < 7) return `${diffDays}d ago`;

		return d.toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
		});
	}

	function getStatusColor(status?: string) {
		if (!status) return 'text-surface-500';
		switch (status.toLowerCase()) {
			case 'delivered':
			case 'sent':
				return 'text-success-500';
			case 'failed':
			case 'undelivered':
				return 'text-error-500';
			case 'queued':
			case 'sending':
				return 'text-warning-500';
			default:
				return 'text-surface-500';
		}
	}

	// Helper to schedule error message cleanup with proper timeout tracking
	function scheduleErrorCleanup(messageSid: string, delayMs: number = 3000) {
		// Clear any existing timeout for this message
		const existingTimeout = errorTimeouts.get(messageSid);
		if (existingTimeout) {
			clearTimeout(existingTimeout);
		}

		// Schedule new timeout
		const timeoutId = setTimeout(() => {
			if (refreshState[messageSid]) {
				refreshState[messageSid].error = undefined;
			}
			errorTimeouts.delete(messageSid);
		}, delayMs);

		errorTimeouts.set(messageSid, timeoutId);
	}

	// Clean up old refresh states to prevent unbounded memory growth
	function cleanupOldRefreshStates() {
		const now = Date.now();
		const ONE_HOUR = 3600000; // 1 hour in milliseconds

		Object.keys(refreshState).forEach((messageSid) => {
			const state = refreshState[messageSid];
			// Remove entries that haven't been refreshed in over an hour
			if (state.lastRefreshed && now - state.lastRefreshed > ONE_HOUR) {
				delete refreshState[messageSid];
				// Also clean up any associated timeout
				const timeout = errorTimeouts.get(messageSid);
				if (timeout) {
					clearTimeout(timeout);
					errorTimeouts.delete(messageSid);
				}
			}
		});
	}

	async function refreshMessageStatus(messageSid: string) {
		// Check rate limit (1 minute cooldown)
		const now = Date.now();
		const lastRefresh = refreshState[messageSid]?.lastRefreshed || 0;
		const cooldownMs = 60000; // 1 minute

		if (now - lastRefresh < cooldownMs) {
			const remainingSeconds = Math.ceil((cooldownMs - (now - lastRefresh)) / 1000);
			refreshState[messageSid] = {
				loading: false,
				error: `Please wait ${remainingSeconds}s before refreshing again`
			};
			scheduleErrorCleanup(messageSid);
			return;
		}

		// Cancel any existing request for this message
		const existingController = abortControllers.get(messageSid);
		if (existingController) {
			existingController.abort();
		}

		// Create new AbortController for this request
		const controller = new AbortController();
		abortControllers.set(messageSid, controller);

		// Set loading state
		refreshState[messageSid] = { loading: true };

		try {
			const res = await fetch(
				`/api/integrations/twilio/messages/refresh-status?messageSid=${messageSid}`,
				{ method: 'POST', signal: controller.signal }
			);

			const data = await res.json();

			if (!res.ok) {
				if (res.status === 429) {
					refreshState[messageSid] = {
						loading: false,
						error: 'Rate limit exceeded. Please wait before refreshing again.'
					};
				} else {
					refreshState[messageSid] = {
						loading: false,
						error: data.message || 'Failed to refresh status'
					};
				}
				scheduleErrorCleanup(messageSid);
				return;
			}

			// Update the message in the list if status changed
			if (data.updated > 0 && data.updates && data.updates.length > 0) {
				const update = data.updates[0];
				const messageIndex = messages.findIndex((m) => m.messageSid === messageSid);
				if (messageIndex !== -1) {
					messages[messageIndex].status = update.newStatus;
				}
			}

			// Clear loading and set last refreshed time
			refreshState[messageSid] = {
				loading: false,
				lastRefreshed: now
			};

			// Clean up the AbortController
			abortControllers.delete(messageSid);
		} catch (err) {
			// Ignore AbortError (request was intentionally cancelled)
			if (err instanceof Error && err.name === 'AbortError') {
				return;
			}

			refreshState[messageSid] = {
				loading: false,
				error: err instanceof Error ? err.message : 'An error occurred'
			};
			scheduleErrorCleanup(messageSid);

			// Clean up the AbortController
			abortControllers.delete(messageSid);
		}
	}

	function canRefreshMessage(messageSid: string): boolean {
		const now = Date.now();
		const lastRefresh = refreshState[messageSid]?.lastRefreshed || 0;
		const cooldownMs = 60000; // 1 minute
		return now - lastRefresh >= cooldownMs;
	}
</script>

<svelte:head>
	<title>SMS Messages - QA Studio</title>
</svelte:head>

<div class="container mx-auto max-w-7xl px-4 py-8">
	<!-- Header -->
	<div class="mb-6">
		<div class="flex flex-wrap items-start justify-between gap-4">
			<div class="flex items-start gap-4">
				<div
					class="flex h-12 w-12 items-center justify-center rounded-container bg-primary-500/10"
				>
					<MessageSquare class="h-6 w-6 text-primary-500" />
				</div>
				<div class="flex-1">
					<h1 class="mb-2 text-4xl font-bold">SMS Messages</h1>
					<p class="text-lg text-surface-600-400">
						Send and receive SMS messages for testing and automation
					</p>
				</div>
			</div>
			<div class="flex gap-3">
				<button
					class="btn preset-outlined-surface-500"
					onclick={toggleAutoRefresh}
					class:preset-filled-primary-500={autoRefresh}
					class:preset-outlined-surface-500={!autoRefresh}
					aria-pressed={autoRefresh}
					aria-label={autoRefresh ? 'Disable auto-refresh' : 'Enable auto-refresh'}
				>
					<RefreshCw class="h-4 w-4 {autoRefresh ? 'animate-spin' : ''}" />
					{autoRefresh ? 'Auto-Refresh ON' : 'Auto-Refresh OFF'}
				</button>
				<a href="/settings/integrations/twilio" class="btn preset-outlined-surface-500">
					<Settings class="h-4 w-4" />
					Configure Twilio
				</a>
			</div>
		</div>
	</div>

	{#if loading}
		<div class="flex flex-col items-center gap-3 card p-6 text-center">
			<span class="inline-flex w-full max-w-xs justify-center"
				><QABar variant="bar" label="Loading" /></span
			>
			<p class="text-surface-600-400">Loading...</p>
		</div>
	{:else if !twilioEnabled}
		<!-- Not Configured -->
		<div class="card p-8 text-center">
			<AlertCircle class="mx-auto mb-4 h-12 w-12 text-warning-500" />
			<h2 class="mb-2 text-2xl font-bold">Twilio Not Configured</h2>
			<p class="mb-6 text-surface-600-400">
				You need to configure Twilio credentials before you can send or receive SMS
				messages.
			</p>
			<a href="/settings/integrations/twilio" class="btn preset-filled-primary-500">
				Configure Twilio Integration
			</a>
		</div>
	{:else}
		<!-- Main Content: Two Column Layout -->
		<div class="grid gap-6 lg:grid-cols-2">
			<!-- Left Column: Send SMS -->
			<div class="card p-6">
				<h2 class="mb-4 text-xl font-bold">Send SMS Message</h2>

				{#if twilioPhoneNumber}
					<div class="mb-4 rounded-container bg-primary-500/10 p-3">
						<p class="text-sm text-primary-600 dark:text-primary-400">
							<strong>From:</strong>
							{twilioPhoneNumber}
						</p>
					</div>
				{/if}

				<!-- Success Message -->
				{#if sendSuccess}
					<div
						class="mb-4 flex items-start gap-3 rounded-container bg-success-500/10 p-4"
					>
						<Check class="mt-0.5 h-5 w-5 text-success-500" />
						<div class="flex-1">
							<div class="text-sm text-success-600 dark:text-success-400">
								{sendSuccess}
							</div>
						</div>
					</div>
				{/if}

				<!-- Error Message -->
				{#if sendError}
					<div class="mb-4 flex items-start gap-3 rounded-container bg-error-500/10 p-4">
						<AlertCircle class="mt-0.5 h-5 w-5 text-error-500" />
						<div class="flex-1">
							<div class="text-sm text-error-600 dark:text-error-400">
								{sendError}
							</div>
						</div>
					</div>
				{/if}

				<form onsubmit={handleSendSms} class="space-y-4">
					<!-- Recipient Number -->
					<div>
						<label for="recipient" class="mb-1 block text-sm font-medium">
							To (Recipient)
							<span class="text-error-500">*</span>
						</label>
						<input
							id="recipient"
							type="tel"
							bind:value={recipientNumber}
							placeholder="+15551234567"
							class="input w-full"
							required
							disabled={sending}
						/>
						<p class="mt-1 text-xs text-surface-500">
							Must be in E.164 format (e.g., +15551234567)
						</p>
					</div>

					<!-- Message Body -->
					<div>
						<label for="message" class="mb-1 block text-sm font-medium">
							Message
							<span class="text-error-500">*</span>
						</label>
						<textarea
							id="message"
							bind:value={messageBody}
							placeholder="Enter your message here..."
							rows="5"
							class="textarea w-full"
							maxlength="1600"
							required
							disabled={sending}></textarea>
						<div class="mt-1 flex justify-between text-xs text-surface-500">
							<span>Max 1600 characters for SMS</span>
							<span>{messageBody.length} / 1600</span>
						</div>
					</div>

					<!-- Send Button -->
					<button
						type="submit"
						class="btn w-full preset-filled-primary-500"
						disabled={sending}
					>
						{#if sending}
							<span class="mr-2 inline-flex"
								><QALoader label="Sending" width={16} /></span
							>
							Sending...
						{:else}
							<Send class="mr-2 h-4 w-4" />
							Send SMS
						{/if}
					</button>
				</form>
			</div>

			<!-- Right Column: Recent Messages Preview -->
			<div class="card p-6">
				<div class="mb-4 flex items-center justify-between">
					<h2 class="text-xl font-bold">Recent Messages</h2>
					<button
						class="btn preset-outlined-surface-500 btn-sm"
						onclick={loadMessages}
						disabled={loadingMessages}
					>
						<RefreshCw class="h-4 w-4 {loadingMessages ? 'animate-spin' : ''}" />
					</button>
				</div>

				{#if loadError}
					<div class="mb-4 flex items-start gap-3 rounded-container bg-error-500/10 p-4">
						<AlertCircle class="mt-0.5 h-5 w-5 text-error-500" />
						<div class="flex-1">
							<div class="text-sm text-error-600 dark:text-error-400">
								{loadError}
							</div>
						</div>
					</div>
				{/if}

				{#if loadingMessages && messages.length === 0}
					<div class="py-8 text-center text-surface-600-400">
						<span class="mx-auto mb-2 inline-flex"
							><QALoader label="Loading messages" width={32} /></span
						>
						<p>Loading messages...</p>
					</div>
				{:else if messages.length === 0}
					<div class="py-8 text-center text-surface-600-400">
						<MessageSquare class="mx-auto mb-2 h-8 w-8" />
						<p>No messages yet</p>
						<p class="text-sm">Send your first SMS to get started</p>
					</div>
				{:else}
					<div class="space-y-2">
						{#each messages.slice(0, 5) as message}
							<div
								class="rounded-container border border-surface-200-800 bg-surface-50-950 p-3 transition-all hover:border-primary-500/30"
							>
								<div class="mb-2 flex items-start justify-between">
									<div class="flex items-center gap-2">
										{#if message.direction === 'OUTBOUND'}
											<ArrowUpRight class="h-4 w-4 text-primary-500" />
											<span class="text-xs font-medium text-primary-500"
												>Sent</span
											>
										{:else}
											<ArrowDownLeft class="h-4 w-4 text-success-500" />
											<span class="text-xs font-medium text-success-500"
												>Received</span
											>
										{/if}
										{#if message.status}
											<span class="text-xs {getStatusColor(message.status)}">
												({message.status})
											</span>
										{/if}
										{#if message.direction === 'OUTBOUND'}
											<button
												class="preset-ghost btn p-1 btn-sm"
												onclick={() =>
													refreshMessageStatus(message.messageSid)}
												disabled={refreshState[message.messageSid]
													?.loading ||
													!canRefreshMessage(message.messageSid)}
												title={canRefreshMessage(message.messageSid)
													? 'Refresh status'
													: 'Please wait before refreshing'}
												aria-label={refreshState[message.messageSid]
													?.loading
													? 'Refreshing message status'
													: canRefreshMessage(message.messageSid)
														? 'Refresh message status from Twilio'
														: 'Cannot refresh yet, please wait'}
											>
												<RefreshCw
													class="h-3 w-3 {refreshState[message.messageSid]
														?.loading
														? 'animate-spin'
														: ''}"
												/>
											</button>
										{/if}
									</div>
									<div class="flex items-center gap-1 text-xs text-surface-500">
										<Clock class="h-3 w-3" />
										{formatDate(message.createdAt)}
									</div>
								</div>

								{#if refreshState[message.messageSid]?.error}
									<p class="mb-2 text-xs text-error-500">
										{refreshState[message.messageSid].error}
									</p>
								{/if}

								<div class="mb-1 text-sm">
									<span class="font-medium">
										{message.direction === 'OUTBOUND' ? 'To:' : 'From:'}
									</span>
									<span class="text-surface-600-400">
										{message.direction === 'OUTBOUND'
											? message.to
											: message.from}
									</span>
								</div>

								{#if message.body}
									<p class="line-clamp-2 text-sm text-surface-700-300">
										{message.body}
									</p>
								{/if}

								{#if message.errorMessage}
									<p class="mt-2 text-xs text-error-500">
										Error: {message.errorMessage}
									</p>
								{/if}
							</div>
						{/each}

						{#if messages.length > 5}
							<p class="pt-2 text-center text-xs text-surface-500">
								Showing {Math.min(5, messages.length)} of {messages.length} messages
							</p>
						{/if}
					</div>
				{/if}
			</div>
		</div>

		<!-- Full Message History -->
		{#if messages.length > 0}
			<div class="mt-6 card p-6">
				<h2 class="mb-4 text-xl font-bold">Message History</h2>

				<div class="overflow-x-auto">
					<table class="w-full">
						<thead class="border-b border-surface-200-800">
							<tr class="text-left text-sm text-surface-600-400">
								<th class="pb-3 font-medium">Direction</th>
								<th class="pb-3 font-medium">From / To</th>
								<th class="pb-3 font-medium">Message</th>
								<th class="pb-3 font-medium">Status</th>
								<th class="pb-3 font-medium">Time</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-surface-200-800">
							{#each messages as message}
								<tr class="group hover:bg-surface-100-900/50">
									<td class="py-3">
										<div class="flex items-center gap-2">
											{#if message.direction === 'OUTBOUND'}
												<ArrowUpRight class="h-4 w-4 text-primary-500" />
												<span class="text-sm text-primary-500">Sent</span>
											{:else}
												<ArrowDownLeft class="h-4 w-4 text-success-500" />
												<span class="text-sm text-success-500"
													>Received</span
												>
											{/if}
										</div>
									</td>
									<td class="py-3">
										<div class="text-sm">
											<div class="font-medium">
												{message.direction === 'OUTBOUND'
													? message.to
													: message.from}
											</div>
											<div class="text-xs text-surface-500">
												{message.direction === 'OUTBOUND'
													? `From: ${message.from}`
													: `To: ${message.to}`}
											</div>
										</div>
									</td>
									<td class="max-w-md py-3">
										{#if message.body}
											<p class="line-clamp-2 text-sm">
												{message.body}
											</p>
										{:else}
											<span class="text-sm text-surface-500 italic"
												>No message body</span
											>
										{/if}
										{#if message.errorMessage}
											<p class="mt-1 text-xs text-error-500">
												Error: {message.errorMessage}
											</p>
										{/if}
									</td>
									<td class="py-3">
										<div class="flex items-center gap-2">
											{#if message.status}
												<span
													class="inline-block rounded-full px-2 py-1 text-xs font-medium {getStatusColor(
														message.status
													)}"
												>
													{message.status}
												</span>
											{:else}
												<span class="text-sm text-surface-500">-</span>
											{/if}

											{#if message.direction === 'OUTBOUND'}
												<button
													class="preset-ghost btn opacity-0 transition-opacity btn-sm group-hover:opacity-100"
													onclick={() =>
														refreshMessageStatus(message.messageSid)}
													disabled={refreshState[message.messageSid]
														?.loading ||
														!canRefreshMessage(message.messageSid)}
													title={canRefreshMessage(message.messageSid)
														? 'Refresh status from Twilio'
														: 'Please wait before refreshing again'}
													aria-label={refreshState[message.messageSid]
														?.loading
														? 'Refreshing message status'
														: canRefreshMessage(message.messageSid)
															? 'Refresh message status from Twilio'
															: 'Cannot refresh yet, please wait'}
												>
													<RefreshCw
														class="h-3 w-3 {refreshState[
															message.messageSid
														]?.loading
															? 'animate-spin'
															: ''}"
													/>
												</button>
											{/if}
										</div>

										{#if refreshState[message.messageSid]?.error}
											<p class="mt-1 text-xs text-error-500">
												{refreshState[message.messageSid].error}
											</p>
										{/if}
									</td>
									<td class="py-3">
										<div class="text-sm text-surface-600-400">
											{formatDate(message.createdAt)}
										</div>
										<div class="text-xs text-surface-500">
											{new Date(message.createdAt).toLocaleTimeString()}
										</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</div>
		{/if}
	{/if}
</div>
