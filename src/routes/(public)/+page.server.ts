import { getPublicFeed, refreshInstagramIfDue } from '$lib/server/instagram';
import { loadProjects, loadServices, loadTestimonials } from '$lib/server/public-data';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, platform }) => {
	const db = locals.db;
	const [services, projects, testimonials, instagram] = await Promise.all([
		loadServices(db),
		loadProjects(db),
		loadTestimonials(db),
		getPublicFeed(db).catch((e) => {
			console.error('instagram feed unavailable', e);
			return { feed: null, due: false };
		})
	]);

	// Refresh the Instagram feed after the response is sent (at most once an hour).
	if (instagram.due) {
		const job = refreshInstagramIfDue(db, locals.storage()).catch((e) => console.error('instagram refresh failed', e));
		platform?.context?.waitUntil?.(job);
	}

	return {
		services,
		// Featured projects first; the homepage shows a few, /realisaties shows all.
		featuredProjects: projects.slice(0, 4),
		projectCount: projects.length,
		testimonials,
		instagram: instagram.feed
	};
};
