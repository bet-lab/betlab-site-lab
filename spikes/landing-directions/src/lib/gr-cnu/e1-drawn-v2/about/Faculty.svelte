<script lang="ts">
	// Who teaches, on the building they teach about. A print of the same front, half stripped and half mended, is
	// taped to the paper; the pencil goes over the five parts of it, and a line from each runs off the print to
	// the people who teach that part — their names, fields and courses all there to read. On a narrower screen
	// the print stays beside the names (or above them) and closes in on the part being read.
	import { onframe } from '../walk/view.svelte.js';
	import { PRIVATE } from './facts.js';
	import { FACULTY, mine } from './copy.js';
	import { drawn } from './drawn.js';
	import { LAYERS } from './layers.js';
	import { H, W, longest, run } from './pencil.js';

	/** The print shows this much of the picture on a wide screen: a little of the sky and of the road is cut. */
	const TOP = 34;
	const FOOT = 734;

	/** The part a pointer or the reading is on; -1 for none, when every part is drawn alike. */
	let on = $state(-1);
	let read = $state(0);
	let width = $state(W);
	let parts = $state<HTMLElement>();
	let print = $state<HTMLElement>();

	/** Below this the names stand in one column beside or under the print. */
	const WIDE = '(min-width: 1200px)';
	let wide = $state(true);
	$effect(() => {
		const q = matchMedia(WIDE);
		const set = () => (wide = q.matches);
		set();
		q.addEventListener('change', set);
		return () => q.removeEventListener('change', set);
	});

	// the part being read: the last one whose head has come up past the middle of the room left for the names
	$effect(() => {
		if (wide || !parts || !print) return;
		const list = parts;
		const pic = print;
		return onframe(() => {
			const p = pic.getBoundingClientRect();
			const above = p.right > innerWidth - 40 ? p.bottom : 72;
			const line = above + (innerHeight - above) * 0.42;
			let n = 0;
			for (const [i, el] of [...list.children].entries()) if (el.getBoundingClientRect().top < line) n = i;
			read = n;
		});
	});

	/** How many the longest of the lists names. */
	const most = Math.max(...LAYERS.map((l) => l.people.length));

	const now = $derived(wide ? on : read);
	const look = $derived(LAYERS[read]?.look ?? { x: W / 2, y: H / 2, w: W, h: H });
</script>

{#snippet row(name: string, items: string[], shown = false)}
	<ul class="row" class:teaches={shown} aria-label={name}>
		{#each items as x, n (x)}<li>{#if shown && !n}<span class="label" aria-hidden="true">{name}</span>{/if}{x}</li>{/each}
	</ul>
{/snippet}

{#if PRIVATE && LAYERS.length}
	<section class="faculty" aria-labelledby="about-faculty">
		<div class="head">
			<h2 id="about-faculty">{FACULTY.head}</h2>
			<p>{FACULTY.lead}</p>
		</div>
		<div class="board" use:drawn={0.2}>
			<div class="print" bind:this={print} style:--top={TOP} style:--foot={FOOT}>
				<div
					class="plate"
					bind:clientWidth={width}
					style:--px={Math.max(1, width)}
					style:--cx={look.x}
					style:--cy={look.y}
					style:--w={look.w}
					style:--h={look.h}
				>
					<img src={mine('work-d')} alt={FACULTY.alt} width="2560" height="1440" loading="lazy" decoding="async" />
					<svg viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false">
						{#each LAYERS as l, i (l.name)}
							<g class="layer" class:lit={now === i} class:dim={now >= 0 && now !== i} style:--i={i}>
								{#each l.strokes as s, n (n)}
									<path class="case" class:dash={s.dash} d={s.d} style:--l="{longest(s.d)}px" style:--n={n} />
									<path class="line" class:dash={s.dash} d={s.d} style:--l="{longest(s.d)}px" style:--n={n} />
								{/each}
								{#each [run([...l.lead, [l.lead[l.lead.length - 1][0], H]])] as d (d)}
									<path class="case down" {d} style:--l="{longest(d)}px" />
									<path class="line down" {d} style:--l="{longest(d)}px" />
								{/each}
								<circle class="dot" cx={l.lead[0][0]} cy={l.lead[0][1]} r="3" />
							</g>
						{/each}
					</svg>
				</div>
			</div>
			<div class="tapes" aria-hidden="true" style:--top={TOP} style:--foot={FOOT}><i></i><i></i><i></i><i></i></div>
			<ol class="parts" bind:this={parts} style:--most={most}>
				{#each LAYERS as l, i (l.name)}
					<li
						class="part"
						class:lit={now === i}
						class:dim={wide && now >= 0 && now !== i}
						style:--i={i}
						style:--x={l.lead[l.lead.length - 1][0] / W}
						onpointerenter={(e) => e.pointerType === 'mouse' && (on = i)}
						onpointerleave={() => (on = -1)}
					>
						<h3>{l.name}<span class="major">{l.major.replaceAll('·', ' · ')}</span></h3>
						<ul class="people">
							{#each l.people as m (m.name)}
								<li>
									<p class="name">
										{m.name}<span class="title">{m.title}</span>{#if m.director}<span class="director">{FACULTY.director}</span>{/if}
									</p>
									{@render row(FACULTY.fields, m.fields)}
									{#if m.teaches?.length}{@render row(FACULTY.teaches, m.teaches, true)}{/if}
								</li>
							{/each}
						</ul>
					</li>
				{/each}
			</ol>
		</div>
	</section>
{/if}

<style>
	.faculty {
		--side: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		--gap: clamp(24px, 2.3vw, 33px);
		--drop: 46px;
		padding: clamp(64px, 7.4vw, 108px) var(--side) clamp(72px, 9vw, 132px);
		background: var(--paper);
		color: var(--paper-ink);
	}
	.head {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		margin-bottom: clamp(32px, 3.6vw, 52px);
	}
	h2 {
		grid-column: 1 / 5;
		font-size: var(--fs-head);
		font-weight: var(--fw-scene);
	}
	.head p {
		grid-column: 5 / 12;
		max-width: 39em;
		color: var(--paper-ink-2);
	}
	.board {
		position: relative;
		container-type: inline-size;
	}

	/* the print, taped to the paper */
	.print {
		position: relative;
		aspect-ratio: 1360 / calc(var(--foot) - var(--top));
		container-type: size;
		overflow: hidden;
		background: #b9b4a8;
	}
	.plate {
		position: absolute;
		left: 0;
		width: 100%;
		aspect-ratio: 16 / 9;
		top: calc(-1 * var(--top) / 1360 * 100cqw);
		/* how many of the picture's units lie across the print, and how many make a pixel */
		--cw: 1360;
		--u: calc(var(--cw) / var(--px));
	}
	img,
	svg {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
	}
	.tapes {
		position: absolute;
		inset: 0 0 auto;
		aspect-ratio: 1360 / calc(var(--foot) - var(--top));
		pointer-events: none;
	}
	.tapes i {
		position: absolute;
		width: 58px;
		height: 16px;
		background: rgb(214 201 166 / 0.9);
	}
	.tapes i:nth-child(1) {
		top: 1px;
		left: -20px;
		transform: rotate(-38deg);
	}
	.tapes i:nth-child(2) {
		top: 1px;
		right: -20px;
		transform: rotate(38deg);
	}
	.tapes i:nth-child(3) {
		bottom: 1px;
		right: -20px;
		transform: rotate(-38deg);
	}
	.tapes i:nth-child(4) {
		bottom: 1px;
		left: -20px;
		transform: rotate(38deg);
	}
	path {
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.case {
		stroke: rgb(11 20 32 / 0.42);
		stroke-width: calc(var(--u) * 3.6px);
	}
	.line {
		stroke: #f6f1e6;
		stroke-width: calc(var(--u) * 1.6px);
	}
	.dot {
		fill: #f6f1e6;
	}
	path:not(.dash) {
		stroke-dasharray: var(--l) 4000px;
	}
	.dash {
		stroke-dasharray: calc(var(--u) * 7px) calc(var(--u) * 6px);
	}
	.layer {
		transition: opacity 320ms ease;
	}
	.layer.dim {
		opacity: 0.2;
	}

	/* the five parts, each under its own line */
	ol,
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.parts {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		column-gap: var(--gap);
		padding-top: var(--drop);
	}
	.part {
		position: relative;
		padding-top: 18px;
		transition: opacity 320ms ease;
	}
	/* the line off the print, in graphite once it is on the paper, and the one it turns into over the names */
	.part::before,
	.part::after {
		content: '';
		position: absolute;
		background: var(--pencil);
	}
	/* (whole pixels, so the five are of one weight; kept inside its column, so at a corner the two lines meet) */
	.part::before {
		bottom: 100%;
		left: clamp(0px, var(--x) * 100cqw - var(--i) * (20cqw + var(--gap) / 5) - 0.5px, 100% - 1px);
		width: 1px;
		height: var(--drop);
		transform-origin: 50% 0;
	}
	.part::after {
		inset: 0 0 auto;
		height: 1px;
	}
	.part.dim {
		opacity: 0.6;
	}
	h3 {
		font-size: 18px;
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
	}
	.major {
		display: block;
		margin-top: 2px;
		font-size: var(--fs-small);
		font-weight: var(--fw-body);
		letter-spacing: 0;
		color: var(--paper-ink-3);
	}
	.people > li {
		margin-top: 24px;
	}
	/* side by side the lists go line by line: the head of each, and for every one it names the name, the fields and the courses */
	@media (min-width: 1200px) {
		.part {
			display: grid;
			grid-row: span calc(1 + 3 * var(--most));
			grid-template-rows: subgrid;
		}
		.people {
			display: grid;
			grid-row: span calc(3 * var(--most));
			grid-template-rows: subgrid;
		}
		.people > li {
			display: grid;
			grid-row: span 3;
			grid-template-rows: subgrid;
			align-items: start;
		}
	}
	.name {
		font-size: 17px;
		font-weight: var(--fw-item);
		letter-spacing: -0.01em;
		line-height: 1.5;
	}
	.title,
	.director {
		margin-left: 7px;
		font-size: var(--fs-small);
		font-weight: var(--fw-body);
		letter-spacing: 0;
		color: var(--paper-ink-2);
		white-space: nowrap;
	}
	.director {
		font-weight: var(--fw-item);
		color: var(--lamp-deep);
	}
	/* fields, or courses, one after another: the dot stands before each but the first of a line, where it is cut */
	.row {
		--dot: 0.9em;
		display: flex;
		flex-wrap: wrap;
		margin: 2px 0 0 calc(-1 * var(--dot));
		clip-path: inset(0 0 0 var(--dot));
		font-size: var(--fs-small);
		line-height: 1.6;
	}
	.row li {
		position: relative;
		padding-left: var(--dot);
	}
	.row li::before {
		content: '·';
		content: '·' / '';
		position: absolute;
		left: 0;
		width: var(--dot);
		text-align: center;
	}
	.teaches {
		margin-top: 6px;
		color: var(--paper-ink-3);
	}
	.label {
		margin-right: 7px;
		font-weight: var(--fw-item);
	}

	/* the first time it is seen: part by part, the pencil goes over it and runs down to its names */
	:global(.about-wait) .layer {
		--from: calc(var(--i) * 420ms + 250ms);
	}
	:global(.about-wait) .part {
		--from: calc(var(--i) * 420ms + 250ms);
	}
	:global(.about-wait) path:not(.dash) {
		stroke-dashoffset: calc(var(--l) + 2px);
	}
	:global(.about-wait) :is(.dash, .dot, .case) {
		opacity: 0;
	}
	:global(.about-wait) .part::before {
		transform: scaleY(0);
	}
	:global(.about-wait) .part::after {
		clip-path: inset(0 50%);
	}
	:global(.about-in) path:not(.dash) {
		stroke-dashoffset: 0;
		transition: stroke-dashoffset 1000ms cubic-bezier(0.4, 0.1, 0.3, 1) calc(var(--from) + var(--n, 0) * 70ms);
	}
	:global(.about-in) .case:not(.dash) {
		opacity: 1;
		transition:
			opacity 200ms ease calc(var(--from) + var(--n, 0) * 70ms),
			stroke-dashoffset 1000ms cubic-bezier(0.4, 0.1, 0.3, 1) calc(var(--from) + var(--n, 0) * 70ms);
	}
	:global(.about-in) .dash {
		opacity: 1;
		transition: opacity 500ms ease calc(var(--from) + 600ms);
	}
	:global(.about-in) .dot {
		opacity: 1;
		transition: opacity 200ms ease calc(var(--from) + 560ms);
	}
	:global(.about-in) .down:not(.dash) {
		transition:
			opacity 100ms ease calc(var(--from) + 640ms),
			stroke-dashoffset 620ms cubic-bezier(0.4, 0.1, 0.4, 1) calc(var(--from) + 640ms);
	}
	:global(.about-in) .part::before {
		transform: none;
		transition: transform 160ms linear calc(var(--from) + 1200ms);
	}
	:global(.about-in) .part::after {
		clip-path: inset(0);
		transition: clip-path 420ms cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--from) + 1340ms);
	}

	/* a narrower screen: the print stays with the names and closes in on the part being read */
	@media (max-width: 1199px) {
		.board {
			display: grid;
			grid-template-columns: minmax(0, 46fr) minmax(0, 54fr);
			column-gap: clamp(28px, 4vw, 48px);
		}
		.print {
			--ar: 1.24;
			position: sticky;
			top: calc(var(--head-h) + 24px);
			align-self: start;
			aspect-ratio: 1 / var(--ar);
		}
		.plate {
			top: 0;
			--cw: max(var(--w), var(--h) / var(--ar));
			--hv: calc(var(--cw) * var(--ar));
			--x0: clamp(0, var(--cx) - var(--cw) / 2, 1360 - var(--cw));
			--y0: clamp(0, var(--cy) - var(--hv) / 2, 765 - var(--hv));
			transform-origin: 0 0;
			transform: scale(calc(1360 / var(--cw))) translate(calc(var(--x0) / -1360 * 100cqw), calc(var(--y0) / -1360 * 100cqw));
			transition: transform 1100ms cubic-bezier(0.45, 0.05, 0.2, 1);
		}
		.tapes,
		.down,
		.dot,
		.part::before {
			display: none;
		}
		.part::after {
			clip-path: none !important;
		}
		.parts {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 52px;
			padding-top: 0;
		}
	}
	@media (max-width: 1199px) and (max-height: 560px) {
		.print {
			--ar: 0.78;
			top: calc(var(--head-h) + 12px);
		}
	}
	@media (max-width: 960px) {
		.head {
			display: block;
		}
		.head p {
			margin-top: 14px;
		}
	}
	@media (max-width: 720px) and (orientation: portrait) {
		.board {
			display: block;
		}
		.print {
			--ar: 0.54;
			z-index: 1;
			top: var(--head-h);
			margin-inline: calc(-1 * var(--side));
		}
		.parts {
			row-gap: 44px;
			padding-top: 28px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.plate {
			transition: none;
		}
	}
</style>
