import { loadServices } from '$lib/server/public-data';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => ({ services: await loadServices(locals.db) });
