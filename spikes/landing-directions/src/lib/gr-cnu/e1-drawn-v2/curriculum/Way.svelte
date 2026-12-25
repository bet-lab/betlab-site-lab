<script lang="ts">
	// How the terms go one after another, and what is left to take for one who had some of the courses before. Four columns:
	// what each is about, and beside it the three of its own.
	import Phrases from '../Phrases.svelte';
	import { PLAN } from '../programme.js';
	import { BEFORE, FLOW } from './copy.js';

	let { before = true }: { before?: boolean } = $props();
</script>

<section class="way" aria-label="학기의 흐름과 미리 들은 과목">
	<div class="part">
		<div class="lead">
			<h2>{FLOW.title}</h2>
			<p><Phrases of={FLOW.lead} /></p>
		</div>
		<ol>
			{#each FLOW.of as f (f.name)}
				<li>
					<h3><span>{f.when}</span> {f.name}</h3>
					<p>{#each f.line as s (s[0])}<span class="ln"><Phrases of={s} /></span>{/each}</p>
				</li>
			{/each}
		</ol>
	</div>
	{#if before}<div class="part">
		<div class="lead">
			<h2><Phrases of={BEFORE.title} /></h2>
			<p>{#each BEFORE.lead as s (s[0])}<span class="ln"><Phrases of={s} /></span>{/each}</p>
		</div>
		{#if PLAN}
			<table>
				<thead>
					<tr>{#each BEFORE.heads as h (h.join())}<th scope="col"><Phrases of={h} /></th>{/each}</tr>
				</thead>
				<tbody>
					{#each PLAN.before as b (b.had)}
						<tr><th scope="row">{b.had}</th><td>{b.core}학점</td><td>{b.general}학점</td></tr>
					{/each}
					<tr><th scope="row">{BEFORE.none.had}</th><td colspan="2">{BEFORE.none.say}</td></tr>
				</tbody>
			</table>
		{/if}
	</div>{/if}
</section>

<style>
	.way {
		padding: clamp(64px, 7.4vw, 112px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(64px, 7.4vw, 112px);
		background: var(--paper);
		color: var(--paper-ink);
		--gap: clamp(16px, 2vw, 32px);
	}
	.part {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		column-gap: var(--gap);
		align-items: start;
	}
	.part > :last-child:not(:first-child) {
		grid-column: 2 / -1;
	}
	.part + .part {
		margin-top: clamp(56px, 6.5vw, 96px);
	}
	.lead {
		padding-top: 14px;
		border-top: 1px solid var(--paper-ink-3);
	}
	h2 {
		font-size: clamp(20px, calc(14px + 0.75vw), 25px);
		font-weight: var(--fw-item);
		letter-spacing: -0.016em;
		line-height: 1.4;
	}
	p {
		margin-top: 8px;
		color: var(--paper-ink-2);
	}
	ol {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 28px var(--gap);
		list-style: none;
		padding: 0;
	}
	li {
		padding-top: 18px;
		border-top: 1px solid var(--paper-ink-3);
	}
	h3 {
		font-size: clamp(17px, calc(12px + 0.42vw), 20px);
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.5;
	}
	h3 span {
		display: block;
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		letter-spacing: 0;
		color: var(--lamp-deep);
	}
	/* its columns are those of the terms over it, and the space between them the same */
	table {
		width: calc(100% + 2 * var(--gap));
		margin-inline: calc(-1 * var(--gap));
		table-layout: fixed;
		border-collapse: separate;
		border-spacing: var(--gap) 0;
	}
	th,
	td {
		padding: 10px 0;
		border-top: 1px solid var(--paper-rule);
		text-align: left;
		vertical-align: top;
		font-weight: inherit;
		font-size: clamp(16px, calc(14px + 0.2vw), 17px);
		line-height: 1.5;
	}
	thead th {
		padding: 14px 0 12px;
		border-top-color: var(--paper-ink-3);
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
	}
	tbody th {
		font-weight: var(--fw-ui);
	}
	td {
		font-variant-numeric: tabular-nums;
	}
	@media (max-width: 960px) {
		.part {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 24px;
		}
		.part > :last-child:not(:first-child) {
			grid-column: 1;
		}
	}
	@media (max-width: 679px) {
		ol {
			grid-template-columns: minmax(0, 1fr);
			gap: 20px;
		}
		li {
			padding-top: 14px;
		}
	}
</style>
