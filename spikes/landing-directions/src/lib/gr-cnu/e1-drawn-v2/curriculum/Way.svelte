<script lang="ts">
	// How the terms go one after another. Four columns: what it is about, and beside it the three terms.
	import Phrases from '../Phrases.svelte';
	import { FLOW } from './copy.js';
</script>

<section class="way" aria-labelledby="curriculum-way">
	<div class="part">
		<div class="lead">
			<h2 id="curriculum-way">{FLOW.title}</h2>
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
