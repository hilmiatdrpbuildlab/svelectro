<script lang="ts">
	import { page } from '$app/state';
	import CtaBand from '$lib/components/public/CtaBand.svelte';
	import Portfolio from '$lib/components/public/Portfolio.svelte';
	import Seo from '$lib/components/public/Seo.svelte';
	import { fmt, t } from '$lib/i18n';

	let { data } = $props();
	const s = $derived(data.settings);
	const vars = $derived({ naam: s.company.name, bedrijf: s.company.legalName, stad: s.company.city });
	const sel = $derived(data.selected);
	// Share links point at the address the visitor is on (workers.dev now, svelectro.be after the move).
	const shareBase = $derived(page.url.origin);
</script>

<!-- A shared project link (?project=…) previews that project's photo and title; canonical stays /realisaties. -->
<Seo
	settings={s}
	path="/realisaties"
	title={sel ? `${sel.title} | ${s.company.name}` : fmt(t('seo.projects.title'), vars)}
	description={sel?.summary || fmt(t('seo.projects.description'), vars)}
	image={sel?.image || data.projects[0]?.images[0]?.imageUrl}
	ogPath={sel ? `/realisaties?project=${encodeURIComponent(sel.slug)}` : undefined}
/>

{#if data.projects.length}
	<Portfolio projects={data.projects} level="h1" initialSlug={sel?.slug ?? null} {shareBase} />
{:else}
	<section class="container-x py-24">
		<h1 class="display text-5xl text-ink-950">{t('projects.title')}</h1>
		<p class="mt-4 text-lg text-ink-600">{t('projects.empty')}</p>
	</section>
{/if}
<CtaBand phone={s.company.phone} />
