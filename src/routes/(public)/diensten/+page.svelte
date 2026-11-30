<script lang="ts">
	import CtaBand from '$lib/components/public/CtaBand.svelte';
	import Seo from '$lib/components/public/Seo.svelte';
	import Services from '$lib/components/public/Services.svelte';
	import { fmt, t } from '$lib/i18n';

	let { data } = $props();
	const s = $derived(data.settings);
	const vars = $derived({
		naam: s.company.name,
		bedrijf: s.company.legalName,
		stad: s.company.city,
		diensten: data.services
			.slice(0, 5)
			.map((x) => x.title)
			.join(', ')
	});
</script>

<Seo
	settings={s}
	path="/diensten"
	title={fmt(t('seo.services.title'), vars)}
	description={fmt(t('seo.services.description'), vars)}
	image={data.services.find((x) => x.coverImageUrl)?.coverImageUrl ?? undefined}
	services={data.services}
/>

<Services services={data.services} level="h1" />
<CtaBand phone={s.company.phone} />
