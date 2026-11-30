import { lt } from 'drizzle-orm';
import type { Db } from './db';
import { analyticsEvents } from './db/schema';

const enc = new TextEncoder();

/** Crawlers, link previews (WhatsApp/Facebook unfurls) and monitoring are not visitors. */
export const BOT_UA =
	/bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch/i;

export const deviceOf = (ua: string) => (/Mobi|Android|iPhone|iPad/i.test(ua) ? 'mobile' : 'desktop');

/**
 * Daily visitor id: SHA-256(secret, Brussels date, IP, user agent), truncated. It changes every
 * day and cannot be turned back into an IP, so visitors are counted once a day, never followed.
 */
export async function dailyVisitor(ip: string, ua: string, secret: string) {
	const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Brussels' });
	const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${secret}|${day}|${ip}|${ua}`));
	return [...new Uint8Array(digest)]
		.slice(0, 12)
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');
}

export const RETENTION_DAYS = 400;

export async function recordAnalytics(db: Db, row: typeof analyticsEvents.$inferInsert) {
	await db.insert(analyticsEvents).values(row);
	if (Math.random() < 0.01)
		await db.delete(analyticsEvents).where(lt(analyticsEvents.createdAt, new Date(Date.now() - RETENTION_DAYS * 86_400_000)));
}
