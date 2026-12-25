<script lang="ts">
	// 자주 묻는 질문: the questions on the wall of a studio, beside the table by its window. Half of the building on the table is as
	// it was and half is mended; outside is the neighbourhood such buildings stand in. Nothing here moves but the answers opening.
	import { asset } from '$app/paths';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { ALT, OPEN } from '#lib/gr-cnu/e1-drawn-v2/faq/copy.js';
	import Questions from '#lib/gr-cnu/e1-drawn-v2/faq/Questions.svelte';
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
	<meta name="description" content="그린리모델링과 과정, 지원, 사이트 이용에 관해 자주 묻는 질문." />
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
			sizes="(max-width: 639px) 100vw, (max-aspect-ratio: 1/1) 68vw, min(82vw - 246px, 116.8vh - 84px)"
			alt={ALT}
			width="2972"
			height="2545"
			fetchpriority="high"
			decoding="async"
			onerror={none}
		/>
	</div>
	<div class="list"><Questions /></div>
</div>

<style>
	/* one wall from edge to edge, in the colour the photograph of it goes over into at the left and above. The words are on the
	   axis of the page, as far as the table; the table stands at the right, at the bottom of the screen */
	.wall {
		--wall: #e7e4dc;
		--line: #cfcbc1;
		--tall: calc(100svh - var(--head-h));
		--side: max(var(--pad), calc((100vw - var(--max)) / 2 + var(--pad)));
		/* the photograph's width; its table begins an eighth in */
		--w: min(82vw - 246px, 1.168 * var(--tall));
		position: relative;
		display: grid;
		grid-template-columns: min(520px, 100vw - 0.874 * var(--w) - var(--side) - clamp(28px, 4vw, 60px));
		grid-template-rows: auto 1fr;
		padding: var(--head-h) 0 0 var(--side);
		background: var(--wall);
		color: var(--paper-ink);
		/* the title as high as on the pages beside this one */
		--cq: calc((100svh - var(--head-h)) / 100);
		--air: clamp(4px, var(--cq), 12px);
		--top: calc(clamp(192px, 26 * var(--cq), 252px) - clamp(18px, 2.6 * var(--cq), 30px) - 1.34 * var(--fs-hero) - var(--air) - 1.7 * var(--fs-body));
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
		grid-area: 1 / 1;
		z-index: 1;
		padding: var(--top) 0 clamp(18px, 3.2 * var(--cq), 30px);
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	.open p {
		margin-top: var(--air);
	}
	.list {
		grid-area: 2 / 1;
		z-index: 1;
		padding-bottom: clamp(48px, 5vw, 80px);
	}
	/* the ring of the keyboard, dark enough for a light wall */
	.wall :global(:focus-visible) {
		outline-color: var(--lamp-deep);
	}
	/* it stands where it is while the answers are read */
	.view {
		grid-area: 1 / 1 / 3 / 2;
		position: sticky;
		top: var(--head-h);
		width: calc(100vw - var(--side));
		height: var(--tall);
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

	/* ── upright: the title and the table on the wall, the questions on paper under them ── */
	@media (max-width: 639px), (max-aspect-ratio: 1/1) {
		.wall {
			--w: 68vw;
			display: block;
			padding-left: 0;
			background: linear-gradient(var(--wall), var(--wall)) no-repeat 0 0 / 100% calc(var(--head-h) + var(--h)), var(--paper);
			--h: calc(0.8 * var(--w));
			--line: var(--paper-rule);
		}
		.open {
			position: absolute;
			inset: var(--head-h) auto auto 0;
			padding: var(--top) 0 0 var(--pad);
		}
		.view {
			position: relative;
			top: 0;
			width: 100%;
			height: var(--h);
		}
		img {
			bottom: auto;
			top: 0;
		}
		.list {
			padding: clamp(20px, 3.4vw, 32px) var(--pad) clamp(48px, 12vw, 80px);
		}
	}
	@media (max-width: 639px) {
		.wall {
			--w: 100vw;
			--top: 67px;
			/* the words, then the window and the table as far as its rail */
			--h: calc(var(--top) + 1.34 * var(--fs-hero) + var(--air) + 3.4 * var(--fs-body) + 0.71 * var(--w));
		}
		.open {
			padding: var(--top) var(--pad) 0;
		}
		img {
			top: auto;
			bottom: calc(-0.104 * var(--w));
		}
	}
	/* a phone lying down */
	@media (max-height: 460px) and (min-aspect-ratio: 1/1) {
		.wall {
			--top: 64px;
		}
		.tabs :global(.strip .tabs a) {
			padding-block: 9px 7px;
		}
	}
</style>
