<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { t } from '$lib/i18n';

	interface ServiceItem {
		id: string;
		title: string;
		slug: string;
		shortDescription: string;
		iconName: string;
	}
	let { services }: { services: ServiceItem[] } = $props();
</script>

<section class="bg-ink-50 py-20 sm:py-28" aria-labelledby="home-diensten-titel">
	<div class="container-x">
		<div class="grid gap-6 lg:grid-cols-2 lg:items-end">
			<h2 id="home-diensten-titel" class="display text-[clamp(2.4rem,5.5vw,4rem)] text-balance text-ink-950">
				{t('services.title')}
			</h2>
			<p class="max-w-xl text-lg leading-relaxed text-ink-600 lg:justify-self-end">{t('services.intro')}</p>
		</div>

		<ul class="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
			{#each services.slice(0, 8) as s (s.id)}
				<li>
					<a
						href="/diensten#dienst-{s.slug}"
						class="group flex h-full gap-4 rounded-lg bg-white p-5 ring-1 ring-ink-100 transition duration-300 ease-(--ease-snap) hover:-translate-y-0.5 hover:shadow-lg hover:ring-ink-200"
					>
						<span class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-ink-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
							<Icon name={s.iconName} class="h-5 w-5" />
						</span>
						<span class="min-w-0">
							<span class="font-condensed block text-lg leading-tight font-extrabold text-ink-950 uppercase">{s.title}</span>
							<span class="mt-1 line-clamp-2 block text-sm leading-snug text-ink-600">{s.shortDescription}</span>
						</span>
					</a>
				</li>
			{/each}
		</ul>

		<a href="/diensten" class="btn-outline mt-10">
			{t('home.allServices')}
			<Icon name="arrow-right" class="h-4 w-4" />
		</a>
	</div>
</section>
