<script lang="ts">
	// The walk standing still: for a visitor who asked for less motion, or when its pictures do not
	// come. The window and its drawing open it; the five buildings stand one under another, each as it
	// is with the sheet laid over it beside the building as it stands after the work, with the problem
	// and the two answers; then the whole neighbourhood the same way, under the window's drawing and
	// after the work; the window at dusk carries the name. A picture that does not arrive leaves its
	// words on the ground.
	import { MediaQuery } from 'svelte/reactivity';
	import Lines from './Lines.svelte';
	import Sheet from './Sheet.svelte';
	import { AFTER, DUSK_ALT, OPENING, REVEAL, SCENES, SITE } from './copy.js';
	import { TALL, WIDE, cover, region, still, toSpace, type Rect } from './media.js';
	import { FIELDS, PLAN } from './sketch.js';
	import { FX, STILLS } from './timeline.js';

	const at = (name: (typeof STILLS)[number]) => STILLS.indexOf(name);
	const FIRST = at('k0');
	const END = at('k0d');
	const BEFORE = ['h1b', 'h2b', 'h3b', 'h4b', 'h5b'].map((n) => at(n as (typeof STILLS)[number]));
	const DONE = ['h1a', 'h2a', 'h3a', 'h4a', 'h5a'].map((n) => at(n as (typeof STILLS)[number]));
	/** The whole neighbourhood at dusk, as it is and after the work. */
	const NOW = at('k6');
	const NEXT = at('k6f');
	/** The tracing paper in the studio window, in the window picture's units. */
	const PAPER: Rect = { x: 528, y: 158, w: 584, h: 442 };

	/** The cuts that did not come, by shape: `d3` is the wide cut of still 3, `p3` its upright one. */
	let failed = $state<Record<string, boolean>>({});
	/** The screen is held upright: the upright cut of every picture. */
	const upright = new MediaQuery('(max-aspect-ratio: 1/1)', false);
	const tall = $derived(upright.current);
	/** A still whose cut for this shape of screen did not come (the other cut may still come, if the screen turns). */
	const lost = $derived(
		Object.fromEntries(
			Object.keys(failed)
				.filter((k) => k[0] === (tall ? 'p' : 'd'))
				.map((k) => [k.slice(1), true])
		) as Record<string, boolean>
	);
	let openW = $state(1440);
	let openH = $state(900);
	let endW = $state(1440);
	let endH = $state(900);
	let frameW = $state(720);

	const cut = $derived(tall ? TALL : WIDE);
	/**
	 * The part of a still a place shows, in its space's units: the whole screen on a wide one, a box
	 * of the upright cut's shape on top of the place on an upright one.
	 */
	const shownOf = (i: number, w: number, h: number) => toSpace(i, cover(cut, i, w, tall ? w * 1.25 : h, FX[i]));
	const openPart = $derived(shownOf(FIRST, openW, openH));
	const endPart = $derived(shownOf(END, endW, endH));
	/** Where the paper lies on the dusk window, for the name: as a share of the place. */
	const paper = $derived({
		x: ((PAPER.x - endPart.x) / endPart.w) * 100,
		y: ((PAPER.y - endPart.y) / endPart.h) * 100,
		w: (PAPER.w / endPart.w) * 100,
		h: (PAPER.h / endPart.h) * 100
	});
</script>

{#snippet picture(i: number, alt: string)}
	<!-- one picture for each shape of screen; the one the screen does not show is never fetched -->
	{#if !failed[`d${i}`]}
		<img class="pic d" class:hold-left={FX[i] < 0.2} src={still(WIDE, i)} {alt} loading="lazy" decoding="async" onerror={() => (failed[`d${i}`] = true)} />
	{/if}
	{#if !failed[`p${i}`]}
		<img class="pic p" src={still(TALL, i)} {alt} loading="lazy" decoding="async" onerror={() => (failed[`p${i}`] = true)} />
	{/if}
{/snippet}

<section class="still" aria-label="설계실 창에서 동네까지">
	<div class="place first" class:lost={lost[FIRST]} bind:clientWidth={openW} bind:clientHeight={openH}>
		{@render picture(FIRST, OPENING.alt)}
		{#if !lost[FIRST]}<Sheet sheet={PLAN} still part={openPart} px={openW} />{/if}
		<div class="shade" aria-hidden="true"></div>
		<div class="words wall">
			<h1 class="hero"><Lines lines={OPENING.title} /></h1>
			<p class="lead"><Lines lines={OPENING.lead} /></p>
		</div>
	</div>
	<ol class="list">
		{#each SCENES as s, k (s.field)}
			<li class="row" class:bare={lost[BEFORE[k]] && lost[DONE[k]]} id="walk-{k + 1}">
				{#if !(lost[BEFORE[k]] && lost[DONE[k]])}
					<div class="pair">
						<div class="frame" bind:clientWidth={frameW}>
							{@render picture(BEFORE[k], s.alt)}
							{#if !lost[BEFORE[k]]}
								<Sheet sheet={FIELDS[k]} still part={tall ? region(TALL, BEFORE[k]) : region(WIDE, BEFORE[k])} px={frameW} />
							{/if}
						</div>
						<div class="frame">{@render picture(DONE[k], s.altAfter)}</div>
					</div>
				{/if}
				<div class="text">
					<p class="tag"><span class="field">{s.field}</span><span class="building">{s.building}</span></p>
					<h2><Lines lines={s.title} /></h2>
					<dl class="answers">
						<div class="answer"><dt>설계</dt><dd>{s.design}</dd></div>
						<div class="answer"><dt>공학</dt><dd>{s.tech}</dd></div>
					</dl>
				</div>
			</li>
		{/each}
		<li class="row" class:bare={lost[NOW] && lost[NEXT]}>
			{#if !(lost[NOW] && lost[NEXT])}
				<div class="pair">
					<div class="frame">
						{@render picture(NOW, DUSK_ALT)}
						{#if !lost[NOW]}
							<Sheet sheet={PLAN} ink="chalk" still part={toSpace(NOW, region(cut, NOW))} px={frameW} />
						{/if}
					</div>
					<div class="frame">{@render picture(NEXT, AFTER.alt)}</div>
				</div>
			{/if}
			<div class="text">
				<h2><Lines lines={AFTER.title} /></h2>
				<p class="lead"><Lines lines={AFTER.lead} /></p>
			</div>
		</li>
	</ol>
	<div
		class="place last"
		class:lost={lost[END]}
		bind:clientWidth={endW}
		bind:clientHeight={endH}
		style:--px="{paper.x}%"
		style:--py="{paper.y}%"
		style:--pw="{paper.w}%"
		style:--ph="{paper.h}%"
	>
		{@render picture(END, REVEAL.alt)}
		{#if !lost[END]}<Sheet sheet={PLAN} ink="chalk" still quiet={tall ? 1 : 0.38} part={endPart} px={endW} />{/if}
		<div class="words paper" class:lost={lost[END]}>
			<p class="kicker">{REVEAL.lead}</p>
			<h2 class="big"><Lines lines={REVEAL.title} /></h2>
			<p class="mark">
				<span class="name">{SITE.name}</span>
				<span class="house">{SITE.house}</span>
			</p>
		</div>
	</div>
</section>

<style>
	.still {
		background: var(--ground);
	}
	.place {
		position: relative;
		height: 100svh;
		min-height: 520px;
		overflow: hidden;
		background: #16202c;
	}
	.pic {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.place .pic {
		position: absolute;
		inset: 0;
	}
	.pic.hold-left {
		object-position: 0% 50%;
	}
	.last .pic.d {
		object-position: 30% 50%;
	}
	.pic.p {
		display: none;
	}
	.words {
		position: absolute;
		color: var(--ink);
	}
	.words.wall {
		left: var(--pad);
		top: calc(var(--head-h) + 15svh);
		width: min(440px, calc(max(30.1vw, 53.6svh) - var(--pad) - 32px));
	}
	.words.paper {
		left: calc(var(--px) + var(--pw) * 0.1);
		top: calc(var(--py) + var(--ph) * 0.5);
		width: calc(var(--pw) * 0.8);
		transform: translateY(-50%);
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
	}
	/* no picture: the name on the ground, where the paper would be on a wide screen */
	.words.paper.lost {
		left: var(--pad);
		top: 50%;
		width: auto;
		right: var(--pad);
	}
	.hero {
		font-size: var(--fs-hero);
	}
	.big {
		font-size: var(--fs-reveal);
	}
	h2 {
		font-size: var(--fs-scene);
	}
	.hero :global(.ln),
	.big :global(.ln),
	h2 :global(.ln) {
		white-space: nowrap;
	}
	.lead {
		margin-top: 20px;
		color: var(--ink-2);
	}
	.kicker {
		margin-bottom: 16px;
		line-height: 1.5;
		color: rgb(238 240 242 / 0.88);
	}
	.mark {
		margin-top: 28px;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.name {
		font-size: 18px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
	}
	.house {
		font-size: var(--fs-small);
		color: var(--ink-2);
	}
	.list {
		list-style: none;
		margin: 0 auto;
		padding: clamp(64px, 8vw, 120px) var(--pad);
		display: grid;
		gap: clamp(64px, 8vw, 112px);
		max-width: var(--max);
	}
	.row {
		display: grid;
		grid-template-columns: minmax(0, 8fr) minmax(0, 4fr);
		gap: clamp(24px, 3.4vw, 56px);
		align-items: end;
	}
	/* the pictures did not come: the words alone, as wide as they read well */
	.row.bare {
		grid-template-columns: minmax(0, 1fr);
		max-width: 640px;
	}
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 8px;
	}
	.frame {
		position: relative;
		aspect-ratio: 16 / 9;
		background: #16202c;
		overflow: hidden;
	}
	.tag {
		display: flex;
		gap: 10px;
		align-items: baseline;
		margin-bottom: 12px;
		font-size: var(--fs-small);
		line-height: 1.4;
	}
	.field {
		font-weight: var(--fw-item);
		color: var(--glow);
	}
	.building {
		color: var(--ink-2);
	}
	.answers {
		margin-top: 20px;
		display: grid;
		gap: 12px;
	}
	.answer {
		display: grid;
		grid-template-columns: 2.6em 1fr;
		gap: 0 12px;
		align-items: baseline;
	}
	.answer dt {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--glow);
	}
	.answer dd {
		line-height: 1.62;
		color: rgb(238 240 242 / 0.9);
		text-wrap: balance;
	}
	.shade {
		display: none;
	}
	/* A low wide screen: the wall is too narrow for the opening's lines, so they stand at the top left
	   on a shade that falls off toward the window, smaller, as on the walk. */
	@media (min-aspect-ratio: 1/1) and (max-height: 520px) {
		.shade {
			display: block;
			position: absolute;
			inset: 0;
			background: linear-gradient(90deg, rgb(7 12 19 / 0.9), rgb(7 12 19 / 0.82) 40%, rgb(7 12 19 / 0.5) 56%, rgb(7 12 19 / 0) 72%);
		}
		.words.wall {
			top: calc(var(--head-h) + 20px);
			width: min(52vw, 440px);
		}
		.hero {
			font-size: 24px;
		}
		.lead {
			margin-top: 8px;
			font-size: 13px;
			line-height: 1.55;
		}
	}
	@media (max-width: 1100px) {
		.row {
			grid-template-columns: minmax(0, 1fr);
			align-items: start;
		}
	}
	@media (max-aspect-ratio: 1/1) {
		.pic.d {
			display: none;
		}
		.pic.p {
			display: block;
		}
		.place {
			height: auto;
			min-height: 0;
			display: flex;
			flex-direction: column;
			overflow: visible;
		}
		.place .pic,
		.place :global(.sheet) {
			position: absolute;
		}
		.place::before {
			content: '';
			display: block;
			aspect-ratio: 4 / 5;
		}
		.place > :global(.sheet),
		.place > .pic {
			inset: 0 0 auto 0;
			height: auto;
			aspect-ratio: 4 / 5;
		}
		.words,
		.words.wall,
		.words.paper {
			position: static;
			width: auto;
			transform: none;
			padding: 24px var(--pad) 40px;
			text-shadow: none;
		}
		.first .words {
			padding-top: 24px;
		}
		/* the window did not come: no empty box above the opening */
		.place.lost::before {
			display: none;
		}
		.first.lost .words {
			padding-top: calc(var(--head-h) + 48px);
		}
		.frame {
			aspect-ratio: 4 / 5;
		}
	}
</style>
