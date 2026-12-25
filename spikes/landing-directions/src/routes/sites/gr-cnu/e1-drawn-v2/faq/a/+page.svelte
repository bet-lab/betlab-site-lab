<script lang="ts">
	// 자주 묻는 질문: a table by the window of a studio, and under it every question with its answer, in three columns read across.
	// Nothing is pressed and nothing moves.
	import { asset } from '$app/paths';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import Answer from '#lib/gr-cnu/e1-drawn-v2/faq/Answer.svelte';
	import { ALT, GROUPS, OPEN, OTHER } from '#lib/gr-cnu/e1-drawn-v2/faq/copy.js';
	import { LOCATION } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';

	const room = asset('sites/gr-cnu/e1-drawn-v2/media/faq/room.webp');
	const room1900 = asset('sites/gr-cnu/e1-drawn-v2/media/faq/room-1900.webp');
	const room1000 = asset('sites/gr-cnu/e1-drawn-v2/media/faq/room-1000.webp');
	/** A picture that did not come leaves no mark of it behind. */
	const none = (e: Event) => ((e.currentTarget as HTMLElement).style.visibility = 'hidden');
</script>

<svelte:head>
	<title>자주 묻는 질문 — {SITE.name}</title>
	<meta name="description" content={OPEN.lead.join(' ')} />
</svelte:head>

<div class="band">
	<div class="tabs"><PartTabs /></div>
	<div class="open">
		<h1><Lines lines={OPEN.title} /></h1>
		<p>{#each OPEN.lead as l, i (i)}{i ? ' ' : ''}<span class="ln">{l}</span>{/each}</p>
	</div>
	<img
		src={room}
		srcset="{room1000} 1000w, {room1900} 1900w, {room} 2972w"
		sizes="(max-width: 639px) 100vw, (max-width: 1119px) 68vw, min(56vw, 1100px)"
		alt={ALT}
		width="2972"
		height="2545"
		fetchpriority="high"
		decoding="async"
		onerror={none}
	/>
</div>

<div class="sheet">
	{#each GROUPS as g, i (g.name)}
		<section aria-labelledby="faq-{i}" style:--at={i + 1}>
			<h2 id="faq-{i}">{g.name}</h2>
			{#each g.of as q (q.q)}
				<div class="qa">
					<h3>{q.q}</h3>
					<Answer of={q} />
				</div>
			{/each}
		</section>
	{/each}
	<div class="other">
		<h3>{OTHER.q}</h3>
		<p>{OTHER.a}</p>
		<a class="under" href="mailto:{LOCATION.mail}">{LOCATION.mail}</a>
	</div>
</div>

<style>
	/* the wall from edge to edge, in the colour the photograph goes over into at the left; the paper begins at the rail of the
	   table, as if it lay in front of it */
	.band {
		--wall: #e7e4dc;
		--side: max(var(--pad), calc((100vw - var(--max)) / 2 + var(--pad)));
		--w: min(56vw, 1100px);
		--h: clamp(320px, 46svh, 460px);
		/* the title as high as on the pages beside this one */
		--cq: calc((100svh - var(--head-h)) / 100);
		--air: clamp(4px, var(--cq), 12px);
		--top: calc(clamp(192px, 26 * var(--cq), 252px) - clamp(18px, 2.6 * var(--cq), 30px) - 1.34 * var(--fs-hero) - var(--air) - 1.7 * var(--fs-body));
		position: relative;
		height: calc(var(--head-h) + var(--h));
		overflow: hidden;
		background: var(--wall);
		color: var(--paper-ink);
	}
	.tabs {
		position: absolute;
		inset: var(--head-h) 0 auto 0;
		z-index: 2;
		padding-inline: var(--side);
		pointer-events: none;
		--paper-ink-3: #3b434d;
		--paper-rule: transparent;
	}
	.tabs :global(nav) {
		pointer-events: auto;
	}
	.tabs :global(.strip) {
		margin-bottom: 0;
	}
	.open {
		position: absolute;
		z-index: 1;
		top: calc(var(--head-h) + var(--top));
		left: var(--side);
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	.open p {
		margin-top: var(--air);
	}
	img {
		position: absolute;
		right: 0;
		top: calc(var(--head-h) + var(--h) - 0.742 * var(--w));
		width: var(--w);
		max-width: none;
		height: auto;
		mask-image: linear-gradient(90deg, transparent, #000 28px);
		/* where it does not come, its description would lie across the wall */
		color: transparent;
	}
	/* the ring of the keyboard, dark enough for a light ground */
	.band :global(:focus-visible),
	.sheet :global(:focus-visible) {
		outline-color: var(--lamp-deep);
	}

	.sheet {
		--side: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		--gap: clamp(26px, 2.8vw, 40px);
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		column-gap: clamp(36px, 4.2vw, 64px);
		padding: clamp(36px, 4vw, 60px) var(--side) clamp(64px, 7.4vw, 112px);
		background: var(--paper);
		color: var(--paper-ink);
	}
	section {
		display: grid;
		grid-area: 1 / var(--at) / span 6;
		grid-template-rows: subgrid;
		align-content: start;
	}
	h2 {
		padding-bottom: 14px;
		font-size: clamp(20px, calc(12px + 0.8vw), 24px);
		font-weight: var(--fw-scene);
	}
	.qa,
	.other {
		padding: 16px 0 var(--gap);
		border-top: 1px solid var(--paper-rule);
	}
	h2 + .qa {
		border-top-color: var(--paper-ink-3);
	}
	h3 {
		margin-bottom: 6px;
		font-size: 17px;
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.5;
	}
	.qa:last-child,
	.other {
		padding-bottom: 0;
	}
	.other {
		grid-area: 6 / 3;
	}
	.other p {
		color: var(--paper-ink-2);
	}
	.other a {
		display: inline-flex;
		align-items: center;
		min-height: 36px;
		margin-top: 2px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}

	/* ── not wide enough for three: the groups one under another, two answers to a row ── */
	@media (max-width: 1119px) {
		.band {
			--w: 68vw;
		}
		.sheet {
			display: block;
		}
		section {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			grid-template-rows: none;
			column-gap: clamp(32px, 5vw, 56px);
			margin-bottom: clamp(40px, 5.6vw, 60px);
		}
		h2 {
			grid-column: 1 / -1;
		}
		.other {
			width: calc(50% - clamp(16px, 2.5vw, 28px));
		}
		h2 + .qa + .qa {
			border-top-color: var(--paper-ink-3);
		}
	}
	@media (max-width: 639px) {
		.band {
			--w: 100vw;
			--top: 67px;
			/* the words, then the window and the table as far as its rail */
			--h: calc(var(--top) + 1.34 * var(--fs-hero) + var(--air) + 3.4 * var(--fs-body) + 0.71 * var(--w));
		}
		section {
			grid-template-columns: minmax(0, 1fr);
			margin-bottom: 26px;
		}
		h2 + .qa + .qa {
			border-top-color: var(--paper-rule);
		}
		.qa,
		.qa:last-child,
		.other {
			width: auto;
			padding: 14px 0 20px;
		}
	}
	/* a phone lying down */
	@media (max-height: 460px) and (min-aspect-ratio: 1/1) {
		.band {
			--h: 250px;
			--w: 50vw;
			--top: 64px;
		}
		.tabs :global(.strip .tabs a) {
			padding-block: 9px 7px;
		}
	}
	@media (pointer: coarse) {
		.other a {
			min-height: 44px;
			margin-top: 0;
		}
	}
</style>
