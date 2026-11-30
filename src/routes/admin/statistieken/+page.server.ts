import { gte, sql } from 'drizzle-orm';
import { analyticsEvents as a, inquiries } from '$lib/server/db/schema';
import type { PageServerLoad } from './$types';

const RANGES = [7, 30, 90, 365] as const;
const TZ = sql.raw(`'Europe/Brussels'`);

/** 'YYYY-MM-DD' of today in Brussels. */
const brusselsToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Brussels' });

/** Every day (or every Monday) in the range, so days without visits show as empty bars. */
function buckets(days: number, unit: 'day' | 'week') {
	const end = new Date(`${brusselsToday()}T00:00:00Z`);
	const out: string[] = [];
	const cur = new Date(end.getTime() - (days - 1) * 86_400_000);
	if (unit === 'week') cur.setUTCDate(cur.getUTCDate() - ((cur.getUTCDay() + 6) % 7)); // back to Monday
	while (cur <= end) {
		out.push(cur.toISOString().slice(0, 10));
		cur.setUTCDate(cur.getUTCDate() + (unit === 'week' ? 7 : 1));
	}
	return out;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const requested = Number(url.searchParams.get('dagen'));
	const days = (RANGES as readonly number[]).includes(requested) ? requested : 30;
	const unit = days > 90 ? 'week' : 'day';
	// Start of the first day of the range, Brussels time.
	const [firstDay] = buckets(days, 'day');
	const since = sql`(${firstDay}::date)::timestamp at time zone ${TZ}`;
	const inRange = gte(a.createdAt, since);
	const db = locals.db;
	const unitSql = sql.raw(`'${unit}'`);
	const bucketExpr = sql`to_char(date_trunc(${unitSql}, ${a.createdAt} at time zone ${TZ}), 'YYYY-MM-DD')`;

	const [[totals], series, pages, sources, clicks, devices, leads] = await db.batch([
		db
			.select({
				visitors: sql<number>`count(distinct ${a.visitor})::int`,
				pageviews: sql<number>`(count(*) filter (where ${a.kind} = 'pageview'))::int`,
				calls: sql<number>`(count(*) filter (where ${a.kind} = 'click' and ${a.target} = 'phone'))::int`
			})
			.from(a)
			.where(inRange),
		db
			.select({ bucket: bucketExpr, visitors: sql<number>`count(distinct ${a.visitor})::int` })
			.from(a)
			.where(inRange)
			.groupBy(sql`1`)
			.orderBy(sql`1`),
		db
			.select({ path: a.path, views: sql<number>`count(*)::int`, visitors: sql<number>`count(distinct ${a.visitor})::int` })
			.from(a)
			.where(sql`${inRange} and ${a.kind} = 'pageview'`)
			.groupBy(a.path)
			.orderBy(sql`2 desc`)
			.limit(10),
		db
			.select({ source: sql<string>`${a.source}`, n: sql<number>`count(*)::int` })
			.from(a)
			.where(sql`${inRange} and ${a.source} is not null`)
			.groupBy(a.source)
			.orderBy(sql`2 desc`)
			.limit(10),
		db
			.select({ target: sql<string>`${a.target}`, n: sql<number>`count(*)::int` })
			.from(a)
			.where(sql`${inRange} and ${a.kind} = 'click'`)
			.groupBy(a.target)
			.orderBy(sql`2 desc`),
		db
			.select({ device: a.device, n: sql<number>`count(distinct ${a.visitor})::int` })
			.from(a)
			.where(inRange)
			.groupBy(a.device)
			.orderBy(sql`2 desc`),
		db
			.select({ source: sql<string>`coalesce(${inquiries.source}, 'Onbekend')`, n: sql<number>`count(*)::int` })
			.from(inquiries)
			.where(gte(inquiries.createdAt, since))
			.groupBy(sql`1`)
			.orderBy(sql`2 desc`)
	]);

	const byBucket = new Map(series.map((r) => [r.bucket, r.visitors]));
	const leadTotal = leads.reduce((s, r) => s + r.n, 0);

	return {
		days,
		unit,
		totals: { ...totals, leads: leadTotal },
		series: buckets(days, unit).map((d) => ({ date: d, visitors: byBucket.get(d) ?? 0 })),
		pages,
		sources,
		clicks,
		devices,
		leads
	};
};
