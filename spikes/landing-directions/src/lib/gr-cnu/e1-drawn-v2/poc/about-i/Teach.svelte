<script lang="ts">
	// The education the programme aims at, three kinds side by side as the landing lays out its lessons: a
	// picture of each at work, its name, two sentences, then the plan's own list under it (the shared courses,
	// the partner, the universities invited — read from the plan's file, as words on hairlines) and the page it
	// leads to.
	import { ABOUT, PRIVATE } from '../../about/facts.js';
	import { to } from '../../site.js';
	import { TEACH, tie, type ListOf } from './copy.js';
	import { POS, SIZE, pic } from './media.js';
	import { reveal } from './reveal.js';

	const s = PRIVATE?.strategies;
	const LISTS: Record<ListOf, { items: string[]; note: string } | undefined> = {
		courses: s && { items: s.education.openCourses, note: s.education.allFaculty },
		partners: s && { items: s.industry.partners, note: s.industry.note },
		universities: s && { items: s.global.universities, note: s.global.cadence }
	};
	const items = ABOUT.strategies.items.map((it) => ({ ...it, ...TEACH[it.key] }));

	let lost = $state<Record<string, boolean>>({});
</script>

<section class="body teach" aria-labelledby="teach-head">
	<h2 id="teach-head" use:reveal>{ABOUT.strategies.head}</h2>
	<ul class="kinds">
		{#each items as it, i (it.key)}
			{@const list = LISTS[it.list.of]}
			<li class="kind" use:reveal={i * 140}>
				<span class="pic" class:lost={lost[it.key]}>
					{#if !lost[it.key]}
						<img src={pic(it.pic)} alt={it.alt} width={SIZE[it.pic][0]} height={SIZE[it.pic][1]} loading="lazy"
							decoding="async" style:object-position={POS[it.pic]} onerror={() => (lost[it.key] = true)} />
					{/if}
				</span>
				<h3>{tie(it.head)}</h3>
				<p class="line">{it.line}</p>
				<div class="list">
					{#if list && list.items.length}
						<h4>{it.list.head}</h4>
						<ul>
							{#each list.items as name (name)}<li>{name}</li>{/each}
						</ul>
						<p class="note">{list.note}</p>
					{/if}
				</div>
				<a class="under" href={to(it.link.path)}>{it.link.label}</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	h2 {
		font-size: var(--fs-head);
		font-weight: var(--fw-scene);
		color: var(--ink);
		margin-bottom: clamp(24px, 3vw, 40px);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.kinds {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		column-gap: clamp(24px, 3vw, 44px);
	}
	/* the three share their rows, so the lists and the links stand level however long the words are */
	.kind {
		display: grid;
		grid-row: span 5;
		grid-template-rows: subgrid;
		row-gap: 0;
		align-items: start;
		justify-items: start;
	}
	.pic {
		display: block;
		width: 100%;
		aspect-ratio: 3 / 2;
		overflow: hidden;
		background: var(--ground-2);
	}
	/* a picture that did not come: its words stand on their own */
	.pic.lost {
		aspect-ratio: auto;
		height: 0;
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		filter: saturate(0.85) brightness(0.9);
	}
	h3 {
		margin: 24px 0 10px;
		font-size: clamp(20px, 1.65vw, 24px);
		font-weight: var(--fw-item);
		color: var(--ink);
	}
	.line {
		max-width: 32em;
		color: var(--ink-2);
	}
	.list {
		width: 100%;
		margin-top: 22px;
		font-size: var(--fs-small);
	}
	h4 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		letter-spacing: 0;
		line-height: 1.5;
		padding-bottom: 8px;
	}
	.list li {
		padding: 7px 0;
		border-top: 1px solid var(--rule);
		color: var(--ink);
		font-weight: var(--fw-ui);
		line-height: 1.5;
	}
	.list li:last-child {
		border-bottom: 1px solid var(--rule);
	}
	.note {
		margin-top: 10px;
		color: var(--ink-3);
		line-height: 1.6;
	}
	.under {
		padding: 18px 0 4px;
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--ink);
		text-decoration-color: var(--glow);
	}
	.under:is(:hover, :focus-visible) {
		color: var(--glow);
	}
	@media (max-width: 960px) {
		.kinds {
			grid-template-columns: minmax(0, 1fr);
			gap: 56px;
		}
		.kind {
			grid-row: auto;
			grid-template-rows: none;
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
			column-gap: clamp(24px, 4vw, 40px);
		}
		.kind .pic {
			grid-row: 1 / span 5;
		}
		.kind h3 {
			margin-top: 0;
		}
	}
	@media (max-width: 720px) {
		.kind {
			display: flex;
			flex-direction: column;
			align-items: start;
		}
		.pic {
			aspect-ratio: 4 / 5;
		}
		.kind h3 {
			margin-top: 18px;
		}
	}
</style>
