import { asc, eq } from 'drizzle-orm';
import { services } from '$lib/server/db/schema';
import { getSettings } from '$lib/server/settings';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, setHeaders }) => {
	// Short shared cache: CMS edits show up within a minute.
	setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' });
	const [settings, serviceNav] = await Promise.all([
		getSettings(locals.db),
		// Footer links and the "type of work" list in the quote form, on every page.
		locals.db
			.select({ title: services.title, slug: services.slug })
			.from(services)
			.where(eq(services.isActive, true))
			.orderBy(asc(services.sortOrder), asc(services.createdAt))
	]);
	return { settings, serviceNav };
};
