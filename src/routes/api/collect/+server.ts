import { z } from 'zod';
import { deriveSource, isClickTarget } from '$lib/analytics';
import { SESSION_COOKIE } from '$lib/server/auth';
import { BOT_UA, dailyVisitor, deviceOf, recordAnalytics } from '$lib/server/analytics';
import { serverEnv } from '$lib/server/env';
import type { RequestHandler } from './$types';

const event = z.object({
	k: z.enum(['pageview', 'click']),
	p: z.string().max(300).startsWith('/'),
	t: z.string().max(40).optional(),
	r: z.string().max(1000).optional(),
	q: z.string().max(1000).optional()
});

const done = () => new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });

/** Receives the beacon from lib/client/track.ts. Always answers 204: statistics never error to visitors. */
export const POST: RequestHandler = async ({ request, locals, cookies, url, getClientAddress, platform }) => {
	// The owner's own visits (signed in to the CMS) are not counted.
	if (cookies.get(SESSION_COOKIE)) return done();
	const ua = request.headers.get('user-agent') ?? '';
	if (!ua || BOT_UA.test(ua)) return done();

	let parsed;
	try {
		parsed = event.safeParse(await request.json());
	} catch {
		return done();
	}
	if (!parsed.success) return done();
	const e = parsed.data;
	if (e.k === 'click' && !(e.t && isClickTarget(e.t))) return done();
	if (e.p.startsWith('/admin') || e.p.startsWith('/api')) return done();

	const isEntry = e.k === 'pageview' && (e.r !== undefined || e.q !== undefined);
	const write = recordAnalytics(locals.db, {
		kind: e.k,
		path: e.p.split('?')[0].slice(0, 200),
		target: e.k === 'click' ? e.t : null,
		source: isEntry ? deriveSource(e.r ?? '', e.q ?? '', url.hostname) : null,
		device: deviceOf(ua),
		visitor: await dailyVisitor(getClientAddress(), ua, serverEnv.authSecret)
	}).catch((err) => console.error('analytics insert failed', err));

	// Answer right away; the insert finishes in the background on Cloudflare.
	if (platform?.context?.waitUntil) platform.context.waitUntil(write);
	else await write;
	return done();
};
