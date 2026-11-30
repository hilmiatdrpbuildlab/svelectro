/**
 * Cookieless statistics beacon. Nothing is stored in the browser (no cookies, no localStorage):
 * the referrer of the first page of a visit is only kept in memory, so it is forgotten on reload.
 */
import { classifyHref, isClickTarget, type ClickTarget } from '$lib/analytics';

const ENDPOINT = '/api/collect';

let entry: { referrer: string; landing: string } | null = null;
let lastPath = '';

function send(payload: Record<string, string>) {
	if (navigator.webdriver) return;
	const body = JSON.stringify(payload);
	try {
		if (navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: 'application/json' }))) return;
		void fetch(ENDPOINT, { method: 'POST', body, keepalive: true, headers: { 'content-type': 'application/json' } });
	} catch {
		/* statistics must never break the page */
	}
}

/** First page and referrer of this visit, for the quote form ("where did this lead come from?"). */
export function visitEntry() {
	return entry;
}

export function trackPageview(url: URL) {
	if (url.pathname === lastPath) return; // hash changes and ?project= pop-ups are not new pages
	lastPath = url.pathname;
	if (!entry) {
		entry = { referrer: document.referrer, landing: url.pathname + url.search };
		send({ k: 'pageview', p: url.pathname, r: document.referrer, q: url.search });
	} else {
		send({ k: 'pageview', p: url.pathname });
	}
}

export function trackClick(target: ClickTarget) {
	send({ k: 'click', t: target, p: location.pathname });
}

/** One delegated listener for the whole site: phone, e-mail, quote, social and share clicks. */
export function installClickTracking() {
	const onClick = (e: MouseEvent) => {
		const el = (e.target as Element | null)?.closest?.('[data-track], a[href]');
		if (!el) return;
		const explicit = el.getAttribute('data-track');
		const target = explicit ?? classifyHref(el.getAttribute('href') ?? '', location.hostname);
		if (target && isClickTarget(target)) trackClick(target);
	};
	document.addEventListener('click', onClick, { capture: true });
	return () => document.removeEventListener('click', onClick, { capture: true });
}
