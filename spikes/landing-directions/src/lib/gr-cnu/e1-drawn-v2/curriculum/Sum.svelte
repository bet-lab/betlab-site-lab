<script lang="ts">
	// The credits asked for, a block for each three of them, in the colours the map has for them; and on somebody's own way, how
	// many of each it takes, with those that count from before hatched as the map has them.
	import type { Programme } from '../programme.js';
	import { MAP } from './copy.js';
	import type { Way } from './planner.js';

	let { plan, way }: { plan: Programme; way: Way | undefined } = $props();
	const one = $derived(plan.heavy.rest);
	const parts = $derived([
		{ kind: 'base' as const, was: way?.back ?? 0, n: way ? way.sum.base : plan.credits.base, asks: `${plan.credits.base}학점` },
		{ kind: 'general' as const, was: 0, n: way ? way.sum.general : plan.credits.general, asks: `${plan.credits.general}학점 이상` },
		{ kind: 'core' as const, was: 0, n: way ? way.sum.core : plan.credits.core, asks: `${plan.credits.core}학점 이상` }
	]);
</script>

<ul>
	{#each parts as p (p.kind)}
		{@const all = (p.was + p.n) / one}
		<li class={p.kind} class:none={!all} style:flex-grow={all}>
			<span class="bar" aria-hidden="true">
				{#each { length: all }, i (i)}<i class:was={i < p.was / one}></i>{/each}
			</span>
			<b>{MAP.kinds[p.kind]}</b>
			<span class="of">{way ? `${p.n}학점` : p.asks}</span>
			{#if p.was}<span class="of">+ {MAP.back(p.was)}</span>{/if}
		</li>
	{/each}
</ul>

<style>
	ul {
		--base: #cfc8b9;
		--general: #e6bd93;
		--core: var(--lamp-deep);
		display: flex;
		gap: 3px;
		list-style: none;
		margin: clamp(16px, 1.6vw, 24px) 0 0;
		padding: 0;
	}
	li {
		flex: 1 1 0;
		min-width: 0;
		font-size: var(--fs-small);
		line-height: 1.5;
		transition: flex-grow 0.62s cubic-bezier(0.3, 0.1, 0.16, 1);
	}
	.none {
		overflow: hidden;
		white-space: nowrap;
	}
	.bar {
		display: flex;
		gap: 3px;
		height: 20px;
		margin-bottom: 8px;
	}
	i {
		flex: 1;
		background-color: var(--c);
	}
	.was {
		background: var(--paper) repeating-linear-gradient(135deg, rgb(43 48 55 / 0.27) 0 1px, transparent 1px 6px);
	}
	.base {
		--c: var(--base);
	}
	.general {
		--c: var(--general);
	}
	.core {
		--c: var(--core);
	}
	b {
		font-size: 15px;
		font-weight: var(--fw-item);
	}
	.of {
		display: inline-block;
		color: var(--paper-ink-2);
	}
	@media (max-width: 720px) {
		b,
		.of {
			display: block;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		li {
			transition: none;
		}
	}
</style>
