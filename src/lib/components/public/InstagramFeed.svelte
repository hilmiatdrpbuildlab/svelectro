<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { t } from '$lib/i18n';

	interface Post {
		id: string;
		permalink: string;
		caption: string;
		mediaType: string;
		imageUrl: string;
	}
	let { username, profileUrl, posts }: { username: string; profileUrl: string; posts: Post[] } = $props();

	/** First line of the caption, without hashtags, as alt text. */
	const altOf = (p: Post) =>
		p.caption
			.split('\n')[0]
			.replace(/#[\p{L}\p{N}_]+/gu, '')
			.trim()
			.slice(0, 140) || `Instagram-bericht van @${username}`;
</script>

<section class="bg-white py-20 sm:py-28" aria-labelledby="instagram-titel">
	<div class="container-x">
		<div class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<h2 id="instagram-titel" class="display text-[clamp(2.4rem,5.5vw,4rem)] text-balance text-ink-950">
					{t('instagram.title')}
				</h2>
				<p class="mt-3 text-lg text-ink-600">{t('instagram.intro')}</p>
			</div>
			<a href={profileUrl} target="_blank" rel="noopener" class="btn-outline shrink-0" data-track="instagram">
				<Icon name="instagram" class="h-4 w-4" />@{username}
			</a>
		</div>

		<ul class="mt-10 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
			{#each posts as p (p.id)}
				<li>
					<a
						href={p.permalink}
						target="_blank"
						rel="noopener"
						data-track="instagram-post"
						class="group relative block aspect-square overflow-hidden rounded-md bg-ink-100"
					>
						<img
							src={p.imageUrl}
							alt={altOf(p)}
							loading="lazy"
							decoding="async"
							class="h-full w-full object-cover transition duration-500 ease-(--ease-snap) group-hover:scale-[1.04]"
						/>
						<span class="absolute inset-0 bg-ink-950/0 transition group-hover:bg-ink-950/25"></span>
						{#if p.mediaType === 'VIDEO'}
							<Icon name="play" class="absolute top-2 right-2 h-5 w-5 text-white drop-shadow" filled stroke={0} label="Video" />
						{:else if p.mediaType === 'CAROUSEL_ALBUM'}
							<Icon name="image" class="absolute top-2 right-2 h-5 w-5 text-white drop-shadow" label="Meerdere foto's" />
						{/if}
						<span class="sr-only">{t('instagram.open')}</span>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</section>
