<script lang="ts">
	import Contact from '$lib/components/public/Contact.svelte';
	import Seo from '$lib/components/public/Seo.svelte';
	import { fmt, t } from '$lib/i18n';

	let { data, form } = $props();
	const s = $derived(data.settings);
	const vars = $derived({ naam: s.company.name, bedrijf: s.company.legalName, stad: s.company.city, telefoon: s.company.phone });
</script>

<Seo
	settings={s}
	path="/contact"
	title={fmt(t('seo.contact.title'), vars)}
	description={fmt(t('seo.contact.description'), vars)}
/>

<Contact company={s.company} serviceTitles={data.serviceNav.map((x) => x.title)} {form} level="h1" />
