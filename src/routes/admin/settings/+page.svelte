<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import { optimiseFormImages } from '$lib/client/image';
	import Icon from '$lib/components/Icon.svelte';
	import ImageField from '$lib/components/admin/ImageField.svelte';
	import PageHeader from '$lib/components/admin/PageHeader.svelte';
	import { ICON_NAMES } from '$lib/content';
	import { formatDate, formatDateTime } from '$lib/format';

	let { data, form } = $props();
	const s = $derived(data.settings);
	const ig = $derived(data.instagram);
	let showGuide = $state(false);
	const f = $derived(form as { section?: string; errors?: Record<string, string> } | null);
	const err = (section: string, k: string) => (f?.section === section ? f.errors?.[k] : undefined);

	const sections = [
		{ id: 'hero', label: 'Hero' },
		{ id: 'company', label: 'Bedrijf & contact' },
		{ id: 'instagram', label: 'Instagram' },
		{ id: 'about', label: 'Over ons' },
		{ id: 'trust', label: 'Vertrouwensbalk' },
		{ id: 'seo', label: 'SEO' },
		{ id: 'theme', label: 'Kleur' }
	];

	let saving = $state<string | null>(null);
	const submit =
		(section: string, withImage = false): SubmitFunction =>
		async ({ formData }) => {
			saving = section;
			if (withImage) await optimiseFormImages(formData, 'image', { max: 2000, thumb: false });
			return async ({ update }) => {
				await update({ reset: false });
				saving = null;
			};
		};

	let accent = $state('#d42a00');
	$effect(() => {
		accent = s.theme.accent || '#d42a00';
	});
</script>

<PageHeader title="Instellingen" description="Teksten, contactgegevens en SEO van de website. Wijzigingen zijn binnen een minuut zichtbaar." />

<nav class="-mx-4 mb-6 overflow-x-auto px-4" aria-label="Secties">
	<ul class="flex w-max gap-1">
		{#each sections as sec (sec.id)}
			<li><a href="#{sec.id}" class="inline-flex rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-ink-700 ring-1 ring-ink-200 hover:ring-ink-400">{sec.label}</a></li>
		{/each}
	</ul>
</nav>

{#snippet saveBar(section: string)}
	<div class="flex items-center justify-end border-t border-ink-100 pt-5">
		<button class="btn-primary btn-sm" disabled={saving === section}>{saving === section ? 'Opslaan…' : 'Opslaan'}</button>
	</div>
{/snippet}

{#snippet text(section: string, name: string, label: string, value: string, opts: { hint?: string; type?: string; full?: boolean; max?: number } = {})}
	<div class={opts.full ? 'sm:col-span-2' : ''}>
		<label for="{section}-{name}" class="field-label">{label}</label>
		<input id="{section}-{name}" {name} type={opts.type ?? 'text'} {value} maxlength={opts.max} aria-invalid={err(section, name) ? 'true' : undefined} class="field" />
		{#if err(section, name)}<p class="field-error">{err(section, name)}</p>{:else if opts.hint}<p class="mt-1 text-xs text-ink-500">{opts.hint}</p>{/if}
	</div>
{/snippet}

<div class="space-y-8">
	<!-- HERO -->
	<section id="hero" class="scroll-mt-20 rounded-lg bg-white p-5 ring-1 ring-ink-100 sm:p-6">
		<h2 class="font-condensed text-2xl font-extrabold text-ink-950 uppercase">Hero</h2>
		<p class="mb-5 text-sm text-ink-500">Het eerste wat bezoekers zien.</p>
		<form method="POST" action="?/hero" enctype="multipart/form-data" use:enhance={submit('hero', true)} class="grid gap-5 sm:grid-cols-2">
			{@render text('hero', 'eyebrow', 'Erkenning en regio (naast het telefoonnummer)', s.hero.eyebrow, {
				full: true,
				hint: 'Bv. “Erkend elektricien · Heist-op-den-Berg”. Vermeld enkel wat klopt.'
			})}
			{@render text('hero', 'title', 'Titel (wit)', s.hero.title)}
			{@render text('hero', 'titleAccent', 'Titel (rood, tweede regel)', s.hero.titleAccent)}
			<div class="sm:col-span-2">
				<label for="hero-subtitle" class="field-label">Ondertitel</label>
				<textarea id="hero-subtitle" name="subtitle" rows="3" maxlength="400" class="field">{s.hero.subtitle}</textarea>
			</div>
			{@render text('hero', 'ctaPrimary', 'Knop 1 (offerte)', s.hero.ctaPrimary)}
			{@render text('hero', 'ctaSecondary', 'Knop 2 (realisaties)', s.hero.ctaSecondary)}
			{@render text('hero', 'badge', 'Label op de foto', s.hero.badge, { hint: 'Leeg laten om te verbergen.' })}
			{@render text('hero', 'imageAlt', 'Beschrijving van de foto (alt-tekst)', s.hero.imageAlt)}
			<div class="sm:col-span-2"><ImageField name="image" label="Hero-foto" current={s.hero.imageUrl} /></div>
			<div class="sm:col-span-2">{@render saveBar('hero')}</div>
		</form>
	</section>

	<!-- COMPANY -->
	<section id="company" class="scroll-mt-20 rounded-lg bg-white p-5 ring-1 ring-ink-100 sm:p-6">
		<h2 class="font-condensed text-2xl font-extrabold text-ink-950 uppercase">Bedrijf & contact</h2>
		<p class="mb-5 text-sm text-ink-500">Gebruikt in de header, het contactblok, de footer en de Google-gegevens (JSON-LD).</p>
		<form method="POST" action="?/company" use:enhance={submit('company')} class="grid gap-5 sm:grid-cols-2">
			{@render text('company', 'name', 'Merknaam', s.company.name)}
			{@render text('company', 'legalName', 'Officiële naam', s.company.legalName)}
			{@render text('company', 'tagline', 'Slogan', s.company.tagline)}
			{@render text('company', 'owner', 'Zaakvoerder', s.company.owner)}
			{@render text('company', 'phone', 'Telefoon', s.company.phone, { type: 'tel' })}
			{@render text('company', 'email', 'E-mail', s.company.email, { type: 'email' })}
			{@render text('company', 'street', 'Straat en nummer', s.company.street)}
			<div class="grid grid-cols-[7rem_1fr] gap-3">
				{@render text('company', 'postalCode', 'Postcode', s.company.postalCode)}
				{@render text('company', 'city', 'Gemeente', s.company.city)}
			</div>
			{@render text('company', 'country', 'Land', s.company.country)}
			{@render text('company', 'vat', 'BTW-nummer', s.company.vat)}
			{@render text('company', 'openingHours', 'Openingsuren / bereikbaarheid', s.company.openingHours, { full: true })}
			{@render text('company', 'serviceArea', 'Werkgebied', s.company.serviceArea, { full: true })}
			{@render text('company', 'facebook', 'Facebook', s.company.facebook, { type: 'url' })}
			{@render text('company', 'instagram', 'Instagram', s.company.instagram, { type: 'url' })}
			{@render text('company', 'linkedin', 'LinkedIn', s.company.linkedin, { type: 'url' })}
			<div class="grid grid-cols-2 gap-3">
				{@render text('company', 'latitude', 'Breedtegraad', String(s.company.latitude ?? ''))}
				{@render text('company', 'longitude', 'Lengtegraad', String(s.company.longitude ?? ''))}
			</div>
			<div class="sm:col-span-2">{@render saveBar('company')}</div>
		</form>
	</section>

	<!-- INSTAGRAM -->
	<section id="instagram" class="scroll-mt-20 rounded-lg bg-white p-5 ring-1 ring-ink-100 sm:p-6">
		<h2 class="font-condensed text-2xl font-extrabold text-ink-950 uppercase">Instagram-feed</h2>
		<p class="mb-5 text-sm text-ink-500">
			Toont uw 6 nieuwste Instagram-berichten op de homepage. De feed vernieuwt zichzelf elk uur; de foto's worden op onze
			eigen server bewaard, zodat bezoekers niets van Instagram laden.
		</p>

		{#if ig}
			<div class="grid gap-5">
				<div class="flex flex-wrap items-center gap-3 rounded-md bg-ink-50 p-4">
					<Icon name="instagram" class="h-6 w-6 text-brand-600" />
					<div class="min-w-0 flex-1">
						<p class="font-semibold text-ink-900">Verbonden als <a class="underline underline-offset-2" href="https://www.instagram.com/{ig.username}/" target="_blank" rel="noopener">@{ig.username}</a></p>
						<p class="text-sm text-ink-500">
							{ig.posts.length} berichten
							{#if ig.lastFetchAt}· laatst vernieuwd {formatDateTime(ig.lastFetchAt)}{/if}
							{#if ig.tokenExpiresAt}· toegangscode geldig tot {formatDate(ig.tokenExpiresAt)} (wordt automatisch verlengd){/if}
						</p>
					</div>
					<form method="POST" action="?/instagramToggle" use:enhance={submit('instagram')}>
						<input type="hidden" name="enabled" value={ig.enabled ? '0' : '1'} />
						<button class="btn-outline btn-sm" disabled={saving === 'instagram'}>
							<Icon name={ig.enabled ? 'eye-off' : 'eye'} class="h-4 w-4" />{ig.enabled ? 'Verbergen' : 'Tonen op homepage'}
						</button>
					</form>
				</div>

				{#if ig.lastError}
					<p class="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200" role="alert">
						<strong>Laatste vernieuwing mislukt:</strong> {ig.lastError}
					</p>
				{/if}

				{#if ig.posts.length}
					<ul class="grid grid-cols-3 gap-2 sm:grid-cols-6">
						{#each ig.posts as p (p.id)}
							<li><a href={p.permalink} target="_blank" rel="noopener" class="block aspect-square overflow-hidden rounded-md bg-ink-100"><img src={p.imageUrl} alt="" class="h-full w-full object-cover" loading="lazy" /></a></li>
						{/each}
					</ul>
				{/if}

				<div class="flex flex-wrap gap-2 border-t border-ink-100 pt-5">
					<form method="POST" action="?/instagramRefresh" use:enhance={submit('instagram')}>
						<button class="btn-outline btn-sm" disabled={saving === 'instagram'}>{saving === 'instagram' ? 'Bezig…' : 'Nu vernieuwen'}</button>
					</form>
					<button type="button" class="btn-outline btn-sm" onclick={() => (showGuide = !showGuide)}>Nieuwe toegangscode plakken</button>
					<form
						method="POST"
						action="?/instagramDisconnect"
						use:enhance={({ cancel }) => {
							if (!confirm('Instagram loskoppelen? De feed verdwijnt van de homepage.')) return cancel();
							saving = 'instagram';
							return async ({ update }) => {
								await update({ reset: false });
								saving = null;
							};
						}}
					>
						<button class="btn btn-sm text-brand-700 hover:bg-brand-50"><Icon name="x" class="h-4 w-4" />Loskoppelen</button>
					</form>
				</div>
			</div>
		{/if}

		{#if !ig || showGuide}
			<div class="grid gap-5 {ig ? 'mt-5 border-t border-ink-100 pt-5' : ''}">
				<details class="rounded-md bg-ink-50 p-4 text-sm text-ink-700" open={!ig}>
					<summary class="cursor-pointer font-semibold text-ink-900">Hoe krijg ik een toegangscode?</summary>
					<ol class="mt-3 list-decimal space-y-2 pl-5">
						<li>Zet uw Instagram-account om naar een <strong>professioneel account</strong> (Bedrijf of Creator): Instagram-app → Instellingen → Accounttype en hulpmiddelen.</li>
						<li>Uw webbouwer maakt een app aan op <a class="underline" href="https://developers.facebook.com/apps" target="_blank" rel="noopener">developers.facebook.com</a> met het product <em>Instagram → API-instelling met Instagram-login</em>.</li>
						<li>Voeg uw Instagram-account toe en klik op <em>Token genereren</em>. Meld u aan met uw Instagram-gegevens en geef toestemming.</li>
						<li>Kopieer de lange code en plak ze hieronder. De code is 60 dagen geldig en wordt daarna automatisch verlengd.</li>
					</ol>
				</details>
				<form
					method="POST"
					action="?/instagramConnect"
					use:enhance={() => {
						saving = 'instagram';
						return async ({ result, update }) => {
							await update();
							saving = null;
							if (result.type === 'success') showGuide = false;
						};
					}} class="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
					<div>
						<label for="instagram-token" class="field-label">Toegangscode (access token)</label>
						<input id="instagram-token" name="token" type="password" autocomplete="off" spellcheck="false" class="field font-mono" placeholder="IGAA…" />
					</div>
					<button class="btn-primary btn-sm !min-h-11" disabled={saving === 'instagram'}>{saving === 'instagram' ? 'Verbinden…' : 'Verbinden'}</button>
				</form>
			</div>
		{/if}
	</section>

	<!-- ABOUT -->
	<section id="about" class="scroll-mt-20 rounded-lg bg-white p-5 ring-1 ring-ink-100 sm:p-6">
		<h2 class="font-condensed text-2xl font-extrabold text-ink-950 uppercase">Over ons</h2>
		<p class="mb-5 text-sm text-ink-500">Het verhaal van het bedrijf, met foto en merken.</p>
		<form method="POST" action="?/about" enctype="multipart/form-data" use:enhance={submit('about', true)} class="grid gap-5 sm:grid-cols-2">
			{@render text('about', 'title', 'Titel', s.about.title, { full: true })}
			<div class="sm:col-span-2">
				<label for="about-body" class="field-label">Tekst</label>
				<textarea id="about-body" name="body" rows="7" class="field">{s.about.body}</textarea>
				<p class="mt-1 text-xs text-ink-500">Lege regel = nieuwe alinea.</p>
			</div>
			{@render text('about', 'quote', 'Uitspraak van de zaakvoerder (optioneel)', s.about.quote, {
				full: true,
				hint: 'Eén zin in eigen woorden, bv. waarom u dit werk graag doet. Verschijnt met uw naam onder het verhaal. Leeg laten = niet tonen.'
			})}
			<div class="sm:col-span-2">
				<label for="about-highlights" class="field-label">Troeven (één per regel)</label>
				<textarea id="about-highlights" name="highlights" rows="4" class="field">{s.about.highlights.join('\n')}</textarea>
			</div>
			{@render text('about', 'partners', 'Merken (gescheiden door komma’s)', s.about.partners.join(', '), { full: true })}
			<div class="sm:col-span-2"><ImageField name="image" label="Foto" current={s.about.imageUrl} /></div>
			{@render text('about', 'imageAlt', 'Beschrijving van de foto (alt-tekst)', s.about.imageAlt, { full: true })}
			<div class="sm:col-span-2">{@render saveBar('about')}</div>
		</form>
	</section>

	<!-- TRUST -->
	<section id="trust" class="scroll-mt-20 rounded-lg bg-white p-5 ring-1 ring-ink-100 sm:p-6">
		<h2 class="font-condensed text-2xl font-extrabold text-ink-950 uppercase">Vertrouwensbalk</h2>
		<p class="mb-5 text-sm text-ink-500">Vier troeven onder de hero. Gebruik <code class="rounded bg-ink-50 px-1">{'{projecten}'}</code> in een titel voor het aantal realisaties. Vermeld enkel wat klopt.</p>
		<form method="POST" action="?/trust" use:enhance={submit('trust')} class="space-y-4">
			{#each [0, 1, 2, 3] as i (i)}
				{@const item = s.trust[i]}
				<div class="grid gap-3 rounded-md bg-ink-50 p-4 sm:grid-cols-[1fr_1.4fr_10rem]">
					<div>
						<label for="trust-title-{i}" class="field-label">Titel {i + 1}</label>
						<input id="trust-title-{i}" name="title_{i}" value={item?.title ?? ''} maxlength="60" class="field" />
					</div>
					<div>
						<label for="trust-text-{i}" class="field-label">Tekst</label>
						<input id="trust-text-{i}" name="text_{i}" value={item?.text ?? ''} maxlength="120" class="field" />
					</div>
					<div>
						<label for="trust-icon-{i}" class="field-label">Icoon</label>
						<select id="trust-icon-{i}" name="icon_{i}" class="field">
							{#each ICON_NAMES as n (n)}<option selected={item?.icon === n}>{n}</option>{/each}
						</select>
					</div>
				</div>
			{/each}
			{@render saveBar('trust')}
		</form>
	</section>

	<!-- SEO -->
	<section id="seo" class="scroll-mt-20 rounded-lg bg-white p-5 ring-1 ring-ink-100 sm:p-6">
		<h2 class="font-condensed text-2xl font-extrabold text-ink-950 uppercase">SEO</h2>
		<p class="mb-5 text-sm text-ink-500">Hoe de site verschijnt in Google en bij delen op sociale media.</p>
		<form method="POST" action="?/seo" use:enhance={submit('seo')} class="grid gap-5">
			{@render text('seo', 'title', 'Paginatitel', s.seo.title, { hint: 'Ideaal 50–60 tekens.', max: 90 })}
			<div>
				<label for="seo-description" class="field-label">Metabeschrijving</label>
				<textarea id="seo-description" name="description" rows="3" maxlength="300" aria-invalid={err('seo', 'description') ? 'true' : undefined} class="field">{s.seo.description}</textarea>
				{#if err('seo', 'description')}<p class="field-error">{err('seo', 'description')}</p>{:else}<p class="mt-1 text-xs text-ink-500">Ideaal 140–160 tekens.</p>{/if}
			</div>
			{@render text('seo', 'siteUrl', 'Website-adres', s.seo.siteUrl, { type: 'url', hint: 'Voor canonieke links en de sitemap, bv. https://svelectro.be' })}
			{@render text('seo', 'ogImageUrl', 'Afbeelding bij delen (URL)', s.seo.ogImageUrl, { type: 'url', hint: 'Leeg = de hero-foto.' })}
			<div class="rounded-md bg-ink-50 p-4">
				<p class="text-xs font-bold tracking-wide text-ink-500 uppercase">Voorbeeld in Google</p>
				<p class="mt-2 truncate text-sm text-ink-600">{s.seo.siteUrl.replace(/^https?:\/\//, '')}</p>
				<p class="truncate text-lg text-[#1a0dab]">{s.seo.title}</p>
				<p class="line-clamp-2 text-sm text-ink-700">{s.seo.description}</p>
			</div>
			{@render saveBar('seo')}
		</form>
	</section>

	<!-- THEME -->
	<section id="theme" class="scroll-mt-20 rounded-lg bg-white p-5 ring-1 ring-ink-100 sm:p-6">
		<h2 class="font-condensed text-2xl font-extrabold text-ink-950 uppercase">Accentkleur</h2>
		<p class="mb-5 text-sm text-ink-500">Kleur van knoppen en links. De standaard (#D42A00) is het SV Electro-rood, donker genoeg voor leesbare witte tekst.</p>
		<form method="POST" action="?/theme" use:enhance={submit('theme')} class="flex flex-wrap items-end gap-4">
			<div>
				<label for="accent" class="field-label">Kleur</label>
				<div class="flex items-center gap-2">
					<input type="color" bind:value={accent} class="h-11 w-14 cursor-pointer rounded-md border border-ink-200" aria-label="Kleur kiezen" />
					<input id="accent" name="accent" bind:value={accent} class="field !w-32 font-mono" />
				</div>
			</div>
			<span class="btn text-white" style="background:{accent}">Voorbeeldknop</span>
			<button class="btn-primary btn-sm" disabled={saving === 'theme'}>Opslaan</button>
			<button name="reset" value="1" class="btn-outline btn-sm"><Icon name="x" class="h-4 w-4" />Standaard</button>
		</form>
	</section>
</div>
