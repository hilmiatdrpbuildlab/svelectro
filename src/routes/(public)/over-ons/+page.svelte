<script lang="ts">
	import About from '$lib/components/public/About.svelte';
	import CtaBand from '$lib/components/public/CtaBand.svelte';
	import Seo from '$lib/components/public/Seo.svelte';
	import TrustBar from '$lib/components/public/TrustBar.svelte';
	import { fmt, t } from '$lib/i18n';

	let { data } = $props();
	const s = $derived(data.settings);
	/** The story's opening, cut at a word boundary to fit a search snippet (~155 characters). */
	function clip(text: string, max = 155) {
		const flat = text.replace(/\s+/g, ' ').trim();
		if (flat.length <= max) return flat;
		const cut = flat.slice(0, max);
		return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.]$/, '')}…`;
	}
	const description = $derived(clip(s.about.body));
</script>

<Seo
	settings={s}
	path="/over-ons"
	title={fmt(t('seo.about.title'), { naam: s.company.name, stad: s.company.city })}
	description={description || s.seo.description}
	image={s.about.imageUrl || undefined}
/>

<About about={s.about} company={s.company} level="h1" />
<TrustBar items={s.trust} projectCount={data.projectCount} />
<CtaBand phone={s.company.phone} />
