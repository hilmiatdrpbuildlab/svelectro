<script lang="ts">
	import CtaBand from '$lib/components/public/CtaBand.svelte';
	import Hero from '$lib/components/public/Hero.svelte';
	import InstagramFeed from '$lib/components/public/InstagramFeed.svelte';
	import ProjectsTeaser from '$lib/components/public/ProjectsTeaser.svelte';
	import Seo from '$lib/components/public/Seo.svelte';
	import ServicesTeaser from '$lib/components/public/ServicesTeaser.svelte';
	import Testimonials from '$lib/components/public/Testimonials.svelte';
	import TrustBar from '$lib/components/public/TrustBar.svelte';

	let { data } = $props();
	const s = $derived(data.settings);
</script>

<Seo settings={s} services={data.services} />

<Hero hero={s.hero} company={s.company} />
<TrustBar items={s.trust} projectCount={data.projectCount} />
{#if data.services.length}<ServicesTeaser services={data.services} />{/if}
{#if data.featuredProjects.length}<ProjectsTeaser projects={data.featuredProjects} />{/if}
{#if data.testimonials.length}<Testimonials reviews={data.testimonials} />{/if}
{#if data.instagram}<InstagramFeed {...data.instagram} />{/if}
<CtaBand phone={s.company.phone} />
