/** Shared by the tracking beacon, the collect endpoint, the quote form and the statistics page. */

export const CLICK_TARGETS = {
	phone: 'Bellen',
	email: 'E-mail',
	quote: 'Naar contact / offerte',
	route: 'Route (Google Maps)',
	instagram: 'Instagram-profiel',
	'instagram-post': 'Instagram-bericht',
	facebook: 'Facebook-pagina',
	linkedin: 'LinkedIn',
	'share-facebook': 'Gedeeld op Facebook',
	'share-whatsapp': 'Gedeeld via WhatsApp',
	'share-copy': 'Link gekopieerd',
	'share-native': 'Gedeeld (telefoon)'
} as const;
export type ClickTarget = keyof typeof CLICK_TARGETS;
export const isClickTarget = (v: string): v is ClickTarget => v in CLICK_TARGETS;

/** What a click on a link means, from its href. `data-track` on the element wins over this. */
export function classifyHref(href: string, ownHost: string): ClickTarget | null {
	if (href.startsWith('tel:')) return 'phone';
	if (href.startsWith('mailto:')) return 'email';
	let u: URL;
	try {
		u = new URL(href, `https://${ownHost}`);
	} catch {
		return null;
	}
	const host = u.hostname.replace(/^www\./, '');
	if (host === ownHost.replace(/^www\./, '')) return u.pathname === '/contact' ? 'quote' : null;
	if (/(^|\.)instagram\.com$/.test(host)) return 'instagram';
	if (/(^|\.)facebook\.com$/.test(host)) return 'facebook';
	if (/(^|\.)linkedin\.com$/.test(host)) return 'linkedin';
	if (/(^|\.)google\.[a-z.]+$/.test(host) && u.pathname.startsWith('/maps')) return 'route';
	return null;
}

const UTM_NAMES: Record<string, string> = {
	fb: 'Facebook',
	facebook: 'Facebook',
	ig: 'Instagram',
	instagram: 'Instagram',
	google: 'Google',
	gbp: 'Google Bedrijfsprofiel',
	gmb: 'Google Bedrijfsprofiel',
	linkedin: 'LinkedIn',
	whatsapp: 'WhatsApp',
	email: 'E-mail',
	newsletter: 'E-mail'
};

const REFERRERS: [RegExp, string][] = [
	[/(^|\.)google\.[a-z.]+$/, 'Google'],
	[/(^|\.)bing\.com$/, 'Bing'],
	[/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'],
	[/(^|\.)(yahoo|ecosia)\.[a-z.]+$/, 'Andere zoekmachine'],
	[/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, 'Facebook'],
	[/(^|\.)instagram\.com$/, 'Instagram'],
	[/(^|\.)(linkedin\.com|lnkd\.in)$/, 'LinkedIn'],
	[/(^|\.)whatsapp\.com$/, 'WhatsApp'],
	[/(^|\.)(t\.co|x\.com|twitter\.com)$/, 'X'],
	[/(^|\.)(chatgpt\.com|openai\.com)$/, 'ChatGPT'],
	[/(^|\.)perplexity\.ai$/, 'Perplexity']
];

/**
 * Where a visit came from, from the referrer and the landing URL's query string.
 * UTM tags win (e.g. ?utm_source=gbp on the Google Business Profile link), then ad click ids,
 * then the referrer host. No referrer means Direct (typed, bookmark, or an app that hides it).
 */
export function deriveSource(referrer: string, search: string, ownHost: string): string {
	const params = new URLSearchParams(search);
	const utm = params.get('utm_source')?.trim().toLowerCase();
	if (utm) return UTM_NAMES[utm] ?? (utm.charAt(0).toUpperCase() + utm.slice(1)).slice(0, 40);
	if (params.has('fbclid')) return 'Facebook';
	if (params.has('gclid') || params.has('gbraid') || params.has('wbraid')) return 'Google Ads';
	if (!referrer) return 'Direct';
	let host: string;
	try {
		host = new URL(referrer).hostname.replace(/^www\./, '');
	} catch {
		return 'Direct';
	}
	if (host === ownHost.replace(/^www\./, '')) return 'Direct';
	for (const [re, name] of REFERRERS) if (re.test(host)) return name;
	return host.slice(0, 60);
}
