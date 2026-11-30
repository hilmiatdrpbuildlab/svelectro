import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { deriveSource } from '$lib/analytics';
import { inquiries } from '$lib/server/db/schema';
import { serverEnv } from '$lib/server/env';
import { ATTACHMENT_MAX_BYTES, readUpload } from '$lib/server/files';
import { clientKey, isLimited, recordEvent } from '$lib/server/ratelimit';
import { newKey } from '$lib/server/storage';
import { t } from '$lib/i18n';
import type { Actions } from './$types';

// Messages match the client-side checks in Contact.svelte (via the i18n keys contact.err.*).
const quoteSchema = z
	.object({
		fullName: z.string().trim().min(2, t('contact.err.name')).max(120),
		email: z
			.string()
			.trim()
			.toLowerCase()
			.max(200)
			.refine((v) => v === '' || z.email().safeParse(v).success, t('contact.err.email')),
		phone: z
			.string()
			.trim()
			.max(40)
			.refine((v) => v === '' || /^[+0-9 ()./-]{8,}$/.test(v), t('contact.err.phone')),
		city: z.string().trim().max(120),
		serviceType: z.string().trim().max(120),
		message: z.string().trim().min(10, t('contact.err.message')).max(5000)
	})
	// The owner follows up by phone or e-mail: one of the two is enough.
	.refine((d) => d.email !== '' || d.phone !== '', { path: ['email'], message: t('contact.err.reach') });

export type QuoteField = keyof z.infer<typeof quoteSchema> | 'attachment' | 'form';

export const actions: Actions = {
	quote: async ({ request, locals, getClientAddress, url }) => {
		const form = await request.formData();
		const values = {
			fullName: String(form.get('fullName') ?? ''),
			email: String(form.get('email') ?? ''),
			phone: String(form.get('phone') ?? ''),
			city: String(form.get('city') ?? ''),
			serviceType: String(form.get('serviceType') ?? ''),
			message: String(form.get('message') ?? '')
		};

		// Honeypot: real visitors never see or fill this field. Pretend success to bots.
		if (String(form.get('website') ?? '') !== '') return { success: true };

		const parsed = quoteSchema.safeParse(values);
		const errors: Partial<Record<QuoteField, string>> = {};
		if (!parsed.success) {
			for (const issue of parsed.error.issues) {
				const k = issue.path[0] as QuoteField;
				errors[k] ??= issue.message;
			}
		}

		const upload = await readUpload(form.get('attachment'), {
			maxBytes: ATTACHMENT_MAX_BYTES,
			allowPdf: true,
			label: 'De bijlage'
		});
		if (upload && !upload.ok) errors.attachment = upload.error;

		if (!parsed.success || Object.keys(errors).length) return fail(400, { values, errors });

		const db = locals.db;
		const key = await clientKey(getClientAddress(), serverEnv.authSecret);
		if (await isLimited(db, 'quote', key, 5, 10 * 60_000))
			return fail(429, {
				values,
				errors: { form: t('contact.err.rateLimit') }
			});

		// A lead is never lost to a storage hiccup: if the attachment cannot be stored, the inquiry
		// is still saved (with a note) and the visitor is asked to e-mail the file.
		let attachmentKey: string | null = null;
		let attachmentName: string | null = null;
		let attachmentFailed = false;
		if (upload?.ok) {
			const original = form.get('attachment') as File;
			attachmentName = original.name.slice(0, 200) || `bijlage.${upload.type.ext}`;
			try {
				attachmentKey = newKey('inquiries', upload.type.ext);
				await locals.storage().put('private', attachmentKey, upload.bytes, upload.type.mime);
			} catch (e) {
				console.error('quote attachment upload failed', e);
				attachmentKey = null;
				attachmentFailed = true;
			}
		}

		const d = parsed.data;
		const lead = readLead(form.get('lead'), url.hostname);
		await db.insert(inquiries).values({
			fullName: d.fullName,
			email: d.email,
			phone: d.phone || null,
			city: d.city || null,
			serviceType: d.serviceType || null,
			message: attachmentFailed
				? `${d.message}\n\n[Bijlage “${attachmentName}” kon niet worden opgeslagen. De klant werd gevraagd ze te mailen.]`
				: d.message,
			attachmentKey,
			attachmentName: attachmentKey ? attachmentName : null,
			attachmentUrl: attachmentKey ? `/admin/files/${attachmentKey}` : null,
			source: lead?.source ?? null,
			landingPath: lead?.landingPath ?? null
		});
		await recordEvent(db, 'quote', key);

		return { success: true, attachmentFailed, firstName: d.fullName.split(/\s+/)[0].slice(0, 40) };
	}
};

/**
 * The quote form sends the referrer and first page of the visit (kept in memory by
 * lib/client/track.ts) so the CMS can show where each lead came from. Missing without JavaScript.
 */
function readLead(raw: FormDataEntryValue | null, ownHost: string) {
	if (typeof raw !== 'string' || !raw || raw.length > 2000) return null;
	try {
		const v = JSON.parse(raw) as { r?: unknown; l?: unknown };
		const referrer = typeof v.r === 'string' ? v.r : '';
		const landing = typeof v.l === 'string' && v.l.startsWith('/') ? v.l : '/';
		const [path, query = ''] = landing.split('?');
		return { source: deriveSource(referrer, query, ownHost), landingPath: path.slice(0, 200) };
	} catch {
		return null;
	}
}
