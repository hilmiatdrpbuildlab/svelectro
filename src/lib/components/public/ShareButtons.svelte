<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { t } from '$lib/i18n';

	/**
	 * Plain share links: nothing from Facebook or WhatsApp loads until the visitor clicks, so
	 * no third-party scripts or cookies. On phones the native share sheet is offered first.
	 */
	let { url, title, tone = 'dark' }: { url: string; title: string; tone?: 'dark' | 'light' } = $props();

	let canShare = $state(false);
	let copied = $state(false);
	$effect(() => {
		canShare = typeof navigator.share === 'function' && matchMedia('(hover: none)').matches;
	});

	const facebook = $derived(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`);
	const whatsapp = $derived(`https://wa.me/?text=${encodeURIComponent(`${title}: ${url}`)}`);

	async function nativeShare() {
		try {
			await navigator.share({ title, url });
		} catch {
			/* cancelled */
		}
	}

	async function copy() {
		try {
			await navigator.clipboard.writeText(url);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			prompt(t('share.copyPrompt'), url);
		}
	}

	const btn = $derived(
		`inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold ring-1 transition ring-inset ${
			tone === 'dark' ? 'text-ink-100 ring-white/20 hover:bg-white/10 hover:text-white' : 'text-ink-700 ring-ink-200 hover:ring-ink-400'
		}`
	);
</script>

<div>
	<p class="text-sm font-semibold {tone === 'dark' ? 'text-ink-300' : 'text-ink-600'}">{t('share.title')}</p>
	<div class="mt-3 flex flex-wrap gap-2">
		{#if canShare}
			<button type="button" class={btn} onclick={nativeShare} data-track="share-native">
				<Icon name="share" class="h-4 w-4" />{t('share.native')}
			</button>
		{/if}
		<a href={facebook} target="_blank" rel="noopener" class={btn} data-track="share-facebook">
			<Icon name="facebook" class="h-4 w-4" />Facebook
		</a>
		<a href={whatsapp} target="_blank" rel="noopener" class={btn} data-track="share-whatsapp">
			<Icon name="whatsapp" class="h-4 w-4" />WhatsApp
		</a>
		<button type="button" class={btn} onclick={copy} data-track="share-copy">
			<Icon name={copied ? 'check' : 'link'} class="h-4 w-4" />
			<span aria-live="polite">{copied ? t('share.copied') : t('share.copy')}</span>
		</button>
	</div>
</div>
