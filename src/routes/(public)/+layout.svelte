<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { installClickTracking, trackPageview } from '$lib/client/track';
	import Footer from '$lib/components/public/Footer.svelte';
	import Header from '$lib/components/public/Header.svelte';
	import MobileBar from '$lib/components/public/MobileBar.svelte';

	let { data, children } = $props();
	const company = $derived(data.settings.company);
	const accent = $derived(/^#[0-9a-f]{6}$/i.test(data.settings.theme.accent) ? data.settings.theme.accent : '');

	// Cookieless statistics (see lib/client/track.ts and /admin/statistieken).
	afterNavigate(({ to }) => {
		if (to?.url) trackPageview(to.url);
	});
	$effect(() => installClickTracking());
</script>

<svelte:head>
	{#if accent}
		{@html `<style>:root{--brand-accent:${accent}}</style>`}
	{/if}
</svelte:head>

<Header {company} />
<main id="inhoud">
	{@render children()}
</main>
<Footer {company} services={data.serviceNav} />
<MobileBar phone={company.phone} />
