import { definePageMetaTags } from 'svelte-meta-tags';

export const prerender = true;

export const load = () => {
	const pageTags = definePageMetaTags({
		title: 'QA Facet Mixed 2.1 — Brand typeface',
		description:
			'Download QA Facet Mixed 2.1, the brand typeface for QA Studio. Designed by Ben Spurlock. SIL Open Font License 1.1.',
		openGraph: {
			title: 'QA Facet Mixed 2.1 — Brand typeface',
			description:
				'Download QA Facet Mixed 2.1, the brand typeface for QA Studio. Designed by Ben Spurlock. SIL Open Font License 1.1.'
		}
	});

	return { ...pageTags };
};
