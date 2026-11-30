<script lang="ts">
	import { CLICK_TARGETS, isClickTarget } from '$lib/analytics';
	import Icon from '$lib/components/Icon.svelte';
	import BarChart from '$lib/components/admin/BarChart.svelte';
	import PageHeader from '$lib/components/admin/PageHeader.svelte';

	let { data } = $props();
	const ranges = [
		{ days: 7, label: '7 dagen' },
		{ days: 30, label: '30 dagen' },
		{ days: 90, label: '90 dagen' },
		{ days: 365, label: '12 maanden' }
	];

	const PAGE_NAMES: Record<string, string> = {
		'/': 'Home',
		'/diensten': 'Diensten',
		'/realisaties': 'Realisaties',
		'/over-ons': 'Over ons',
		'/contact': 'Contact & offerte',
		'/privacy': 'Privacybeleid'
	};
	const pageName = (p: string) => PAGE_NAMES[p] ?? p;
	const clickName = (t: string) => (isClickTarget(t) ? CLICK_TARGETS[t] : t);
	const nf = new Intl.NumberFormat('nl-BE');
	const dayFmt = new Intl.DateTimeFormat('nl-BE', { day: 'numeric', month: 'short', timeZone: 'UTC' });
	const formatBucket = (d: string) => (data.unit === 'week' ? `week van ${dayFmt.format(new Date(d))}` : dayFmt.format(new Date(d)));

	const conversion = $derived(data.totals.visitors ? (data.totals.leads / data.totals.visitors) * 100 : 0);
	const tiles = $derived([
		{ label: 'Bezoekers', value: nf.format(data.totals.visitors), hint: 'Unieke bezoekers, per dag geteld' },
		{ label: 'Paginaweergaven', value: nf.format(data.totals.pageviews), hint: 'Alle bekeken pagina’s' },
		{ label: 'Klikken op bellen', value: nf.format(data.totals.calls), hint: 'Op een telefoonnummer getikt' },
		{
			label: 'Offerteaanvragen',
			value: nf.format(data.totals.leads),
			hint: data.totals.visitors ? `${conversion.toLocaleString('nl-BE', { maximumFractionDigits: 1 })}% van de bezoekers` : 'Via het formulier'
		}
	]);
	const empty = $derived(data.totals.pageviews === 0 && data.totals.leads === 0);
</script>

<PageHeader
	title="Statistieken"
	description="Hoeveel mensen de website bezoeken, waar ze vandaan komen en wat ze doen. Zonder cookies: uw eigen bezoeken (aangemeld in het beheer) tellen niet mee."
/>

<nav class="mb-6 flex flex-wrap gap-1" aria-label="Periode">
	{#each ranges as r (r.days)}
		<a
			href="?dagen={r.days}"
			aria-current={data.days === r.days ? 'page' : undefined}
			data-sveltekit-noscroll
			class="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ring-1 transition ring-inset {data.days === r.days
				? 'bg-ink-950 text-white ring-ink-950'
				: 'bg-white text-ink-700 ring-ink-200 hover:ring-ink-400'}"
		>
			{#if data.days === r.days}<Icon name="check" class="h-4 w-4" stroke={3} />{/if}{r.label}
		</a>
	{/each}
</nav>

{#if empty}
	<div class="rounded-lg bg-white px-5 py-12 text-center ring-1 ring-ink-100">
		<Icon name="chart" class="mx-auto h-8 w-8 text-ink-300" />
		<p class="mt-3 font-semibold text-ink-700">Nog geen bezoeken in deze periode</p>
		<p class="text-sm text-ink-500">Zodra bezoekers de website openen, verschijnen de cijfers hier.</p>
	</div>
{:else}
	<ul class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
		{#each tiles as tile (tile.label)}
			<li class="rounded-lg bg-white p-5 ring-1 ring-ink-100">
				<p class="text-sm font-semibold text-ink-500">{tile.label}</p>
				<p class="font-condensed mt-3 text-5xl font-extrabold text-ink-950 tabular-nums">{tile.value}</p>
				<p class="mt-1 text-sm text-ink-500">{tile.hint}</p>
			</li>
		{/each}
	</ul>

	<section class="mt-6 rounded-lg bg-white p-5 ring-1 ring-ink-100 sm:p-6">
		<h2 class="font-condensed text-xl font-extrabold text-ink-950 uppercase">Bezoekers per {data.unit === 'week' ? 'week' : 'dag'}</h2>
		<div class="mt-8">
			<BarChart points={data.series.map((p) => ({ date: p.date, value: p.visitors }))} label="Bezoekers" formatDate={formatBucket} />
		</div>
	</section>

	<div class="mt-6 grid gap-6 lg:grid-cols-2">
		{@render list('Waar komen bezoekers vandaan?', 'Bezoeken per bron', data.sources.map((r) => ({ name: r.source, n: r.n })), 'Nog geen gegevens.')}
		{@render list('Offerteaanvragen per bron', 'Aanvragen', data.leads.map((r) => ({ name: r.source, n: r.n })), 'Nog geen aanvragen in deze periode.')}
		{@render list('Meest bekeken pagina’s', 'Weergaven', data.pages.map((r) => ({ name: pageName(r.path), n: r.views })), 'Nog geen gegevens.')}
		{@render list('Wat doen bezoekers?', 'Klikken', data.clicks.map((r) => ({ name: clickName(r.target), n: r.n })), 'Nog geen klikken in deze periode.')}
		{@render list('Toestel', 'Bezoekers', data.devices.map((r) => ({ name: r.device === 'mobile' ? 'Smartphone of tablet' : 'Computer', n: r.n })), 'Nog geen gegevens.')}
	</div>

	<p class="mt-6 text-sm text-ink-500">
		Tip: zet <code class="rounded bg-white px-1 ring-1 ring-ink-100">?utm_source=facebook</code> (of instagram, gbp voor uw Google-bedrijfsprofiel) achter links die u zelf deelt, dan ziet u precies wat elk kanaal oplevert.
	</p>
{/if}

{#snippet list(title: string, unit: string, rows: { name: string; n: number }[], emptyText: string)}
	{@const top = Math.max(...rows.map((r) => r.n), 1)}
	<section class="rounded-lg bg-white p-5 ring-1 ring-ink-100 sm:p-6">
		<div class="flex items-baseline justify-between gap-3">
			<h2 class="font-condensed text-xl font-extrabold text-ink-950 uppercase">{title}</h2>
			<span class="text-xs font-semibold text-ink-400">{unit}</span>
		</div>
		{#if rows.length}
			<ul class="mt-4 space-y-3">
				{#each rows as r (r.name)}
					<li>
						<div class="flex items-baseline justify-between gap-3 text-sm">
							<span class="truncate font-semibold text-ink-800">{r.name}</span>
							<span class="font-bold text-ink-950 tabular-nums">{nf.format(r.n)}</span>
						</div>
						<div class="mt-1.5 h-1.5 rounded-full bg-ink-50" aria-hidden="true">
							<div class="h-full rounded-full bg-brand-600" style="width:{Math.max((r.n / top) * 100, 2)}%"></div>
						</div>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="mt-4 text-sm text-ink-500">{emptyText}</p>
		{/if}
	</section>
{/snippet}
