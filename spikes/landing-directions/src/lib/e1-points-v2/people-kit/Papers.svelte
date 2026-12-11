<script lang="ts">
	// A member's publications: the kinds in their order (journal articles, conference papers, other),
	// and in each the years, newest first, beside the papers (above them where the column is narrow).
	// Each paper is the site's own row, with where it appeared under the title and set to break only
	// where the meaning does. A kind with no paper is not shown.
	import { t } from '#lib/site/copy.js';
	import type { Lang } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';
	import PaperRow from './PaperRow.svelte';

	let { works, lang }: { works: Work[]; lang: Lang } = $props();

	const kinds = ['journal', 'conference', 'other'] as const;
	const byYear = (list: Work[]) => {
		const by: { year: number; items: Work[] }[] = [];
		for (const w of list) {
			const last = by.at(-1);
			if (last && last.year === w.year) last.items.push(w);
			else by.push({ year: w.year, items: [w] });
		}
		return by;
	};
	const parts = $derived(kinds.map((id) => ({ id, years: byYear(works.filter((w) => w.type === id)) })).filter((k) => k.years.length > 0));
</script>

<div class="papers">
	{#each parts as k (k.id)}
		<section class="kind">
			<h3>{t.pubKinds[k.id][lang]}</h3>
			{#each k.years as y (y.year)}
				<div class="in-year">
					<p class="yr">{y.year}</p>
					<ul class="rows">
						{#each y.items as w (w.title + w.venue)}
							<PaperRow work={w} />
						{/each}
					</ul>
				</div>
			{/each}
		</section>
	{/each}
</div>

<style>
	.kind + .kind {
		margin-top: 48px;
	}
	h3 {
		margin-bottom: 14px;
		font-size: 14px;
		line-height: 1.3;
		font-weight: 520;
		letter-spacing: 0.01em;
		color: var(--ink-3);
	}
	.in-year {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr);
		gap: 0 20px;
	}
	.in-year + .in-year {
		margin-top: 18px;
	}
	.yr {
		padding-top: 21px;
		font-family: var(--display);
		font-size: 17px;
		line-height: 1.3;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}
	/* where the column is narrow, the year goes above its papers and the papers take the width */
	.papers {
		container-type: inline-size;
	}
	@container (max-width: 640px) {
		.in-year {
			grid-template-columns: 1fr;
		}
		.yr {
			padding-top: 6px;
		}
	}
</style>
