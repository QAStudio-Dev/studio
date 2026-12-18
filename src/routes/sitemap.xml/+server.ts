import type { RequestHandler } from './$types';
import { readdir, readFile, access } from 'fs/promises';
import { join } from 'path';
import matter from 'gray-matter';
import { constants } from 'fs';
import { SITE_URL } from '$lib/site';

// Prerender this at build time so blog files are available
export const prerender = true;

const site = SITE_URL;

// Recursively find all .md files in a directory
async function findMarkdownFiles(dir: string): Promise<string[]> {
	const entries = await readdir(dir, { withFileTypes: true });
	const files = await Promise.all(
		entries.map(async (entry) => {
			const fullPath = join(dir, entry.name);
			if (entry.isDirectory()) {
				return findMarkdownFiles(fullPath);
			} else if (entry.name.endsWith('.md')) {
				return [fullPath];
			}
			return [];
		})
	);
	return files.flat();
}

// Static pages that should be in the sitemap
const staticPages: Array<{ path: string; changefreq: string; priority: string }> = [
	{ path: '', changefreq: 'daily', priority: '1.0' },
	{ path: '/features', changefreq: 'weekly', priority: '0.9' },
	{ path: '/pricing', changefreq: 'weekly', priority: '0.9' },
	{ path: '/docs', changefreq: 'weekly', priority: '0.8' },
	{ path: '/blog', changefreq: 'daily', priority: '0.8' },
	{ path: '/about', changefreq: 'monthly', priority: '0.6' },
	{ path: '/brand/qa-facet', changefreq: 'monthly', priority: '0.5' },
	{ path: '/brand/qa-facet-mono', changefreq: 'monthly', priority: '0.5' },
	{ path: '/contact', changefreq: 'monthly', priority: '0.6' },
	{ path: '/contact-sales', changefreq: 'monthly', priority: '0.6' },
	{ path: '/signup', changefreq: 'monthly', priority: '0.5' },
	{ path: '/login', changefreq: 'monthly', priority: '0.3' },
	{ path: '/privacy', changefreq: 'yearly', priority: '0.3' },
	{ path: '/terms', changefreq: 'yearly', priority: '0.3' }
];

export const GET: RequestHandler = async () => {
	const pages = staticPages.map(({ path, changefreq, priority }) => ({
		loc: `${site}${path}`,
		lastmod: new Date().toISOString().split('T')[0],
		changefreq,
		priority
	}));

	// Dynamically load blog posts from markdown files
	let posts: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> = [];

	try {
		const blogDir = join(process.cwd(), 'src/md/blog');

		// Check if directory exists before trying to read it
		let dirExists = false;
		try {
			await access(blogDir, constants.R_OK);
			dirExists = true;
		} catch {
			// Directory doesn't exist or isn't readable, skip blog posts
			console.log('Blog directory not found, skipping blog posts in sitemap');
		}

		if (dirExists) {
			const mdFiles = await findMarkdownFiles(blogDir);

			const blogPosts = await Promise.all(
				mdFiles.map(async (filePath) => {
					const content = await readFile(filePath, 'utf-8');
					const { data } = matter(content);

					// Only include published posts
					if (data.published === false) {
						return null;
					}

					return {
						slug: data.slug || filePath.split('/').pop()?.replace('.md', ''),
						date: data.date
					};
				})
			);

			posts = blogPosts
				.filter((post): post is NonNullable<typeof post> => post !== null)
				.map((post) => {
					// Convert date to YYYY-MM-DD format for sitemap
					let lastmod: string;
					if (post.date) {
						const dateObj = new Date(post.date);
						// Check if date is valid
						if (!isNaN(dateObj.getTime())) {
							lastmod = dateObj.toISOString().split('T')[0];
						} else {
							lastmod = new Date().toISOString().split('T')[0];
						}
					} else {
						lastmod = new Date().toISOString().split('T')[0];
					}

					return {
						loc: `${site}/blog/${post.slug}`,
						lastmod,
						changefreq: 'monthly',
						priority: '0.7'
					};
				});
		}
	} catch (error) {
		console.error('Error loading blog posts for sitemap:', error);
		// Continue with empty posts array if blog loading fails
	}

	const allUrls = [...pages, ...posts];

	const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
	.map(
		(url) => `  <url>
    <loc>${url.loc}</loc>
    <lastmod>${url.lastmod}</lastmod>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`
	)
	.join('\n')}
</urlset>`;

	return new Response(sitemap, {
		headers: {
			'Content-Type': 'application/xml',
			'Cache-Control': 'max-age=3600, s-maxage=3600'
		}
	});
};
