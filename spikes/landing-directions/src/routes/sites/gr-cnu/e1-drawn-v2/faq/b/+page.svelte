<script lang="ts">
	// 자주 묻는 질문: every question on the wall of a studio, and beside them one place where the answer to the one chosen stands,
	// on the same wall, over the end of the table. Choosing changes the words in that place and nothing else. On a narrow
	// screen each question opens on its answer under it.
	import { asset } from '$app/paths';
	import { MediaQuery } from 'svelte/reactivity';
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

	/** Where the answer has a place of its own, one is open at a time, and one always is. */
	const beside = new MediaQuery('min-width: 640px', true);
	let list = $state<HTMLElement>();
	$effect(() => {
		// a phone unfolded with every answer shut: the place would be empty
		if (beside.current && list && !list.querySelector('details[open]')) list.querySelector('details')!.open = true;
	});
	const keep = (e: MouseEvent) => {
		if (beside.current && ((e.currentTarget as HTMLElement).parentElement as HTMLDetailsElement).open) e.preventDefault();
	};
</script>

<svelte:head>
	<title>자주 묻는 질문 — {SITE.name}</title>
	<meta name="description" content={OPEN.lead.join(' ')} />
</svelte:head>

<div class="wall">
	<div class="tabs"><PartTabs /></div>
	<div class="open">
		<h1><Lines lines={OPEN.title} /></h1>
		<p>{#each OPEN.lead as l, i (i)}{i ? ' ' : ''}<span class="ln">{l}</span>{/each}</p>
	</div>
	<div class="view">
		<img
			src={room}
			srcset="{room1000} 1000w, {room1900} 1900w, {room} 2972w"
			sizes="(max-width: 639px) 100vw, (max-width: 1119px), (max-aspect-ratio: 1/1) 68vw, min(65vw, 116.8vh - 84px)"
			alt={ALT}
			width="2972"
			height="2545"
			fetchpriority="high"
			decoding="async"
			onerror={none}
		/>
	</div>
	<div class="list" bind:this={list}>
		{#each GROUPS as g, i (g.name)}
			<section aria-labelledby="faq-{i}">
				<h2 id="faq-{i}">{g.name}</h2>
				<ul>
					{#each g.of as q, k (q.q)}
						<li>
							<details name={beside.current ? 'faq' : undefined} open={i + k === 0}>
								<summary onclick={keep}><span class="q">{q.q}</span><span class="mark" aria-hidden="true"></span></summary>
								<div class="said">
									<p class="again" aria-hidden="true">{q.q}</p>
									<Answer of={q} />
								</div>
							</details>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
		<p class="other">{OTHER.q}은 <a class="under" href="mailto:{LOCATION.mail}">{LOCATION.mail}</a></p>
	</div>
</div>

<style>
	/* one wall from edge to edge, in the colour of the photograph of it. The questions are on the axis of the page, the answer
	   beside them as far as the window, over the end of the table */
	.wall {
		--wall: #e7e4dc;
		--line: #cfcbc1;
		--tall: calc(100svh - var(--head-h));
		--side: max(var(--pad), calc((100vw - var(--max)) / 2 + var(--pad)));
		--names: 376px;
		--apart: clamp(40px, 4vw, 64px);
		/* the photograph's width; its window begins 0.477 in, and the answer needs 340 px before it */
		--w: min(65vw, 1.168 * var(--tall), (100vw - var(--side) - var(--names) - var(--apart) - 380px) / 0.523);
		/* the title as high as on the pages beside this one */
		--cq: calc((100svh - var(--head-h)) / 100);
		--air: clamp(4px, var(--cq), 12px);
		--top: calc(clamp(192px, 26 * var(--cq), 252px) - clamp(18px, 2.6 * var(--cq), 30px) - 1.34 * var(--fs-hero) - var(--air) - 1.7 * var(--fs-body));
		--row: clamp(33px, (100svh - 400px) / 14, 42px);
		position: relative;
		min-height: 100svh;
		box-sizing: border-box;
		padding: calc(var(--head-h) + var(--top)) 0 clamp(20px, 3 * var(--cq), 40px) var(--side);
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
		position: relative;
		z-index: 1;
		width: var(--names);
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	.open p {
		margin-top: var(--air);
	}
	/* the ring of the keyboard, dark enough for a light wall */
	.wall :global(:focus-visible) {
		outline-color: var(--lamp-deep);
	}
	.view {
		position: absolute;
		inset: var(--head-h) 0 0;
		overflow: hidden;
	}
	img {
		position: absolute;
		right: 0;
		bottom: 0;
		width: var(--w);
		max-width: none;
		height: auto;
		mask-image: linear-gradient(90deg, transparent, #000 28px), linear-gradient(transparent, #000 20px);
		mask-composite: intersect;
		/* where it does not come, its description would lie across the wall */
		color: transparent;
	}
	.list {
		position: relative;
		z-index: 1;
		width: var(--names);
		margin-top: clamp(18px, 3 * var(--cq), 30px);
	}
	section {
		display: grid;
		grid-template-columns: 96px minmax(0, 1fr);
		border-top: 1px solid var(--line);
		padding-block: 5px;
	}
	h2 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		line-height: var(--row);
		color: var(--lamp-deep);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	summary {
		display: flex;
		align-items: center;
		min-height: var(--row);
		cursor: pointer;
		list-style: none;
		scroll-margin: calc(var(--head-h) + 16px) 0 16px;
		-webkit-tap-highlight-color: rgb(29 34 40 / 0.07);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.q {
		font-size: var(--fs-body);
		font-weight: var(--fw-ui);
		letter-spacing: -0.01em;
		line-height: 1.5;
		color: var(--paper-ink-2);
	}
	details[open] .q {
		color: var(--paper-ink);
		font-weight: var(--fw-item);
		text-decoration: underline var(--lamp-deep) 2px;
		text-underline-offset: 0.42em;
	}
	@media (hover: hover) {
		summary:hover .q {
			color: var(--paper-ink);
		}
		details:not([open]) summary:hover .q {
			text-decoration: underline var(--lamp-deep) 1px;
			text-underline-offset: 0.42em;
		}
	}
	.mark {
		display: none;
	}
	/* the one place of the answers, from the same line as the questions */
	.said {
		position: absolute;
		top: 0;
		padding-top: 5px;
		border-top: 1px solid var(--line);
		left: calc(100% + var(--apart));
		width: min(440px, 100vw - var(--side) - var(--names) - var(--apart) - 0.523 * var(--w) - 40px);
	}
	.again {
		margin: calc((var(--row) - 1.45em) / 2) 0 12px;
		font-size: clamp(20px, calc(12px + 0.8vw), 24px);
		font-weight: var(--fw-scene);
		letter-spacing: -0.016em;
		line-height: 1.45;
		text-wrap: balance;
	}
	.said :global(.answer .a) {
		font-size: 17px;
		line-height: 1.75;
	}
	.said :global(.answer a) {
		margin-top: 8px;
	}
	.other {
		padding-top: 10px;
		border-top: 1px solid var(--line);
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
	}
	.other a {
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
	}
	@media (pointer: coarse) {
		.wall {
			--row: 44px;
		}
		.other a {
			display: inline-block;
			padding-block: 11px;
		}
	}

	/* ── no room for the window beside the answer: the table stands over them, and the words are on paper ── */
	@media (max-width: 1119px), (max-aspect-ratio: 1/1) {
		.wall {
			--w: 68vw;
			--h: clamp(300px, 44svh, 460px);
			--line: var(--paper-rule);
			--row: 44px;
			min-height: 0;
			padding: calc(var(--head-h) + var(--h)) var(--pad) clamp(48px, 7vw, 88px);
			background: linear-gradient(var(--wall), var(--wall)) no-repeat 0 0 / 100% calc(var(--head-h) + var(--h)), var(--paper);
		}
		.open {
			position: absolute;
			top: calc(var(--head-h) + var(--top));
			left: var(--pad);
			width: auto;
		}
		.view {
			inset: var(--head-h) 0 auto;
			height: var(--h);
		}
		img {
			bottom: calc(-0.114 * var(--w));
			mask-image: linear-gradient(90deg, transparent, #000 28px);
		}
		.list {
			width: auto;
			margin-top: clamp(24px, 3.6vw, 40px);
			padding-right: calc(50% + clamp(18px, 2.4vw, 28px));
		}
		/* the list is longer than the screen here: an answer stands beside its own group, not at the top of them all */
		section {
			position: relative;
			grid-template-columns: minmax(0, 1fr);
			min-height: 264px;
			align-content: start;
			padding: 10px 0 8px;
		}
		h2 {
			line-height: 1.8;
		}
		.said {
			top: -1px;
			left: calc(100% + 2 * clamp(18px, 2.4vw, 28px));
			width: 100%;
			padding-top: 18px;
		}
		.again {
			margin-top: 0;
		}
	}
	@media (max-width: 639px) {
		.wall {
			--w: 100vw;
			--top: 67px;
			/* the words, then the window and the table as far as its rail */
			--h: calc(var(--top) + 1.34 * var(--fs-hero) + var(--air) + 3.4 * var(--fs-body) + 0.71 * var(--w));
		}
		.list {
			margin-top: 20px;
			padding-right: 0;
		}
		section {
			min-height: 0;
			padding: 10px 0 14px;
		}
		li + li {
			border-top: 1px solid var(--line);
		}
		summary {
			display: grid;
			grid-template-columns: minmax(0, 1fr) 13px;
			gap: 16px;
			min-height: 50px;
		}
		.q,
		details[open] .q {
			font-size: 17px;
			font-weight: var(--fw-item);
			color: var(--paper-ink);
			text-decoration: none;
		}
		/* open and shut: a pencil cross that loses its upright */
		.mark {
			display: block;
			position: relative;
			width: 13px;
			height: 13px;
		}
		.mark::before,
		.mark::after {
			content: '';
			position: absolute;
			left: 0;
			top: 6px;
			width: 13px;
			height: 1px;
			background: var(--paper-ink);
		}
		.mark::after {
			transform: rotate(90deg);
		}
		details[open] .mark::after {
			display: none;
		}
		.said {
			position: static;
			padding: 0 29px 14px 0;
			box-sizing: border-box;
			border-top: 0;
		}
		.again {
			display: none;
		}
		.said :global(.answer .a) {
			font-size: var(--fs-body);
			line-height: var(--lh-body);
		}
		.said :global(.answer a) {
			margin-top: 0;
		}
	}
	/* a phone lying down */
	@media (max-height: 460px) and (min-aspect-ratio: 1/1) {
		.wall {
			--h: 250px;
			--w: 50vw;
			--top: 64px;
		}
		.tabs :global(.strip .tabs a) {
			padding-block: 9px 7px;
		}
	}
</style>
