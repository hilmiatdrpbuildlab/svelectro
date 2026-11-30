import { countDistinct } from 'drizzle-orm';
import { projectImages } from '$lib/server/db/schema';
import type { PageServerLoad } from './$types';

/** Settings come from the layout; the trust bar may show the live count of projects with photos. */
export const load: PageServerLoad = async ({ locals }) => {
	const [row] = await locals.db.select({ n: countDistinct(projectImages.projectId) }).from(projectImages);
	return { projectCount: row?.n ?? 0 };
};
