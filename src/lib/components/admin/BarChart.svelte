<script lang="ts">
	/**
	 * Single-series column chart (one hue, no legend: the title names the series).
	 * Each column is a focusable hit target the full chart height, with a tooltip on hover
	 * and keyboard focus. Every value is also in the table view below the chart.
	 */
	let {
		points,
		label,
		formatDate
	}: { points: { date: string; value: number }[]; label: string; formatDate: (d: string) => string } = $props();

	/** A round axis maximum: 1, 2, 5 × 10ⁿ steps. */
	function niceMax(v: number) {
		if (v <= 4) return 4;
		const pow = 10 ** Math.floor(Math.log10(v));
		for (const m of [1, 2, 2.5, 5, 10]) if (m * pow >= v) return m * pow;
		return 10 * pow;
	}
	const max = $derived(niceMax(Math.max(...points.map((p) => p.value), 0)));
	const ticks = $derived([max, max / 2, 0]);
	const fmt = (n: number) => new Intl.NumberFormat('nl-BE', { maximumFractionDigits: 1 }).format(n);

	let active = $state<number | null>(null);
	const xLabels = $derived(
		points.length ? [0, Math.floor((points.length - 1) / 2), points.length - 1].filter((v, i, arr) => arr.indexOf(v) === i) : []
	);
	let showTable = $state(false);
</script>

<div>
	<div class="relative grid grid-cols-[2.5rem_1fr] gap-x-2">
		<!-- Y axis: recessive labels and hairline grid -->
		<div class="relative h-56" aria-hidden="true">
			{#each ticks as tk (tk)}
				<span class="absolute right-0 -translate-y-1/2 text-xs text-ink-400 tabular-nums" style="top:{100 - (tk / max) * 100}%">{fmt(tk)}</span>
			{/each}
		</div>
		<div class="relative h-56">
			{#each ticks as tk (tk)}
				<span class="absolute inset-x-0 border-t {tk === 0 ? 'border-ink-300' : 'border-dashed border-ink-100'}" style="top:{100 - (tk / max) * 100}%" aria-hidden="true"></span>
			{/each}
			<ul class="absolute inset-0 flex items-stretch" aria-label={label}>
				{#each points as p, i (p.date)}
					<li class="relative flex-1">
						<button
							type="button"
							class="group flex h-full w-full items-end px-px focus-visible:outline-2 focus-visible:outline-offset-0"
							onpointerenter={() => (active = i)}
							onpointerleave={() => (active = null)}
							onfocus={() => (active = i)}
							onblur={() => (active = null)}
							aria-label="{formatDate(p.date)}: {p.value} {label.toLowerCase()}"
						>
							{#if p.value > 0}
								<span
									class="block w-full rounded-t-[4px] bg-brand-600 transition-opacity {active !== null && active !== i ? 'opacity-55' : ''}"
									style="height:{(p.value / max) * 100}%"
								></span>
							{/if}
						</button>
						{#if active === i}
							<div
								class="pointer-events-none absolute bottom-full z-10 mb-2 w-max rounded-md bg-ink-950 px-3 py-2 text-white shadow-lg {i < points.length / 2
									? 'left-0'
									: 'right-0'}"
								role="status"
							>
								<p class="text-base font-bold tabular-nums">{p.value}</p>
								<p class="text-xs text-ink-300">{formatDate(p.date)}</p>
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		</div>
		<div></div>
		<div class="relative mt-2 h-4 text-xs text-ink-500" aria-hidden="true">
			{#each xLabels as xi (xi)}
				<span
					class="absolute whitespace-nowrap {xi === 0 ? 'left-0' : xi === points.length - 1 ? 'right-0' : '-translate-x-1/2'}"
					style={xi !== 0 && xi !== points.length - 1 ? `left:${((xi + 0.5) / points.length) * 100}%` : ''}
				>
					{formatDate(points[xi].date)}
				</span>
			{/each}
		</div>
	</div>

	<button type="button" class="mt-4 text-sm font-semibold text-brand-600 hover:underline" onclick={() => (showTable = !showTable)} aria-expanded={showTable}>
		{showTable ? 'Verberg tabel' : 'Toon als tabel'}
	</button>
	{#if showTable}
		<div class="mt-3 max-h-72 overflow-y-auto rounded-md ring-1 ring-ink-100">
			<table class="w-full text-sm">
				<thead class="sticky top-0 bg-ink-50 text-left text-ink-500">
					<tr><th class="px-3 py-2 font-semibold">Periode</th><th class="px-3 py-2 text-right font-semibold">{label}</th></tr>
				</thead>
				<tbody class="divide-y divide-ink-100">
					{#each points as p (p.date)}
						<tr><td class="px-3 py-1.5">{formatDate(p.date)}</td><td class="px-3 py-1.5 text-right tabular-nums">{p.value}</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
