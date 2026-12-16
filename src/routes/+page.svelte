<script lang="ts">
	import { onMount } from 'svelte';
	import { Calendar, ArrowRight } from '@lucide/svelte';
	import { JsonLd } from 'svelte-meta-tags';
	import { SITE_URL } from '$lib/site';
	import QaLogo from '$lib/components/QaLogo.svelte';

	let { data } = $props();
	let { posts } = $derived(data);

	let mounted = $state(false);

	onMount(() => {
		mounted = true;
	});

	const previewRows = [
		{ name: 'Checkout · guest cart recovers after refresh', status: 'passed', detail: '42s' },
		{ name: 'Auth · TOTP challenge on staging admin', status: 'failed', detail: 'timeout' },
		{ name: 'Billing · invoice PDF downloads', status: 'review', detail: 'flaky' },
		{ name: 'API · run results webhook payload', status: 'passed', detail: '18s' }
	] as const;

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

<!-- Hero Section -->
<section class="home-hero qa-page relative overflow-hidden" aria-labelledby="home-hero-title">
	<div class="home-hero__atmosphere" aria-hidden="true"></div>
	<div class="home-hero__grid" aria-hidden="true"></div>

	<div class="qa-wrap relative z-10 pt-14 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24">
		<div
			class="grid items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14 xl:gap-16"
		>
			<div class="min-w-0">
				<p
					class="home-hero__brand flex items-center gap-3 {mounted
						? 'animate-fade-in-up'
						: 'opacity-0'}"
				>
					<QaLogo class="home-hero__mark" width={112} height={68} />
					<span class="home-hero__wordmark">QA Studio</span>
				</p>

				<h1
					id="home-hero-title"
					class="qa-title mb-5 max-w-[14ch] {mounted
						? 'animate-fade-in-up animation-delay-100'
						: 'opacity-0'}"
				>
					Test management without the BS
				</h1>

				<p
					class="qa-lead mb-8 max-w-[36ch] {mounted
						? 'animate-fade-in-up animation-delay-150'
						: 'opacity-0'}"
				>
					Organize cases, track automated runs, and investigate failures in one
					open-source platform — no vendor lock-in.
				</p>

				<div
					class="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap {mounted
						? 'animate-fade-in-up animation-delay-200'
						: 'opacity-0'}"
				>
					<a href="/projects/new" class="qa-primary btn">Start building now</a>
					<a href="/docs" class="qa-secondary btn">Explore API</a>
				</div>

				<p
					class="text-sm text-qa-copy {mounted
						? 'animate-fade-in animation-delay-300'
						: 'opacity-0'}"
				>
					<a href="/blog/introducing-qa-studio-review" class="qa-link"
						>New: QA Studio Review</a
					>
					— open-source PR review with your agent and your keys.
				</p>
			</div>

			<div
				class="home-preview relative {mounted
					? 'animate-fade-in-up animation-delay-200'
					: 'opacity-0'}"
				aria-hidden="true"
			>
				<div class="home-preview__glow"></div>
				<div class="home-preview__frame">
					<div class="home-preview__chrome">
						<span class="home-preview__dot"></span>
						<span class="home-preview__dot"></span>
						<span class="home-preview__dot"></span>
						<span class="home-preview__chrome-label">Run · checkout-smoke</span>
					</div>
					<div class="home-preview__meta">
						<span class="home-preview__meta-item">
							<span class="home-preview__status home-preview__status--passed"></span>
							Passed 12
						</span>
						<span class="home-preview__meta-item">
							<span class="home-preview__status home-preview__status--failed"></span>
							Failed 1
						</span>
						<span class="home-preview__meta-item">
							<span class="home-preview__status home-preview__status--review"></span>
							Needs review 1
						</span>
					</div>
					<ul class="home-preview__list">
						{#each previewRows as row, i}
							<li
								class="home-preview__row"
								style="--row-delay: {(i + 1) * 90}ms"
								class:home-preview__row--enter={mounted}
							>
								<span
									class="home-preview__status home-preview__status--{row.status}"
								></span>
								<span class="home-preview__name">{row.name}</span>
								<span class="home-preview__detail">{row.detail}</span>
							</li>
						{/each}
					</ul>
				</div>
			</div>
		</div>
	</div>
</section>

<!-- Outcomes Section -->
<section
	class="home-outcomes qa-page border-t border-qa-line bg-qa-surface"
	aria-labelledby="home-outcomes-title"
>
	<div class="qa-wrap qa-section">
		<div class="mb-10 max-w-2xl lg:mb-12">
			<h2 id="home-outcomes-title" class="qa-heading mb-3">From cases to clear results</h2>
			<p class="qa-lead">
				One place to plan what to test, watch automated runs land, and open the failures
				that need a human.
			</p>
		</div>

		<div class="grid gap-6 md:grid-cols-3">
			<article class="home-outcome">
				<p class="home-outcome__step">01</p>
				<h3 class="qa-subheading mb-3">Plan the suite</h3>
				<p>
					Group related cases by release and keep ownership next to the work, not in a
					spreadsheet.
				</p>
			</article>
			<article class="home-outcome">
				<p class="home-outcome__step">02</p>
				<h3 class="qa-subheading mb-3">Watch the run</h3>
				<p>
					Playwright results stream into the same project so you can scan pass, fail, and
					flaky without switching tools.
				</p>
			</article>
			<article class="home-outcome">
				<p class="home-outcome__step">03</p>
				<h3 class="qa-subheading mb-3">Investigate fast</h3>
				<p>
					Open the failing test with context, traces, and AI notes when you want a second
					opinion.
				</p>
			</article>
		</div>
	</div>
</section>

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
<div class="qa-section border-t border-qa-line bg-qa-canvas">
	<div class="qa-wrap text-center">
		<h2 class="qa-heading mb-6">Flexible for every team</h2>
		<p class="qa-lead mx-auto mb-12">
			Start free, self-host for full control, or upgrade for enterprise features.
		</p>

		<div class="grid gap-6 md:grid-cols-3">
			{#each [{ title: 'Free Tier', desc: 'Start with one project, unlimited test cases, and 10 AI analyses per month. Perfect for trying us out. Attachments retained for 7 days.' }, { title: 'Self-Hosted', desc: 'Deploy on your infrastructure. Unlimited everything including AI features. Your data, your rules.' }, { title: 'Pro Plan ($10/mo)', desc: 'Unlimited projects, team collaboration, unlimited AI trace analysis, priority support, and 30-day attachment retention.' }] as reason}
				<article class="qa-panel card text-left">
					<h3 class="qa-subheading">{reason.title}</h3>
					<p class="mt-3">{reason.desc}</p>
				</article>
			{/each}
		</div>
	</div>
</div>

<!-- Final CTA -->
<div class="qa-section border-t border-qa-line">
	<div class="qa-wrap max-w-4xl text-center">
		<h2 class="qa-heading mb-4">Ready to ship quality software?</h2>
		<p class="qa-lead mx-auto mb-8">
			Join QA teams who stopped wasting time on complex tools and started shipping.
		</p>
		<div class="flex flex-col justify-center gap-4 sm:flex-row">
			<a href="/projects/new" class="qa-primary btn">Start your first project</a>
			<a href="/docs" class="qa-secondary btn">Read the docs</a>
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
	.home-hero {
		isolation: isolate;
	}

	.home-hero__atmosphere {
		pointer-events: none;
		position: absolute;
		inset: -10% -5% auto;
		height: min(42rem, 90%);
		background:
			radial-gradient(
				ellipse 55% 45% at 12% 18%,
				color-mix(in srgb, var(--color-qa-coral) 18%, transparent),
				transparent 70%
			),
			radial-gradient(
				ellipse 50% 40% at 88% 12%,
				color-mix(in srgb, var(--color-qa-ink) 10%, transparent),
				transparent 72%
			),
			linear-gradient(
				180deg,
				color-mix(in srgb, var(--color-qa-ink) 4%, var(--color-qa-canvas)) 0%,
				var(--color-qa-canvas) 72%
			);
	}

	.home-hero__grid {
		pointer-events: none;
		position: absolute;
		inset: 0;
		opacity: 0.35;
		background-image:
			linear-gradient(
				color-mix(in srgb, var(--color-qa-line) 70%, transparent) 1px,
				transparent 1px
			),
			linear-gradient(
				90deg,
				color-mix(in srgb, var(--color-qa-line) 70%, transparent) 1px,
				transparent 1px
			);
		background-size: 48px 48px;
		mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.55), transparent 78%);
	}

	.home-hero__brand {
		margin-block: 0 2.5rem;
	}

	@media (min-width: 40rem) {
		.home-hero__brand {
			margin-bottom: 3rem;
		}
	}

	.home-hero__wordmark {
		font-family: var(--font-qa-display);
		font-size: clamp(1.75rem, 1.2rem + 1.5vw, 2.25rem);
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1;
		color: var(--color-qa-ink);
	}

	:global(.home-hero__mark.qa-logo-wrap) {
		flex-shrink: 0;
	}

	:global(.home-hero__mark .qa-logo) {
		width: clamp(5.5rem, 8vw, 7rem);
		height: auto;
	}

	.home-preview {
		min-height: 18rem;
	}

	.home-preview__glow {
		pointer-events: none;
		position: absolute;
		inset: 12% 8% auto;
		height: 70%;
		border-radius: 50%;
		background: color-mix(in srgb, var(--color-qa-coral) 22%, transparent);
		filter: blur(42px);
		opacity: 0.55;
		animation: home-preview-breathe 7s ease-in-out infinite;
	}

	.home-preview__frame {
		position: relative;
		overflow: hidden;
		border: 1px solid var(--color-qa-line);
		border-radius: 0.75rem;
		background: var(--color-qa-surface);
		box-shadow: 0 18px 48px color-mix(in srgb, var(--color-qa-ink) 10%, transparent);
	}

	.home-preview__chrome {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.75rem 1rem;
		border-bottom: 1px solid var(--color-qa-line);
		background: color-mix(in srgb, var(--color-qa-canvas) 70%, var(--color-qa-surface));
	}

	.home-preview__dot {
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 999px;
		background: var(--color-qa-line);
	}

	.home-preview__chrome-label {
		margin-left: 0.5rem;
		font: 600 0.75rem / 1.2 var(--font-qa-body);
		color: var(--color-qa-copy);
		letter-spacing: 0.01em;
	}

	.home-preview__meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1rem;
		padding: 0.85rem 1rem 0.35rem;
	}

	.home-preview__meta-item {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font: 600 0.75rem / 1.2 var(--font-qa-body);
		color: var(--color-qa-ink);
	}

	.home-preview__list {
		margin: 0;
		padding: 0.5rem 0.65rem 0.85rem;
		list-style: none;
	}

	.home-preview__row {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.65rem;
		padding: 0.7rem 0.75rem;
		border-radius: 0.5rem;
		opacity: 0;
		transform: translateY(10px);
	}

	.home-preview__row--enter {
		animation: home-preview-row 520ms ease-out forwards;
		animation-delay: var(--row-delay, 0ms);
	}

	.home-preview__row:nth-child(odd) {
		background: color-mix(in srgb, var(--color-qa-canvas) 80%, transparent);
	}

	.home-preview__name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font: 600 0.875rem / 1.35 var(--font-qa-body);
		color: var(--color-qa-ink);
	}

	.home-preview__detail {
		font:
			400 0.75rem / 1.2 ui-monospace,
			SFMono-Regular,
			Menlo,
			monospace;
		color: var(--color-qa-copy);
		text-transform: lowercase;
	}

	.home-preview__status {
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 999px;
		flex-shrink: 0;
	}

	.home-preview__status--passed {
		background: var(--color-qa-success);
	}

	.home-preview__status--failed {
		background: var(--color-qa-error);
	}

	.home-preview__status--review {
		background: var(--color-qa-warning);
	}

	.home-outcome {
		padding: 1.25rem 0;
		border-top: 1px solid var(--color-qa-line);
	}

	.home-outcome__step {
		margin: 0 0 0.75rem;
		font-family: var(--font-qa-display);
		font-size: 0.875rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		color: var(--color-qa-coral);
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
			transform: translateY(24px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes home-preview-row {
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes home-preview-breathe {
		0%,
		100% {
			opacity: 0.4;
			transform: scale(0.96);
		}
		50% {
			opacity: 0.7;
			transform: scale(1.04);
		}
	}

	.animate-fade-in {
		animation: fade-in 0.7s ease-out forwards;
	}

	.animate-fade-in-up {
		animation: fade-in-up 0.7s ease-out forwards;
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

	@media (prefers-reduced-motion: reduce) {
		.home-preview__glow,
		.home-preview__row--enter,
		.animate-fade-in,
		.animate-fade-in-up {
			animation: none;
		}

		.home-preview__row,
		.animate-fade-in,
		.animate-fade-in-up {
			opacity: 1;
			transform: none;
		}
	}
</style>
