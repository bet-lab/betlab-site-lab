<script lang="ts">
	// On the paper after the street: the organisations themselves, under the four names they had in the picture, each with its
	// own mark, its name (which leads to its own site) and what it does with the students. Then where to read on.
	import Phrases from '../Phrases.svelte';
	import { to } from '../site.js';
	import { LAST, NAMES, PLACES } from './copy.js';
	import { NAMED } from './names.js';

	const kinds = [...new Set(NAMED.map((n) => n.who))].map((who) => ({ who, of: NAMED.filter((n) => n.who === who) }));
</script>

<section class="names" aria-labelledby={NAMES.id}>
	<div class="head">
		<h2 id={NAMES.id}>{NAMES.head}</h2>
		<p><Phrases of={NAMES.lead} /></p>
	</div>
	<ul class="kinds">
		{#each kinds as { who, of } (who)}
			<li class="kind">
				<h3><Phrases of={PLACES[who].name} /></h3>
				<ul>
					{#each of as n (n.logo)}
						<li>
							<!-- the mark says no more than the name beside it -->
							<a class="mark" href={n.href} target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true">
								<img src={n.mark} alt="" width={n.size[0]} height={n.size[1]} style:--tall={n.tall} loading="lazy" decoding="async" />
							</a>
							<div class="who">
								<p class="name">
									<a class="under" href={n.href} target="_blank" rel="noopener noreferrer">{#each n.name as w, i (i)}{i ? ' ' : ''}<span class="unit">{w}</span>{/each}<span class="sr"> (새 창)</span></a>
								</p>
								<p class="does"><Phrases of={n.does} /></p>
							</div>
						</li>
					{/each}
				</ul>
			</li>
		{/each}
	</ul>
	<p class="next">
		{#each LAST.next as n (n.path)}<a class="under" href={to(n.path)}>{n.label}</a>{/each}
	</p>
</section>

<style>
	.names {
		padding: clamp(64px, 7.4vw, 108px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(56px, 6.4vw, 92px);
		background: var(--paper);
		color: var(--paper-ink);
		--ring: var(--lamp-deep);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	/* the names in the picture, the marks, the words: 3, 3 and 6 of twelve */
	.head,
	.kind {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 9fr);
		column-gap: 24px;
	}
	.head {
		align-items: baseline;
		margin-bottom: clamp(28px, 3.2vw, 46px);
	}
	h2 {
		font-size: var(--fs-head);
		font-weight: var(--fw-scene);
	}
	.head p,
	.does {
		color: var(--paper-ink-2);
	}
	.kind {
		border-top: 1px solid var(--paper-rule);
	}
	.kind:last-child {
		border-bottom: 1px solid var(--paper-rule);
	}
	/* every name as far under its rule as the name in the picture beside it, and the mark in the middle of the first two lines */
	.kind li {
		--row: 56px;
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 6fr);
		column-gap: 24px;
		padding: 28px 0;
	}
	.kind li + li {
		border-top: 1px solid var(--paper-rule);
	}
	h3 {
		padding-top: 28px;
		font-size: var(--fs-body);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		line-height: 1.7;
		color: var(--paper-ink-2);
	}
	.mark {
		justify-self: start;
		display: flex;
		align-items: center;
		height: var(--row);
	}
	.mark img {
		width: auto;
		height: calc(var(--tall) * 1px);
	}
	.name a {
		font-size: 17px;
		font-weight: var(--fw-item);
		text-decoration-color: var(--paper-rule);
	}
	.next {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 32px;
		margin-top: clamp(28px, 3vw, 44px);
	}
	.next .under {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		text-decoration-color: var(--lamp-deep);
	}
	.names .under:hover {
		color: var(--lamp-deep);
		text-decoration-color: var(--lamp-deep);
	}

	/* no room for three columns: the name in the picture over those it stands for */
	@media (max-width: 1120px) {
		.head,
		.kind {
			grid-template-columns: minmax(0, 1fr);
		}
		.head {
			row-gap: 8px;
		}
		h3 {
			padding-top: 24px;
		}
		.kind li {
			grid-template-columns: 262px minmax(0, 1fr);
			padding: 24px 0;
		}
		.kind li:first-child {
			padding-top: 12px;
		}
	}
	/* a phone: the mark over the words */
	@media (max-width: 620px) {
		.kind li {
			--row: auto;
			grid-template-columns: minmax(0, 1fr);
			row-gap: 14px;
			padding: 26px 0 22px;
		}
		.kind li:first-child {
			padding-top: 16px;
		}
	}
</style>
