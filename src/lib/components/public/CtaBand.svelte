<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { telHref } from '$lib/content';
	import { t } from '$lib/i18n';
	import { QUOTE_PATH } from '$lib/quote';

	/** Closing call to action on every page except /contact. */
	let { phone }: { phone: string } = $props();
</script>

<section class="relative isolate overflow-hidden bg-ink-950 py-16 text-white sm:py-20" aria-labelledby="cta-titel">
	<div class="bg-blueprint absolute inset-0 -z-10 opacity-60" aria-hidden="true"></div>
	<div class="container-x flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
		<div class="max-w-2xl">
			<h2 id="cta-titel" class="display text-[clamp(2.2rem,5vw,3.5rem)] text-balance">{t('cta.title')}</h2>
			<p class="mt-4 text-lg leading-relaxed text-ink-200">{t('cta.text')}</p>
		</div>
		<div class="flex shrink-0 flex-col gap-3 sm:flex-row">
			<a href={QUOTE_PATH} class="btn-primary text-base">
				{t('nav.cta')}
				<Icon name="arrow-right" class="h-4 w-4" />
			</a>
			<a href={telHref(phone)} class="btn-ghost-light text-base">
				<Icon name="phone" class="h-4 w-4 text-brand-500" />
				<span class="tabular-nums">{phone}</span>
			</a>
		</div>
	</div>
</section>
