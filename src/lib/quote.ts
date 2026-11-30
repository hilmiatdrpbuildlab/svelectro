/** Links into the quote form on /contact, optionally with the type of work pre-selected. */

export const QUOTE_PATH = '/contact#offerte';

/** `/contact?dienst=Laadpalen#offerte`: the form picks the closest matching service. */
export function quoteHref(service?: string) {
	return service ? `/contact?dienst=${encodeURIComponent(service)}#offerte` : QUOTE_PATH;
}

const norm = (s: string) =>
	s
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase();

/**
 * Finds the service that best matches a hint, e.g. a project category ("Conformiteit")
 * for a service title ("Algemene conformiteit (AREI)"). Returns '' when nothing matches.
 */
export function matchService(hint: string, titles: string[]): string {
	if (!hint) return '';
	const exact = titles.find((t) => norm(t) === norm(hint));
	if (exact) return exact;
	const stem = norm(hint).split(/[^a-z0-9]+/).find((w) => w.length >= 4);
	if (!stem) return '';
	const key = stem.slice(0, 5);
	return titles.find((t) => norm(t).includes(key)) ?? '';
}
