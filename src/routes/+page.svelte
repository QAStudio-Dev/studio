<script lang="ts">
	import { onMount } from 'svelte';
	import { Calendar, ArrowRight } from '@lucide/svelte';
	import { JsonLd } from 'svelte-meta-tags';
	import { SITE_URL } from '$lib/site';

	let { data } = $props();
	let { posts } = $derived(data);

	let mounted = $state(false);

	onMount(() => {
		mounted = true;
	});

	function formatDate(date: string) {
		return new Date(date).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		});
	}

	// Generate a consistent gradient based on a string (same as blog page)
	function getGradientForPost(seed: string): string {
		let hash1 = 0;
		let hash2 = 0;
		for (let i = 0; i < seed.length; i++) {
			hash1 = seed.charCodeAt(i) + ((hash1 << 5) - hash1);
			hash2 = seed.charCodeAt(i) + ((hash2 << 3) + hash2);
		}

		const directions = [
			'bg-gradient-to-br',
			'bg-gradient-to-tr',
			'bg-gradient-to-bl',
			'bg-gradient-to-tl',
			'bg-gradient-to-r',
			'bg-gradient-to-l',
			'bg-gradient-to-b',
			'bg-gradient-to-t'
		];

		const colorCombos = [
			'from-primary-500 to-secondary-500',
			'from-primary-600 to-secondary-600',
			'from-primary-500 via-secondary-500 to-tertiary-500',
			'from-secondary-600 to-primary-500',
			'from-tertiary-500 to-success-500',
			'from-success-500 to-tertiary-600',
			'from-tertiary-600 to-primary-500',
			'from-success-600 to-primary-400',
			'from-warning-500 to-error-500',
			'from-error-500 to-warning-600',
			'from-warning-600 to-primary-500',
			'from-primary-500 to-warning-500',
			'from-secondary-500 to-tertiary-500',
			'from-secondary-600 to-tertiary-600',
			'from-tertiary-500 to-secondary-600',
			'from-primary-500 to-tertiary-500',
			'from-success-500 to-secondary-500',
			'from-tertiary-600 to-warning-500',
			'from-primary-400 to-success-500',
			'from-secondary-500 via-primary-500 to-success-500'
		];

		const directionIndex = Math.abs(hash1) % directions.length;
		const colorIndex = Math.abs(hash2) % colorCombos.length;

		return `${directions[directionIndex]} ${colorCombos[colorIndex]}`;
	}

	const site = SITE_URL;
</script>

<JsonLd
	schema={[
		{
			'@type': 'Organization',
			'@id': `${site}/#organization`,
			name: 'QA Studio',
			url: site,
			logo: `${site}/android-chrome-512x512.png`,
			sameAs: [
				'https://github.com/QAStudio-Dev/studio',
				'https://www.linkedin.com/company/qa-studio-dev',
				'https://discord.gg/rw3UfdB9pN'
			]
		},
		{
			'@type': 'WebSite',
			'@id': `${site}/#website`,
			name: 'QA Studio',
			url: site,
			publisher: { '@id': `${site}/#organization` }
		},
		{
			'@type': 'SoftwareApplication',
			name: 'QA Studio',
			url: site,
			applicationCategory: 'DeveloperApplication',
			operatingSystem: 'Web, Linux, macOS, Windows (self-hosted via Docker)',
			description:
				'Open source test management and automated test reporting platform with Playwright integration, test case management, test runs, and AI-powered failure analysis.',
			license: 'https://www.gnu.org/licenses/agpl-3.0.html',
			offers: [
				{ '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'USD' },
				{ '@type': 'Offer', name: 'Self-Hosted', price: '0', priceCurrency: 'USD' },
				{
					'@type': 'Offer',
					name: 'Pro',
					price: '10',
					priceCurrency: 'USD',
					priceSpecification: {
						'@type': 'UnitPriceSpecification',
						price: '10',
						priceCurrency: 'USD',
						unitText: 'user/month'
					}
				}
			],
			publisher: { '@id': `${site}/#organization` }
		}
	]}
/>

<!-- Hero Section with Animated Background -->
<div
	class="relative min-h-[min(90vh,52rem)] overflow-hidden bg-gradient-to-br from-primary-500 via-primary-600 to-secondary-600 2xl:min-h-[min(72vh,44rem)]"
>
	<!-- Animated Background Grid -->
	<div class="absolute inset-0 opacity-20">
		<div
			class="absolute inset-0"
			style="background-image: linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px); background-size: 50px 50px;"
		></div>
	</div>

	<!-- Floating Shapes -->
	<div class="absolute inset-0 overflow-hidden">
		<div
			class="animate-float absolute top-20 left-1/4 h-48 w-48 rounded-full bg-white/5 blur-3xl md:h-64 md:w-64 2xl:h-56 2xl:w-56"
		></div>
		<div
			class="animate-float-delayed absolute right-1/4 bottom-20 h-64 w-64 rounded-full bg-white/5 blur-3xl md:h-80 md:w-80 2xl:h-72 2xl:w-72"
		></div>
		<div
			class="animate-float-slow absolute top-1/2 left-1/2 h-56 w-56 rounded-full bg-white/5 blur-3xl md:h-80 md:w-80 2xl:h-64 2xl:w-64"
		></div>
	</div>

	<!-- Hero Content — extra bottom padding keeps white-text pills clear of the wave -->
	<div
		class="relative z-10 container mx-auto px-4 pt-16 pb-28 sm:pt-20 sm:pb-32 lg:pt-24 lg:pb-36 2xl:pt-20 2xl:pb-32"
	>
		<div class="mx-auto max-w-4xl text-center 2xl:max-w-3xl">
			<!-- Launch announcement badge -->
			<a
				href="/blog/introducing-qa-studio-review"
				class="mb-8 inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-white/40 bg-black/25 px-4 py-2 backdrop-blur-sm transition-all hover:bg-black/35 {mounted
					? 'animate-fade-in-down'
					: 'opacity-0'}"
			>
				<svg
					class="h-4 w-4 shrink-0 animate-pulse text-white"
					fill="currentColor"
					viewBox="0 0 20 20"
					aria-hidden="true"
				>
					<path
						fill-rule="evenodd"
						d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
						clip-rule="evenodd"
					/>
				</svg>
				<span class="text-left text-sm font-medium text-white">
					<span class="font-semibold">New: QA Studio Review</span>
					<span class="text-white/85">
						— open-source PR review. Your agent. Your keys.</span
					>
				</span>
			</a>

			<!-- Main Headline with Gradient -->
			<h1
				class="mb-6 text-4xl leading-tight font-black text-white sm:text-5xl md:text-6xl lg:text-7xl {mounted
					? 'animate-fade-in-up'
					: 'opacity-0'}"
			>
				Test Management
				<br />
				<span class="bg-gradient-to-r from-white to-white/85 bg-clip-text text-transparent"
					>Without the BS</span
				>
			</h1>

			<!-- Subheading -->
			<p
				class="mb-10 text-lg leading-relaxed text-white/90 sm:text-xl lg:mb-12 {mounted
					? 'animate-fade-in-up animation-delay-100'
					: 'opacity-0'}"
			>
				<strong class="text-white">Open source test management platform.</strong>
				<br />
				Built for modern QA teams. No vendor lock-in.
			</p>

			<!-- CTA Buttons -->
			<div
				class="mb-12 flex flex-col items-center justify-center gap-4 sm:mb-14 sm:flex-row lg:mb-16 {mounted
					? 'animate-fade-in-up animation-delay-200'
					: 'opacity-0'}"
			>
				<a
					href="/projects/new"
					class="group relative overflow-hidden rounded-base bg-white px-8 py-4 font-bold text-primary-600 shadow-2xl transition-all hover:scale-105 hover:shadow-white/20"
				>
					<span class="relative z-10">Start Building Now</span>
					<div
						class="absolute inset-0 -z-0 bg-gradient-to-r from-white/90 to-white opacity-0 transition-opacity group-hover:opacity-100"
					></div>
				</a>
				<a
					href="/docs"
					class="group rounded-base border-2 border-white/40 bg-black/10 px-8 py-4 font-bold text-white backdrop-blur-sm transition-all hover:border-white hover:bg-white/15"
				>
					<span class="flex items-center gap-2">
						Explore API
						<svg
							class="h-5 w-5 transition-transform group-hover:translate-x-1"
							fill="none"
							stroke="currentColor"
							viewBox="0 0 24 24"
						>
							<path
								stroke-linecap="round"
								stroke-linejoin="round"
								stroke-width="2"
								d="M13 7l5 5m0 0l-5 5m5-5H6"
							/>
						</svg>
					</span>
				</a>
			</div>

			<!-- Feature Pills — opaque enough to stay readable if they near the wave -->
			<div
				class="flex flex-wrap justify-center gap-3 {mounted
					? 'animate-fade-in animation-delay-300'
					: 'opacity-0'}"
			>
				{#each ['Free to Start', 'Self-Host Option', 'Open Source', 'AI-Powered'] as feature}
					<span
						class="rounded-full border border-white/40 bg-black/25 px-4 py-2 text-sm font-medium text-white shadow-sm backdrop-blur-sm transition-all hover:bg-black/35"
					>
						✓ {feature}
					</span>
				{/each}
			</div>
		</div>
	</div>

	<!-- Wave Divider — two tiled periods scroll slowly for a seamless loop -->
	<div
		class="hero-wave pointer-events-none absolute right-0 bottom-0 left-0 overflow-hidden"
		aria-hidden="true"
	>
		<svg
			class="hero-wave__svg block h-[4.5rem] w-[200%] sm:h-24 lg:h-[7.5rem]"
			viewBox="0 0 2880 120"
			preserveAspectRatio="none"
			xmlns="http://www.w3.org/2000/svg"
		>
			<!-- Period edges meet at y=56 so the -50% translate loops without a jump -->
			<path
				d="M0,56C160,72 320,92 480,84C640,76 800,44 960,48C1120,52 1280,72 1440,56C1600,72 1760,92 1920,84C2080,76 2240,44 2400,48C2560,52 2720,72 2880,56L2880,120L0,120Z"
				fill="var(--color-surface-50)"
				class="dark:fill-[var(--color-surface-950)]"
			/>
		</svg>
	</div>
</div>

<!-- Stats Section -->
<div class="bg-surface-50 py-12 lg:py-16 dark:bg-surface-950">
	<div class="container mx-auto px-4">
		<div class="mx-auto grid max-w-4xl grid-cols-2 gap-6 md:grid-cols-4 md:gap-8">
			{#each [{ value: '<5min', label: 'Setup Time' }, { value: '1 Free', label: 'Project' }, { value: '100%', label: 'Open Source' }, { value: 'AI', label: 'Diagnostics' }] as stat}
				<div class="text-center">
					<div
						class="mb-2 text-3xl font-black text-primary-600 sm:text-4xl dark:text-primary-400"
					>
						{stat.value}
					</div>
					<div class="text-sm font-medium text-surface-700 dark:text-surface-300">
						{stat.label}
					</div>
				</div>
			{/each}
		</div>
	</div>
</div>

<!-- Features Section with Bento Grid -->
<div class="container mx-auto px-4 py-16 lg:py-20">
	<div class="mb-12 text-center lg:mb-16">
		<h2 class="mb-4 text-3xl font-black sm:text-4xl lg:text-5xl">
			Everything You Need.<br /><span class="text-primary-600 dark:text-primary-400"
				>Nothing You Don't.</span
			>
		</h2>
		<p class="mx-auto max-w-2xl text-lg text-surface-600 dark:text-surface-400">
			We stripped away the bloat and built exactly what QA teams need. No training required.
		</p>
	</div>

	<!-- Bento Grid -->
	<div
		class="mx-auto grid max-w-6xl grid-cols-1 gap-4 md:auto-rows-fr md:grid-cols-2 lg:grid-cols-3"
	>
		<!-- Large Feature 1 - Open Source -->
		<div
			class="group relative overflow-hidden card p-8 transition-all hover:-translate-y-1 hover:shadow-2xl md:col-span-2 lg:row-span-2"
		>
			<div
				class="absolute top-0 right-0 h-32 w-32 rounded-full bg-success-500/10 blur-3xl transition-all group-hover:scale-150"
			></div>
			<div class="relative">
				<div
					class="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-success-500/10"
				>
					<svg
						class="h-8 w-8 text-success-500"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
						/>
					</svg>
				</div>
				<h3 class="mb-3 text-2xl font-bold">Truly Open Source</h3>
				<p class="mb-6 text-surface-600 dark:text-surface-400">
					<strong class="text-surface-900 dark:text-surface-100"
						>No vendor lock-in. No proprietary formats. No artificial limits.</strong
					>
					<br /><br />
					Licensed under AGPL-3.0, QA Studio is completely open source and free to use. Fork
					it, customize it, self-host it. If you run a modified version as a service, you share
					your improvements back. The code belongs to the community, and you have full control
					over your testing data and infrastructure.
				</p>
				<div class="flex flex-wrap gap-2">
					<span
						class="rounded-full bg-success-500/10 px-3 py-1 text-xs font-medium text-success-600 dark:text-success-400"
						>AGPL-3.0 License</span
					>
					<span
						class="rounded-full bg-success-500/10 px-3 py-1 text-xs font-medium text-success-600 dark:text-success-400"
						>Self-Hostable</span
					>
					<span
						class="rounded-full bg-success-500/10 px-3 py-1 text-xs font-medium text-success-600 dark:text-success-400"
						>Community Driven</span
					>
				</div>
			</div>
		</div>

		<!-- NEW Feature - TOTP Authenticator Tokens -->
		<div
			class="group relative overflow-hidden card p-6 transition-all hover:-translate-y-1 hover:shadow-xl"
		>
			<div
				class="absolute top-0 right-0 h-24 w-24 rounded-full bg-tertiary-500/10 blur-2xl"
			></div>
			<div class="relative">
				<div
					class="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-tertiary-500/10"
				>
					<svg
						class="h-6 w-6 text-tertiary-500"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
						/>
					</svg>
				</div>
				<h3 class="mb-2 text-lg font-bold">2FA Testing</h3>
				<p class="text-sm text-surface-600 dark:text-surface-400">
					Team-shared TOTP tokens for testing 2FA flows. Generate codes via API for
					Playwright tests.
				</p>
			</div>
		</div>

		<!-- NEW Feature - SMS Integration -->
		<div
			class="group relative overflow-hidden card p-6 transition-all hover:-translate-y-1 hover:shadow-xl"
		>
			<div
				class="absolute top-0 right-0 h-24 w-24 rounded-full bg-success-500/10 blur-2xl"
			></div>
			<div class="relative">
				<div
					class="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-success-500/10"
				>
					<svg
						class="h-6 w-6 text-success-500"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
						/>
					</svg>
				</div>
				<h3 class="mb-2 text-lg font-bold">SMS Testing</h3>
				<p class="text-sm text-surface-600 dark:text-surface-400">
					Send and receive SMS via Twilio integration. Test verification codes and
					notifications end-to-end.
				</p>
			</div>
		</div>

		<!-- Feature 2 - Performance -->
		<div
			class="group relative overflow-hidden card p-6 transition-all hover:-translate-y-1 hover:shadow-xl"
		>
			<div
				class="absolute top-0 right-0 h-24 w-24 rounded-full bg-primary-500/10 blur-2xl"
			></div>
			<div class="relative">
				<div
					class="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-500/10"
				>
					<svg
						class="h-6 w-6 text-primary-500"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M13 10V3L4 14h7v7l9-11h-7z"
						/>
					</svg>
				</div>
				<h3 class="mb-2 text-lg font-bold">Lightning Fast</h3>
				<p class="text-sm text-surface-600 dark:text-surface-400">
					No sluggish UI. Instant page loads. Built on modern tech that actually performs.
				</p>
			</div>
		</div>

		<!-- Feature 3 - API First -->
		<div
			class="group relative overflow-hidden card p-6 transition-all hover:-translate-y-1 hover:shadow-xl"
		>
			<div
				class="absolute top-0 right-0 h-24 w-24 rounded-full bg-secondary-500/10 blur-2xl"
			></div>
			<div class="relative">
				<div
					class="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary-500/10"
				>
					<svg
						class="h-6 w-6 text-secondary-500"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
						/>
					</svg>
				</div>
				<h3 class="mb-2 text-lg font-bold">API First</h3>
				<p class="text-sm text-surface-600 dark:text-surface-400">
					Every feature available via REST API. Build custom integrations in minutes.
				</p>
			</div>
		</div>

		<!-- Feature 4 -->
		<div
			class="group relative overflow-hidden card p-6 transition-all hover:-translate-y-1 hover:shadow-xl"
		>
			<div
				class="absolute top-0 right-0 h-24 w-24 rounded-full bg-warning-500/10 blur-2xl"
			></div>
			<div class="relative">
				<div
					class="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-warning-500/10"
				>
					<svg
						class="h-6 w-6 text-warning-500"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
						/>
					</svg>
				</div>
				<h3 class="mb-2 text-lg font-bold">Rich Media</h3>
				<p class="text-sm text-surface-600 dark:text-surface-400">
					Screenshots, videos, logs - attach everything. Debug faster.
				</p>
			</div>
		</div>

		<!-- Feature 5 - AI Analysis -->
		<div
			class="group relative overflow-hidden card p-6 transition-all hover:-translate-y-1 hover:shadow-xl md:col-span-2 lg:col-span-1"
		>
			<div
				class="absolute top-0 right-0 h-24 w-24 rounded-full bg-primary-500/10 blur-2xl"
			></div>
			<div class="relative">
				<div
					class="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-500/10"
				>
					<svg
						class="h-6 w-6 text-primary-500"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
						/>
					</svg>
				</div>
				<h3 class="mb-2 text-lg font-bold">AI Trace Analysis</h3>
				<p class="text-sm text-surface-600 dark:text-surface-400">
					AI-powered analysis of test failures with actionable fix suggestions and code
					snippets. 10 free analyses per month.
				</p>
			</div>
		</div>

		<!-- Feature 6 - Analytics -->
		<div
			class="group relative overflow-hidden card p-6 transition-all hover:-translate-y-1 hover:shadow-xl md:col-span-2"
		>
			<div
				class="absolute top-0 right-0 h-32 w-32 rounded-full bg-tertiary-500/10 blur-3xl"
			></div>
			<div class="relative">
				<div
					class="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-tertiary-500/10"
				>
					<svg
						class="h-6 w-6 text-tertiary-500"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
						/>
					</svg>
				</div>
				<h3 class="mb-2 text-lg font-bold">Real-Time Analytics</h3>
				<p class="text-surface-600 dark:text-surface-400">
					Track pass rates, trends, and bottlenecks. Make data-driven decisions about
					quality.
				</p>
			</div>
		</div>
	</div>
</div>

<!-- Social Proof / Why Choose -->
<div
	class="bg-gradient-to-br from-primary-50 to-secondary-50 py-16 lg:py-20 dark:from-surface-900 dark:to-surface-950"
>
	<div class="container mx-auto px-4">
		<div class="mx-auto max-w-4xl text-center">
			<h2 class="mb-6 text-3xl font-black lg:text-4xl">Flexible for Every Team</h2>
			<p class="mb-12 text-lg text-surface-600 dark:text-surface-400">
				Start free, self-host for full control, or upgrade for enterprise features.
			</p>

			<div class="grid gap-6 md:grid-cols-3">
				{#each [{ title: 'Free Tier', desc: 'Start with one project, unlimited test cases, and 10 AI analyses per month. Perfect for trying us out. Attachments retained for 7 days.' }, { title: 'Self-Hosted', desc: 'Deploy on your infrastructure. Unlimited everything including AI features. Your data, your rules.' }, { title: 'Pro Plan ($10/mo)', desc: 'Unlimited projects, team collaboration, unlimited AI trace analysis, priority support, and 30-day attachment retention.' }] as reason}
					<div class="card p-6 text-left">
						<h3 class="mb-2 text-xl font-bold text-primary-600 dark:text-primary-400">
							{reason.title}
						</h3>
						<p class="text-surface-600 dark:text-surface-400">{reason.desc}</p>
					</div>
				{/each}
			</div>
		</div>
	</div>
</div>

<!-- Final CTA -->
<div class="container mx-auto px-4 py-16 lg:py-20">
	<div class="mx-auto max-w-4xl overflow-hidden card border-2 border-primary-500/20">
		<div
			class="relative bg-gradient-to-br from-primary-500 to-secondary-600 p-8 text-center text-white sm:p-10 lg:p-12"
		>
			<div
				class="absolute inset-0 opacity-10"
				style="background-image: linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px); background-size: 30px 30px;"
			></div>
			<div class="relative">
				<h2 class="mb-4 text-3xl font-black sm:text-4xl">
					Ready to Ship Quality Software?
				</h2>
				<p class="mb-8 text-lg text-white/90 sm:text-xl">
					Join QA teams who stopped wasting time on complex tools and started shipping.
				</p>
				<div class="flex flex-col justify-center gap-4 sm:flex-row">
					<a
						href="/projects/new"
						class="rounded-base bg-white px-8 py-4 font-bold text-primary-600 shadow-xl transition-all hover:scale-105 hover:shadow-white/20"
					>
						Start Your First Project
					</a>
					<a
						href="/docs"
						class="rounded-base border-2 border-white/30 px-8 py-4 font-bold text-white backdrop-blur-sm transition-all hover:bg-white/10"
					>
						Read the Docs
					</a>
				</div>
			</div>
		</div>
	</div>
</div>

<!-- Latest Blog Posts Section -->
{#if posts && posts.length > 0}
	<div class="container mx-auto max-w-6xl px-4 py-16 lg:py-20">
		<div class="mb-12 flex items-end justify-between">
			<div>
				<h2 class="mb-2 text-3xl font-black sm:text-4xl">Latest from the Blog</h2>
				<p class="text-lg text-surface-600-400">
					Insights, guides, and updates from the QA Studio team
				</p>
			</div>
			<a
				href="/blog"
				class="group hidden items-center gap-2 text-primary-500 transition-all hover:gap-3 md:flex"
			>
				<span class="font-medium">View all posts</span>
				<ArrowRight class="h-5 w-5 transition-transform group-hover:translate-x-1" />
			</a>
		</div>

		<div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
			{#each posts as post}
				<a
					href="/blog/{post.slug}"
					class="group overflow-hidden card transition-all hover:-translate-y-1 hover:shadow-xl"
				>
					<!-- Cover Image or Gradient -->
					{#if post.cover}
						<div class="aspect-video overflow-hidden bg-surface-200-800">
							<img
								src={post.cover}
								alt={post.title}
								width="640"
								height="360"
								loading="lazy"
								decoding="async"
								class="h-full w-full object-cover transition-transform group-hover:scale-105"
							/>
						</div>
					{:else}
						<div
							class="aspect-video {getGradientForPost(post.slug || post.date)}"
						></div>
					{/if}

					<!-- Content -->
					<div class="p-6">
						<!-- Category Badge -->
						{#if post.category}
							<span
								class="mb-3 inline-block rounded-full bg-primary-500/10 px-3 py-1 text-xs font-medium text-primary-500"
							>
								{post.category}
							</span>
						{/if}

						<!-- Title -->
						<h3
							class="mb-2 text-xl font-bold transition-colors group-hover:text-primary-500"
						>
							{post.title}
						</h3>

						<!-- Description -->
						{#if post.description}
							<p class="mb-4 line-clamp-2 text-sm text-surface-600-400">
								{post.description}
							</p>
						{/if}

						<!-- Date -->
						<div class="flex items-center gap-2 text-xs text-surface-600-400">
							<Calendar class="h-3.5 w-3.5" />
							<span>{formatDate(post.date)}</span>
						</div>
					</div>
				</a>
			{/each}
		</div>

		<!-- View All Link (Mobile) -->
		<div class="mt-8 text-center md:hidden">
			<a
				href="/blog"
				class="group inline-flex items-center gap-2 text-primary-500 transition-all hover:gap-3"
			>
				<span class="font-medium">View all posts</span>
				<ArrowRight class="h-5 w-5 transition-transform group-hover:translate-x-1" />
			</a>
		</div>
	</div>
{/if}

<style>
	@keyframes float {
		0%,
		100% {
			transform: translateY(0px);
		}
		50% {
			transform: translateY(-20px);
		}
	}

	@keyframes float-delayed {
		0%,
		100% {
			transform: translateY(0px);
		}
		50% {
			transform: translateY(-30px);
		}
	}

	@keyframes float-slow {
		0%,
		100% {
			transform: translateY(0px);
		}
		50% {
			transform: translateY(-15px);
		}
	}

	@keyframes fade-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes fade-in-up {
		from {
			opacity: 0;
			transform: translateY(20px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes fade-in-down {
		from {
			opacity: 0;
			transform: translateY(-20px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.animate-float {
		animation: float 6s ease-in-out infinite;
	}

	.animate-float-delayed {
		animation: float-delayed 8s ease-in-out infinite;
	}

	.animate-float-slow {
		animation: float-slow 10s ease-in-out infinite;
	}

	.animate-fade-in {
		animation: fade-in 0.8s ease-out forwards;
	}

	.animate-fade-in-up {
		animation: fade-in-up 0.8s ease-out forwards;
	}

	.animate-fade-in-down {
		animation: fade-in-down 0.8s ease-out forwards;
	}

	.animation-delay-100 {
		animation-delay: 0.1s;
	}

	.animation-delay-150 {
		animation-delay: 0.15s;
	}

	.animation-delay-200 {
		animation-delay: 0.2s;
	}

	.animation-delay-300 {
		animation-delay: 0.3s;
	}

	.hero-wave__svg {
		animation:
			hero-wave-drift 12s linear infinite,
			hero-wave-bob 6s ease-in-out infinite;
		will-change: transform;
	}

	@keyframes hero-wave-drift {
		from {
			transform: translate3d(0, 0, 0);
		}
		to {
			transform: translate3d(-50%, 0, 0);
		}
	}

	@keyframes hero-wave-bob {
		0%,
		100% {
			translate: 0 0;
		}
		50% {
			translate: 0 6px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hero-wave__svg {
			animation: none;
		}
	}
</style>
