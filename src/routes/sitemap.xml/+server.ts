import type { RequestHandler } from './$types';

const PAGES = [
	{ path: '/', priority: '1.0' },
	{ path: '/diensten', priority: '0.9' },
	{ path: '/realisaties', priority: '0.8' },
	{ path: '/over-ons', priority: '0.7' },
	{ path: '/contact', priority: '0.9' },
	{ path: '/privacy', priority: '0.2' }
];

export const GET: RequestHandler = ({ url }) => {
	const today = new Date().toISOString().slice(0, 10);
	const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.map((p) => `  <url><loc>${url.origin}${p.path}</loc><lastmod>${today}</lastmod><priority>${p.priority}</priority></url>`).join('\n')}
</urlset>`;
	return new Response(body, {
		headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' }
	});
};
