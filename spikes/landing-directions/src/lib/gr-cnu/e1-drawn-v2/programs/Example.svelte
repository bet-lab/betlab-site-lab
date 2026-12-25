<script lang="ts">
	// One way to the points that are asked for, under the three kinds and in their columns: what one did of each kind, and
	// what it came to; and a word on how the points are counted.
	import Phrases from '../Phrases.svelte';
	import type { Programme } from '../programme.js';
	import { EXAMPLE, KINDS } from './copy.js';

	let { plan }: { plan: Programme } = $props();
</script>

<section aria-labelledby="programs-example">
	<h2 id="programs-example">{EXAMPLE.title}</h2>
	<dl>
		{#each KINDS as k (k.id)}
			<div>
				<dt>{k.name}</dt>
				<dd class="points">{plan.example[k.id].points}점</dd>
				<dd class="of"><Phrases of={plan.example[k.id].of} /></dd>
			</div>
		{/each}
	</dl>
	<p>
		{#each EXAMPLE.note as s, i (i)}<span class="ln"><Phrases of={s} /></span>{/each}
	</p>
</section>

<style>
	section {
		padding: 0 max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(48px, 5.4vw, 80px);
		background: var(--paper);
		color: var(--paper-ink);
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	dl {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		column-gap: clamp(16px, 2vw, 32px);
		margin: 18px 0 0;
	}
	dl > div {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		column-gap: 12px;
		padding-top: 14px;
		border-top: 1px solid var(--paper-ink-3);
	}
	dt,
	dd {
		margin: 0;
	}
	dt {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		line-height: 1.6;
		color: var(--paper-ink-2);
	}
	.points {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		line-height: 1.6;
		color: var(--lamp-deep);
	}
	.of {
		flex: 0 0 100%;
		margin-top: 2px;
		font-size: clamp(17px, calc(12px + 0.42vw), 20px);
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.5;
	}
	p {
		margin-top: 22px;
		color: var(--paper-ink-2);
	}
	@media (max-width: 860px) {
		dl {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 18px;
		}
	}
</style>
