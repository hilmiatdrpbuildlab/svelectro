<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { t } from '$lib/i18n';

	interface ProjectItem {
		id: string;
		title: string;
		slug: string;
		category: string;
		location: string | null;
		images: { imageUrl: string; thumbUrl: string | null; caption: string; width: number | null; height: number | null }[];
	}
	let { projects }: { projects: ProjectItem[] } = $props();
</script>

<section class="bg-white py-20 sm:py-28" aria-labelledby="home-realisaties-titel">
	<div class="container-x">
		<div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
			<div class="max-w-2xl">
				<h2 id="home-realisaties-titel" class="display text-[clamp(2.4rem,5.5vw,4rem)] text-balance text-ink-950">
					{t('projects.title')}
				</h2>
				<p class="mt-4 text-lg text-ink-600">{t('projects.intro')}</p>
			</div>
			<a href="/realisaties" class="btn-outline hidden shrink-0 lg:inline-flex">
				{t('home.allProjects')}
				<Icon name="arrow-right" class="h-4 w-4" />
			</a>
		</div>

		<ul class="mt-12 grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[16rem] sm:gap-4 lg:grid-cols-4">
			{#each projects as p, i (p.id)}
				{@const cover = p.images[0]}
				<li class={i === 0 ? 'col-span-2 row-span-2' : i === 3 ? 'col-span-2' : ''}>
					<a
						href="/realisaties?project={encodeURIComponent(p.slug)}"
						class="group relative block h-full w-full overflow-hidden rounded-lg bg-ink-800"
					>
						<img
							src={i === 0 ? cover.imageUrl : (cover.thumbUrl ?? cover.imageUrl)}
							alt={cover.caption || p.title}
							loading="lazy"
							decoding="async"
							width={cover.width ?? undefined}
							height={cover.height ?? undefined}
							class="absolute inset-0 h-full w-full object-cover transition duration-700 ease-(--ease-snap) group-hover:scale-[1.05]"
						/>
						<span class="absolute inset-0 bg-gradient-to-t from-ink-950/95 via-ink-950/40 to-transparent"></span>
						<span class="absolute top-3 left-3 rounded-sm bg-white px-2 py-1 text-xs leading-tight font-bold tracking-wide text-ink-900 uppercase">
							{p.category}
						</span>
						<span class="absolute inset-x-0 bottom-0 p-3 sm:p-5">
							<span class="font-condensed block leading-tight font-extrabold text-balance text-white uppercase hyphens-auto {i === 0 ? 'text-2xl sm:text-3xl' : 'text-base sm:text-xl'}">
								{p.title}
							</span>
							{#if p.location}
								<span class="mt-1 flex items-center gap-1 text-sm text-ink-100">
									<Icon name="map-pin" class="h-3.5 w-3.5 text-brand-400" />{p.location}
								</span>
							{/if}
						</span>
					</a>
				</li>
			{/each}
		</ul>

		<a href="/realisaties" class="btn-outline mt-8 lg:hidden">
			{t('home.allProjects')}
			<Icon name="arrow-right" class="h-4 w-4" />
		</a>
	</div>
</section>
