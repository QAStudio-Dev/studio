<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import { Download } from '@lucide/svelte';

	const kitZip = asset('/brand/qa-facet-mono-nf-3.0.zip');
	const preview = asset('/brand/qa-facet-mono/preview.png');
</script>

<section class="qa-page qa-section border-b border-qa-line">
	<div class="qa-wrap max-w-3xl">
		<p class="mb-4 text-sm tracking-[0.08em] text-qa-coral uppercase">Terminal typeface</p>
		<h1 class="qa-title mb-5 max-w-[16ch]">QA Facet Mono NF</h1>
		<p class="qa-lead mb-8 max-w-[42ch]">
			Nerd Fonts terminal build for QA Studio — four styles with powerline glyphs, icons, and
			QA coverage. Pair with your existing nerdfont-v3 setup.
		</p>
		<div class="flex flex-wrap gap-3">
			<a
				href={kitZip}
				class="qa-primary btn"
				download="qa-facet-mono-nf-3.0.zip"
				data-sveltekit-reload
			>
				<Download class="mr-2 h-5 w-5" />
				Download 3.0 kit
			</a>
			<a href={resolve('/brand/qa-facet')} class="qa-secondary btn">QA Facet display</a>
		</div>
		<p class="mt-4 text-sm text-qa-copy">
			Four TTFs plus install notes · MesloLGS NF / Nerd Fonts sources
		</p>
	</div>
</section>

<section class="qa-section border-b border-qa-line bg-qa-canvas">
	<div class="qa-wrap">
		<h2 class="qa-heading mb-3">Specimen</h2>
		<p class="qa-lead mb-8 max-w-[42ch]">
			Prompt glyphs, status icons, and mono metrics in one rendering.
		</p>
		<img
			src={preview}
			alt="QA Facet Mono NF specimen showing powerline glyphs and mono metrics"
			width="656"
			height="183"
			class="block h-auto w-full max-w-none"
		/>
	</div>
</section>

<section class="qa-section border-b border-qa-line">
	<div class="qa-wrap max-w-2xl">
		<h2 class="qa-heading mb-3">Install</h2>
		<p class="qa-lead mb-6 max-w-[42ch]">
			Select all four TTF files and open them in Font Book. Install them, then choose QA Facet
			Mono NF for your terminal profile. If your terminal has a separate non-ASCII font, use
			this family there too. Start a new session.
		</p>
		<ul class="qa-lead list-disc space-y-2 pl-5">
			<li>Keep your existing nerdfont-v3 configuration</li>
			<li>To revert, select MesloLGS NF</li>
		</ul>
	</div>
</section>

<section class="qa-section border-b border-qa-line">
	<div class="qa-wrap max-w-2xl">
		<h2 class="qa-heading mb-3">In the kit</h2>
		<ul class="qa-lead mb-8 list-disc space-y-2 pl-5">
			<li>QAFacetMonoNF — Regular, Italic, Bold, Bold Italic</li>
			<li><code class="text-sm">README.md</code> with install and build notes</li>
			<li>Preview rendering of prompt and status glyphs</li>
		</ul>
		<a
			href={kitZip}
			class="qa-primary btn"
			download="qa-facet-mono-nf-3.0.zip"
			data-sveltekit-reload
		>
			<Download class="mr-2 h-5 w-5" />
			Download QA Facet Mono NF 3.0
		</a>
	</div>
</section>

<section class="qa-section">
	<div class="qa-wrap max-w-2xl">
		<h2 class="qa-heading mb-3">Sources and notices</h2>
		<p class="qa-lead mb-4 max-w-[48ch]">
			This build combines QA Facet Mono Solid with MesloLGS NF Regular, Bold, Italic, and Bold
			Italic. MesloLGS NF source metadata identifies version 1.210 with Nerd Fonts 2.3.3.
			Original copyright and trademark notices remain embedded in each font.
		</p>
		<p class="qa-lead mb-4 max-w-[48ch]">
			Copyright © 2009 Apple Inc. Copyright © 2006 by Tavmjong Bah. Copyright © 2003 by
			Bitstream, Inc. All Rights Reserved. Menlo is a trademark of Apple Inc.
		</p>
		<p class="qa-lead max-w-[48ch]">
			See
			<a
				href="https://github.com/romkatv/powerlevel10k#fonts"
				target="_blank"
				rel="noopener noreferrer"
				class="qa-link">powerlevel10k fonts</a
			>
			and
			<a
				href="https://github.com/ryanoasis/nerd-fonts#license"
				target="_blank"
				rel="noopener noreferrer"
				class="qa-link">Nerd Fonts license</a
			>
			for upstream details.
		</p>
	</div>
</section>
