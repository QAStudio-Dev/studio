import { definePageMetaTags } from 'svelte-meta-tags';

export const prerender = true;

export const load = () => {
	const pageTags = definePageMetaTags({
		title: 'QA Facet Mono NF 3.0 — Terminal typeface',
		description:
			'Download QA Facet Mono NF 3.0, a Nerd Fonts terminal build for QA Studio. Four styles with powerline glyphs, icons, and QA coverage.',
		openGraph: {
			title: 'QA Facet Mono NF 3.0 — Terminal typeface',
			description:
				'Download QA Facet Mono NF 3.0, a Nerd Fonts terminal build for QA Studio. Four styles with powerline glyphs, icons, and QA coverage.'
		}
	});

	return { ...pageTags };
};
