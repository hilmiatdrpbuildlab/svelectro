/**
 * Instagram feed on the homepage, through the Instagram API with Instagram Login
 * (graph.instagram.com). Needs a Business or Creator account and a long-lived access token,
 * pasted once in the CMS (Instellingen → Instagram).
 *
 * - The token lives only in the `integrations` table and never reaches the browser.
 * - The feed refreshes lazily: at most once an hour, in the background of a homepage request.
 * - The token (valid 60 days) is renewed about once a week during such a refresh.
 * - Post images are copied into our public bucket (instagram/<media id>.<ext>), so visitors never
 *   load anything from Meta (no third-party request, no consent needed) and the images don't
 *   expire like Instagram's signed CDN links do.
 */
import { eq, sql } from 'drizzle-orm';
import type { Db } from './db';
import { integrations } from './db/schema';
import type { Storage } from './storage';

const KEY = 'instagram';
const GRAPH = 'https://graph.instagram.com';
const FEED_SIZE = 6;
const REFRESH_MS = 60 * 60_000;
const TOKEN_RENEW_MS = 7 * 86_400_000;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export interface InstagramPost {
	id: string;
	permalink: string;
	caption: string;
	mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
	imageUrl: string;
	imageKey: string;
	timestamp: string;
}

interface InstagramState {
	token: string;
	/** When the token was last renewed (or a first renewal is due). */
	tokenRenewedAt: string;
	tokenExpiresAt: string | null;
	userId: string;
	username: string;
	enabled: boolean;
	lastFetchAt: string | null;
	lastError: string | null;
	posts: InstagramPost[];
}

/** What the CMS may see: everything except the token. */
export type InstagramStatus = Omit<InstagramState, 'token'> & { connected: true };

export interface PublicFeed {
	username: string;
	profileUrl: string;
	posts: Pick<InstagramPost, 'id' | 'permalink' | 'caption' | 'mediaType' | 'imageUrl'>[];
}

class InstagramError extends Error {}

async function graph<T>(path: string, params: Record<string, string>): Promise<T> {
	const qs = new URLSearchParams(params).toString();
	const res = await fetch(`${GRAPH}${path}?${qs}`, { headers: { accept: 'application/json' } });
	const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string; code?: number } };
	if (!res.ok || body.error) {
		const msg = body.error?.message ?? `HTTP ${res.status}`;
		if (body.error?.code === 190) throw new InstagramError(`De toegangscode is ongeldig of verlopen. Maak een nieuwe aan. (${msg})`);
		throw new InstagramError(`Instagram antwoordde met een fout: ${msg}`);
	}
	return body;
}

async function readState(db: Db): Promise<InstagramState | null> {
	const [row] = await db.select({ value: integrations.value }).from(integrations).where(eq(integrations.key, KEY));
	return (row?.value as InstagramState | undefined) ?? null;
}

async function writeState(db: Db, state: InstagramState) {
	await db
		.insert(integrations)
		.values({ key: KEY, value: state })
		.onConflictDoUpdate({ target: integrations.key, set: { value: state, updatedAt: sql`now()` } });
}

export async function getInstagramStatus(db: Db): Promise<InstagramStatus | null> {
	const s = await readState(db);
	if (!s) return null;
	const { token: _token, ...rest } = s;
	return { ...rest, connected: true };
}

/** Validates a token, stores it and loads the first posts. Returns an error message or null. */
export async function connectInstagram(db: Db, storage: Storage, token: string): Promise<string | null> {
	try {
		const me = await graph<{ user_id?: string; id?: string; username: string }>('/me', {
			fields: 'user_id,username',
			access_token: token
		});
		const previous = await readState(db);
		const state: InstagramState = {
			token,
			// A token can only be renewed once it is 24 h old: try the first renewal in about a day.
			tokenRenewedAt: new Date(Date.now() - TOKEN_RENEW_MS + 86_400_000).toISOString(),
			tokenExpiresAt: null,
			userId: String(me.user_id ?? me.id ?? ''),
			username: me.username,
			enabled: previous?.enabled ?? true,
			lastFetchAt: null,
			lastError: null,
			posts: previous?.username === me.username ? previous.posts : []
		};
		if (previous && previous.username !== me.username) await storage.delete('public', ...previous.posts.map((p) => p.imageKey));
		await writeState(db, state);
		await refreshFeed(db, storage, state);
		return (await readState(db))?.lastError ?? null;
	} catch (e) {
		return e instanceof InstagramError ? e.message : 'Verbinden met Instagram mislukt. Probeer het later opnieuw.';
	}
}

export async function setInstagramEnabled(db: Db, enabled: boolean) {
	const s = await readState(db);
	if (s) await writeState(db, { ...s, enabled });
}

export async function disconnectInstagram(db: Db, storage: Storage) {
	const s = await readState(db);
	await db.delete(integrations).where(eq(integrations.key, KEY));
	if (s) await storage.delete('public', ...s.posts.map((p) => p.imageKey));
}

/** Homepage data. Also returns whether a background refresh is due. */
export async function getPublicFeed(db: Db): Promise<{ feed: PublicFeed | null; due: boolean }> {
	const s = await readState(db);
	if (!s) return { feed: null, due: false };
	const due = !s.lastFetchAt || Date.now() - Date.parse(s.lastFetchAt) > REFRESH_MS;
	if (!s.enabled || !s.posts.length) return { feed: null, due };
	return {
		due,
		feed: {
			username: s.username,
			profileUrl: `https://www.instagram.com/${encodeURIComponent(s.username)}/`,
			posts: s.posts.map(({ id, permalink, caption, mediaType, imageUrl }) => ({ id, permalink, caption, mediaType, imageUrl }))
		}
	};
}

/**
 * Background refresh, safe to call from many requests at once: only the request that manages to
 * move `lastFetchAt` forward does the work.
 */
export async function refreshInstagramIfDue(db: Db, storage: Storage) {
	const claimed = await db
		.update(integrations)
		.set({
			value: sql`jsonb_set(${integrations.value}, '{lastFetchAt}', to_jsonb(to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')))`
		})
		.where(
			sql`${integrations.key} = ${KEY} and coalesce((${integrations.value}->>'lastFetchAt')::timestamptz, 'epoch') < now() - interval '1 hour'`
		)
		.returning({ value: integrations.value });
	if (claimed.length) await refreshFeed(db, storage, claimed[0].value as InstagramState);
}

/** Forced refresh from the CMS. Returns an error message or null. */
export async function refreshInstagramNow(db: Db, storage: Storage) {
	const s = await readState(db);
	if (!s) return 'Instagram is niet verbonden.';
	await refreshFeed(db, storage, s);
	return (await readState(db))?.lastError ?? null;
}

async function refreshFeed(db: Db, storage: Storage, state: InstagramState) {
	const s = { ...state, lastFetchAt: new Date().toISOString() };
	try {
		if (Date.now() - Date.parse(s.tokenRenewedAt) > TOKEN_RENEW_MS) {
			try {
				const r = await graph<{ access_token: string; expires_in: number }>('/refresh_access_token', {
					grant_type: 'ig_refresh_token',
					access_token: s.token
				});
				s.token = r.access_token;
				s.tokenRenewedAt = new Date().toISOString();
				s.tokenExpiresAt = new Date(Date.now() + r.expires_in * 1000).toISOString();
			} catch (e) {
				// Not fatal while the old token still works: retry in a day.
				console.warn('instagram token renewal failed', e);
				s.tokenRenewedAt = new Date(Date.now() - TOKEN_RENEW_MS + 86_400_000).toISOString();
			}
		}

		const media = await graph<{
			data: { id: string; caption?: string; media_type: InstagramPost['mediaType']; media_url?: string; thumbnail_url?: string; permalink: string; timestamp: string }[];
		}>('/me/media', {
			fields: 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp',
			limit: '15',
			access_token: s.token
		});

		const known = new Map(s.posts.map((p) => [p.id, p]));
		const next: InstagramPost[] = [];
		for (const m of media.data) {
			if (next.length >= FEED_SIZE) break;
			const existing = known.get(m.id);
			if (existing) {
				next.push({ ...existing, caption: (m.caption ?? '').slice(0, 500), permalink: m.permalink });
				continue;
			}
			const src = m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url;
			if (!src) continue; // e.g. reels whose cover Instagram does not share
			const img = await download(src);
			if (!img) continue;
			const key = `instagram/${m.id.replace(/\W/g, '')}.${img.ext}`;
			const stored = await storage.put('public', key, img.bytes, img.mime);
			next.push({
				id: m.id,
				permalink: m.permalink,
				caption: (m.caption ?? '').slice(0, 500),
				mediaType: m.media_type,
				imageUrl: stored.url!,
				imageKey: key,
				timestamp: m.timestamp
			});
		}

		const keep = new Set(next.map((p) => p.imageKey));
		const stale = s.posts.filter((p) => !keep.has(p.imageKey)).map((p) => p.imageKey);
		await writeState(db, { ...s, posts: next, lastError: null });
		if (stale.length) await storage.delete('public', ...stale);
	} catch (e) {
		console.error('instagram refresh failed', e);
		const message = e instanceof InstagramError ? e.message : 'Vernieuwen van de Instagram-feed mislukt.';
		await writeState(db, { ...s, lastError: message });
	}
}

async function download(url: string) {
	const res = await fetch(url);
	if (!res.ok) return null;
	const mime = (res.headers.get('content-type') ?? '').split(';')[0].trim();
	const ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as Record<string, string>)[mime];
	if (!ext) return null;
	const bytes = new Uint8Array(await res.arrayBuffer());
	if (bytes.byteLength > MAX_IMAGE_BYTES) return null;
	return { bytes, mime, ext };
}
