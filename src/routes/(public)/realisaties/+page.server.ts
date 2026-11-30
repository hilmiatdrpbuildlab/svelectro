import { loadProjects } from '$lib/server/public-data';
import type { PageServerLoad } from './$types';

/** `?project=<slug>` opens that project in the lightbox and gives shared links its photo and title. */
export const load: PageServerLoad = async ({ locals, url }) => {
	const projects = await loadProjects(locals.db);
	const slug = url.searchParams.get('project');
	const selected = slug ? (projects.find((p) => p.slug === slug) ?? null) : null;
	return {
		projects,
		selected: selected
			? { slug: selected.slug, title: selected.title, summary: selected.summary, image: selected.images[0]?.imageUrl ?? '' }
			: null
	};
};
