<script lang="ts">
	// Every publication of the lab's record as one dot, stacked over its year. A chosen research
	// area (and kind) lights its dots and lets the others fall back. The values are the record's
	// own: the year and kind of each publication, and the areas its title falls in.
	import type { Attachment } from 'svelte/attachments';
	import { t } from '#lib/site/copy.js';
	import { recent, topicsOf, type TopicId } from '#lib/site/topics.js';
	import type { Work, WorkType } from '#lib/site/works.js';
	import { getSite } from './context.js';
	import { say } from './copy.js';

	let { area = 'all', type = 'all' }: { area?: TopicId | 'all'; type?: WorkType | 'all' } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const first = Math.min(...recent.map((w) => w.year));
	const last = Math.max(...recent.map((w) => w.year));
	const years = Array.from({ length: last - first + 1 }, (_, i) => first + i);
	const kinds: WorkType[] = ['journal', 'conference', 'other'];
	const columns = years.map((year) => kinds.flatMap((k) => recent.filter((w) => w.year === year && w.type === k)));
	const tallest = Math.max(...columns.map((c) => c.length));
	const areasOf = new Map(recent.map((w) => [w, topicsOf(w)]));

	/** a phone window draws the same dots closer together */
	let compact = $state(false);
	const g = $derived(compact ? { dx: 21, dy: 11, r: 3.6, pad: 6, text: 10.5, foot: 22 } : { dx: 47, dy: 17, r: 5.4, pad: 10, text: 12.5, foot: 30 });
	const W = $derived(years.length * g.dx + 2 * g.pad);
	const H = $derived(tallest * g.dy + g.foot + 8);
	const base = $derived(H - g.foot);

	const lit = (w: Work) => (area === 'all' || areasOf.get(w)!.includes(area)) && (type === 'all' || w.type === type);
	const chosen = $derived(area !== 'all' || type !== 'all');

	let over: Work | null = $state(null);
	const all = columns.flat();
	const watch: Attachment<SVGSVGElement> = (svg) => {
		const small = matchMedia('(max-width: 700px)');
		const fit = () => (compact = small.matches);
		fit();
		small.addEventListener('change', fit);
		const move = (e: PointerEvent) => {
			const i = (e.target as Element).getAttribute?.('data-i');
			over = i === null || i === undefined ? null : all[Number(i)];
		};
		const leave = () => (over = null);
		svg.addEventListener('pointermove', move);
		svg.addEventListener('pointerdown', move);
		svg.addEventListener('pointerleave', leave);
		return () => {
			small.removeEventListener('change', fit);
			svg.removeEventListener('pointermove', move);
			svg.removeEventListener('pointerdown', move);
			svg.removeEventListener('pointerleave', leave);
		};
	};
</script>

<figure class="dots" class:chosen>
	<svg viewBox="0 0 {W} {H}" role="img" aria-label={say.dotsLabel[lang](recent.length, first, last)} {@attach watch}>
		<line x1={g.pad} x2={W - g.pad} y1={base + 0.5} y2={base + 0.5} class="base" />
		{#each years as year, i (year)}
			{#if (year - first) % (compact ? 4 : 2) === 0 || year === last}
				<text x={g.pad + (i + 0.5) * g.dx} y={H - 6} font-size={g.text} text-anchor="middle">{year}</text>
			{/if}
		{/each}
		{#each columns as column, i (years[i])}
			{#each column as w, j (w.title + w.venue)}
				<circle
					data-i={all.indexOf(w)}
					cx={g.pad + (i + 0.5) * g.dx}
					cy={base - (j + 0.5) * g.dy - 2}
					r={w.type === 'other' ? g.r * 0.62 : g.r}
					class={w.type}
					class:lit={lit(w)}
					class:over={over === w}
				/>
			{/each}
		{/each}
	</svg>
	<figcaption>
		{#if over}
			<span class="what" lang="en"><b>{over.year}</b> {over.title}</span>
		{:else}
			<span class="key">
				<span><i class="journal"></i>{t.types.journal[lang]}</span>
				<span><i class="conference"></i>{t.types.conference[lang]}</span>
				<span><i class="other"></i>{t.types.other[lang]}</span>
			</span>
		{/if}
	</figcaption>
</figure>

<style>
	.dots {
		margin: 0;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	.base {
		stroke: var(--rule);
		stroke-width: 1;
		stroke-dasharray: 1 4;
	}
	text {
		fill: var(--ink-3);
		font-family: var(--body);
		font-variant-numeric: tabular-nums;
	}
	circle {
		fill: var(--ink);
		stroke: var(--ink);
		stroke-width: 1.3;
		opacity: 0.86;
		transition:
			opacity 0.35s,
			fill 0.35s,
			stroke 0.35s;
	}
	circle.conference {
		fill: transparent;
	}
	/* a choice has been made: its dots take the lamp colour, the rest fall back */
	.chosen circle {
		opacity: 0.2;
	}
	.chosen circle.lit {
		opacity: 1;
		fill: var(--amber);
		stroke: var(--amber);
	}
	.chosen circle.lit.conference {
		fill: transparent;
	}
	circle.over {
		opacity: 1;
		stroke: var(--amber);
		stroke-width: 3;
	}
	figcaption {
		min-height: 3.1em;
		margin-top: 10px;
		font-size: 14px;
		line-height: 1.45;
		color: var(--ink-2);
	}
	.what {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		max-width: 76ch;
	}
	.what b {
		margin-right: 8px;
		font-weight: 560;
		color: var(--amber);
		font-variant-numeric: tabular-nums;
	}
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 22px;
		color: var(--ink-3);
	}
	.key span {
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}
	.key i {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		border: 1.3px solid var(--ink-2);
		background: var(--ink-2);
	}
	.key i.conference {
		background: none;
	}
	.key i.other {
		width: 6px;
		height: 6px;
	}
	@media (prefers-reduced-motion: reduce) {
		circle {
			transition: none;
		}
	}
</style>
