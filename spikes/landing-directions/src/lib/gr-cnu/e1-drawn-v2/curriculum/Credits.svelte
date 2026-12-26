<script lang="ts">
	// The credits asked for, a block for each course of the usual credits, in the colours the map has for them. For one who had some
	// before, those stand first, hatched: of the first round they count, of the second they do not — each core course one had
	// takes the place of one of those asked for, and one general one more comes in at the end, so that what is taken once one is
	// in, over the heavy line, is always as long.
	import Phrases from '../Phrases.svelte';
	import { plain, type Programme } from '../programme.js';
	import { choice, theNeed, theShut, theWay } from './choice.svelte.js';
	import { MAP } from './copy.js';

	let { plan }: { plan: Programme } = $props();
	const one = $derived(plan.heavy.rest);
	const need = $derived(theNeed());
	const way = $derived.by(() => {
		const w = theWay();
		return typeof w === 'object' ? w : undefined;
	});
	/** With all of the first round had, or all of the core, there is none left to take, and no way in. */
	const shut = $derived(theShut());
	const parts = $derived([
		{
			id: 'base',
			name: MAP.kinds.base,
			all: shut.includes('base') ? '' : `${plan.credits.base}학점`,
			was: (shut.includes('base') ? need?.was.base : need?.back) ?? 0,
			as: shut.includes('base') ? '이수' : '인정',
			of: shut.includes('base') ? [] : [{ kind: 'base', name: '새로', n: need?.need.base ?? plan.credits.base }],
			line: need ? MAP.why.base(need.back, need.left.base.length) : []
		},
		{
			id: 'deep',
			name: '심화',
			all: shut.includes('core') ? '' : need ? MAP.once : `${plan.credits.deep}학점`,
			was: need?.was.core ?? 0,
			as: '이수',
			of: shut.includes('core')
				? []
				: [
						{ kind: 'core', name: '코어', n: way?.sum.core ?? need?.need.core ?? plan.credits.core },
						{ kind: 'general', name: '일반', n: way?.sum.general ?? need?.need.general ?? plan.credits.general }
					],
			line: need ? MAP.why.deep(need.was.core / one, need.left.core.map((i) => plain(i.name))) : MAP.why.more
		}
	]);
	const cells = (p: (typeof parts)[number]) => [...Array(p.was / one).fill('was'), ...p.of.flatMap((o) => Array(o.n / one).fill(o.kind))] as string[];
</script>

<div class="credits" class:asked={choice.start !== undefined}>
	{#each parts as p (p.id)}
		{@const was = p.was / one}
		<div class="part {p.id}" style:--room={Math.max(p.id === 'base' ? plan.credits.base / one : 0, cells(p).length)}>
			<p class="name"><b>{p.name}</b> {p.all}</p>
			<div class="bar" aria-hidden="true">
				{#each cells(p) as kind, i (i)}<i class={kind} style:--i={i}></i>{/each}
				<span class="in" style:--from={was} style:--n={cells(p).length - was}></span>
			</div>
			{#if was || p.of.length > 1}
				<ul>
					{#if was}<li style:--n={was}><b>{p.as}</b> <span>{p.was}학점</span></li>{/if}
					{#each p.of as o (o.kind)}{#if o.n}<li style:--n={o.n / one}><b>{o.name}</b> <span>{o.n}학점</span></li>{/if}{/each}
				</ul>
			{/if}
			{#if p.line.length}<p class="line"><Phrases of={p.line} /></p>{/if}
		</div>
	{/each}
</div>

<style>
	.credits {
		--ease: 0.55s cubic-bezier(0.3, 0.1, 0.16, 1);
		display: flex;
		gap: 36px;
		margin-top: clamp(20px, 2vw, 30px);
		font-size: var(--fs-small);
		line-height: 1.5;
	}
	/* three of the first round, or as many as one had when there is none left; and eight at the most of the second */
	.part {
		--cell: calc(100% / var(--room));
		flex: 3 1 0;
		min-width: 0;
	}
	.deep {
		--cell: calc(100% / 8);
		flex-grow: 8;
	}
	.name {
		font-size: 15px;
		color: var(--paper-ink-2);
	}
	b {
		font-weight: var(--fw-item);
		color: var(--paper-ink);
	}
	.bar {
		position: relative;
		height: 31px;
		margin: 8px 0;
	}
	i {
		position: absolute;
		top: 0;
		left: calc(var(--i) * var(--cell));
		width: calc(var(--cell) - 3px);
		height: 24px;
		transition: background-color 0.4s;
		animation: come 0.45s cubic-bezier(0.2, 0.7, 0.2, 1) backwards;
	}
	@keyframes come {
		from {
			opacity: 0;
			transform: translateX(40%);
		}
	}
	.was {
		background: var(--paper) repeating-linear-gradient(135deg, rgb(43 48 55 / 0.3) 0 1px, transparent 1px 6px);
	}
	i.base {
		background-color: #cfc8b9;
	}
	i.general {
		background-color: #e6bd93;
	}
	i.core {
		background-color: var(--lamp-deep);
	}
	/* what is taken once one is in: the same line the terms on the map stand on */
	.in {
		position: absolute;
		bottom: 0;
		left: calc(var(--from) * var(--cell));
		width: calc(var(--n) * var(--cell) - 3px);
		height: 4px;
		background: var(--paper-ink);
		opacity: 0;
		transition:
			left var(--ease),
			width var(--ease),
			opacity 0.3s;
	}
	.asked .in {
		opacity: 1;
	}
	ul {
		display: flex;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		flex: none;
		width: calc(var(--n) * var(--cell));
		color: var(--paper-ink-2);
		white-space: nowrap;
	}
	.line {
		margin-top: 8px;
		font-size: var(--fs-body);
		line-height: 1.6;
		color: var(--paper-ink-2);
	}
	@media (max-width: 960px) {
		.credits {
			display: block;
		}
		.part {
			--cell: calc(100% / 8);
		}
		.part + .part {
			margin-top: 22px;
		}
	}
	@media (max-width: 720px) {
		li {
			letter-spacing: -0.02em;
		}
		li :is(b, span) {
			display: block;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		i,
		.in {
			transition: none;
			animation: none;
		}
	}
</style>
