<script lang="ts">
	// On down the same paper: how long the walk is from each gate, where to write before coming, and where the drawing's
	// map is from.
	import Phrases from '../Phrases.svelte';
	import { LOCATION } from '../pages.js';
	import { BEFORE, CREDIT, WALK } from './copy.js';

	/** A narrow screen may break it after the @. */
	const [name, house] = LOCATION.mail.split('@');
</script>

<div class="paper">
	<section class="walk" aria-labelledby="walk-head">
		<h2 id="walk-head">{WALK.head}</h2>
		<ul>
			{#each WALK.rows as r (r.from)}
				<li>
					<b>{r.from}</b>
					<span class="stops"><Phrases of={r.stops} /></span>
					<span class="time"><span class="on">걸어서</span> <span class="num">{r.minutes}</span>분</span>
				</li>
			{/each}
		</ul>
		<p class="more"><a class="under" href={WALK.buses.href} target="_blank" rel="noopener noreferrer">{WALK.buses.label}<span class="sr"> (전남대학교, 새 창)</span></a></p>
	</section>
	<section class="before" id="contact" aria-labelledby="before-head">
		<h2 id="before-head">{BEFORE.head}</h2>
		<p class="line"><Phrases of={BEFORE.line} /></p>
		<p class="mail"><a href="mailto:{LOCATION.mail}">{name}@<wbr />{house}</a></p>
		<p class="more"><a class="under" href={LOCATION.home.href} target="_blank" rel="noopener noreferrer">{LOCATION.home.label}<span class="sr"> (새 창)</span></a></p>
	</section>
	<p class="credit"><a class="under" href={CREDIT.href} target="_blank" rel="noopener noreferrer">{CREDIT.label}<span class="sr"> (새 창)</span></a></p>
</div>

<style>
	.paper {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
		column-gap: clamp(40px, 8vw, 128px);
		padding: clamp(24px, 3vw, 48px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(48px, 6vw, 88px);
		background: var(--paper);
		color: var(--paper-ink);
		--ring: var(--lamp-deep);
	}
	h2 {
		font-size: clamp(20px, calc(12px + 0.9vw), 26px);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	ul {
		list-style: none;
		margin: clamp(14px, 1.6vw, 22px) 0 0;
		padding: 0;
	}
	li {
		display: grid;
		grid-template-columns: 11.5em minmax(0, 1fr) auto;
		column-gap: 20px;
		align-items: baseline;
		padding: 13px 0;
		border-top: 1px solid var(--paper-rule);
	}
	li:last-child {
		border-bottom: 1px solid var(--paper-rule);
	}
	b {
		font-weight: var(--fw-item);
	}
	.stops {
		color: var(--paper-ink-2);
	}
	.time {
		font-weight: var(--fw-item);
		white-space: nowrap;
	}
	.on {
		font-weight: var(--fw-body);
		color: var(--paper-ink-2);
	}
	.num {
		font-variant-numeric: tabular-nums;
	}
	.line {
		margin-top: clamp(14px, 1.6vw, 22px);
		color: var(--paper-ink-2);
	}
	.mail {
		margin-top: 12px;
	}
	.mail a {
		font-size: clamp(19px, calc(14px + 0.55vw), 23px);
		font-weight: var(--fw-item);
		letter-spacing: -0.01em;
		text-decoration: none;
	}
	.mail a:hover {
		color: var(--lamp-deep);
	}
	.more {
		margin-top: 16px;
	}
	.more a {
		display: inline-block;
		padding: 6px 0;
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		text-decoration-color: var(--lamp-deep);
	}
	.credit {
		grid-column: 1 / -1;
		margin-top: clamp(32px, 4vw, 56px);
		font-size: 13px;
	}
	.credit a {
		color: var(--paper-ink-3);
		text-decoration-color: var(--paper-rule);
	}
	@media (max-width: 960px) {
		.paper {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 48px;
		}
		.credit {
			margin-top: 0;
		}
	}
	@media (max-width: 560px) {
		li {
			grid-template-columns: minmax(0, 1fr) auto;
			row-gap: 2px;
		}
		.stops {
			grid-row: 2;
			font-size: var(--fs-small);
		}
		.time {
			grid-column: 2;
			grid-row: 1;
		}
	}
</style>
