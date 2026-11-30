/** Read models for the public pages (home, /diensten, /realisaties). */
import { asc, desc, eq } from 'drizzle-orm';
import type { Db } from './db';
import { projectImages, projects, services, testimonials } from './db/schema';

export function loadServices(db: Db) {
	return db
		.select({
			id: services.id,
			title: services.title,
			slug: services.slug,
			shortDescription: services.shortDescription,
			fullDescription: services.fullDescription,
			iconName: services.iconName,
			coverImageUrl: services.coverImageUrl
		})
		.from(services)
		.where(eq(services.isActive, true))
		.orderBy(asc(services.sortOrder), asc(services.createdAt));
}

/** Projects with their photos (cover first), featured first. Projects without photos are left out. */
export async function loadProjects(db: Db) {
	const [projectRows, imageRows] = await db.batch([
		db.select().from(projects).orderBy(desc(projects.featured), asc(projects.sortOrder), desc(projects.createdAt)),
		db
			.select({
				id: projectImages.id,
				projectId: projectImages.projectId,
				imageUrl: projectImages.imageUrl,
				thumbUrl: projectImages.thumbUrl,
				width: projectImages.width,
				height: projectImages.height,
				caption: projectImages.caption,
				isCover: projectImages.isCover
			})
			.from(projectImages)
			.orderBy(desc(projectImages.isCover), asc(projectImages.sortOrder))
	]);
	return projectRows
		.map((p) => ({
			id: p.id,
			title: p.title,
			slug: p.slug,
			category: p.category,
			location: p.location,
			clientType: p.clientType,
			summary: p.summary,
			description: p.description,
			completionDate: p.completionDate,
			featured: p.featured,
			images: imageRows.filter((i) => i.projectId === p.id)
		}))
		.filter((p) => p.images.length > 0);
}
export type PublicProject = Awaited<ReturnType<typeof loadProjects>>[number];

export async function loadTestimonials(db: Db) {
	const [reviewRows, projectRows] = await db.batch([
		db
			.select({
				id: testimonials.id,
				clientName: testimonials.clientName,
				companyOrCity: testimonials.companyOrCity,
				rating: testimonials.rating,
				quote: testimonials.quote,
				projectId: testimonials.projectId
			})
			.from(testimonials)
			.where(eq(testimonials.isPublished, true))
			.orderBy(desc(testimonials.createdAt)),
		db.select({ id: projects.id, title: projects.title, category: projects.category }).from(projects)
	]);
	const byId = new Map(projectRows.map((p) => [p.id, { title: p.title, category: p.category }]));
	return reviewRows.map((r) => ({ ...r, project: r.projectId ? (byId.get(r.projectId) ?? null) : null }));
}
