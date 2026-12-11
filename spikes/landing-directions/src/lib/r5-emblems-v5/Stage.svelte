<script lang="ts">
	// The pinned stage. One sculpture stands on its plinth; as the page scrolls it becomes, in turn,
	// the form of each research area, and that area's name stands beside it. At the end the plate
	// shrinks into the last place of a row where the other four forms are waiting: five doors.
	// The script is in timeline.ts, the drawing in player.ts.
	import type { Attachment } from 'svelte/attachments';
	import { emblems, forms, still } from './forms.js';
	import { say, to } from './copy.js';
	import { createPlayer } from './player.js';
	import { TRACK, place } from './timeline.js';
	import Lines from './Lines.svelte';
	import { TAIL, areaName, openNote, short } from './lines.js';

	let { onfail }: { onfail: () => void } = $props();

	/** The form nearest the scroll position: its words are the ones that can be reached. */
	let active = $state(0);
	/** The forms have gone into the row. */
	let lined = $state(false);
	/** The canvas has its first frame. */
	let ready = $state(false);
	/** The still under the canvas: the form the page opened on, until the canvas takes over. */
	let under = $state(0);
	/** An upright screen too short to keep the list of areas under the words: it shows only with the opening form. */
	let tight = $state(false);

	// plain, not state: the attachment below must not re-run when these are set
	const slots: HTMLElement[] = [];
	const last = emblems.length - 1;

	const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

	const stage: Attachment<HTMLElement> = (track) => {
		const pin = track.querySelector<HTMLElement>('.pin')!;
		const plate = pin.querySelector<HTMLElement>('.plate')!;
		const canvas = plate.querySelector('canvas')!;
		const line = pin.querySelector<HTMLElement>('.line')!;

		const small = plate.offsetWidth * Math.min(devicePixelRatio || 1, 2) <= 820;
		const player = createPlayer(canvas, { small, onready: () => (ready = true), onfail });

		let raf = 0;
		let seen = false;
		// what the state holds, kept here too so that reading it does not make the attachment depend on it
		let nowActive = 0;
		let nowLined = false;
		const read = () => {
			raf = 0;
			const h = pin.clientHeight || 1;
			const p = Math.min(TRACK, Math.max(0, -track.getBoundingClientRect().top / h));
			const at = place(p);
			pin.style.setProperty('--pos', at.pos.toFixed(4));
			pin.style.setProperty('--line', at.line.toFixed(4));
			pin.style.setProperty('--e', ease(Math.min(1, at.line / 0.85)).toFixed(4));
			player.set(at.pos);
			const a = Math.round(at.pos);
			if (a !== nowActive) active = nowActive = a;
			if (!seen) {
				seen = true;
				under = a;
			}
			const l = at.line > 0.5;
			if (l !== nowLined) lined = nowLined = l;
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(read);
		};

		// Where the plate goes when the forms line up: the last door's picture box. Offsets, not
		// client rects: the doors are mid-animation while this is measured.
		const measure = () => {
			player.resize();
			const slot = slots[last];
			if (slot) {
				let x = 0;
				let y = 0;
				for (let el: HTMLElement | null = slot; el && el !== pin; el = el.offsetParent as HTMLElement | null) {
					x += el.offsetLeft;
					y += el.offsetTop;
				}
				const w = plate.offsetWidth || 1;
				pin.style.setProperty('--tx', `${x - plate.offsetLeft}px`);
				pin.style.setProperty('--ty', `${y - plate.offsetTop}px`);
				pin.style.setProperty('--ts', (slot.offsetWidth / w).toFixed(5));
			}
			read();
		};
		const ro = new ResizeObserver(measure);
		ro.observe(pin);
		ro.observe(line);

		const tall = matchMedia('(max-aspect-ratio: 1/1) and (max-height: 779px)');
		const onTall = () => (tight = tall.matches);
		onTall();
		tall.addEventListener('change', onTall);

		let visible = true;
		const sync = () => player.run(visible && !document.hidden);
		const io = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			sync();
		});
		io.observe(track);
		document.addEventListener('visibilitychange', sync);
		addEventListener('scroll', onScroll, { passive: true });
		measure();
		sync();

		return () => {
			removeEventListener('scroll', onScroll);
			tall.removeEventListener('change', onTall);
			document.removeEventListener('visibilitychange', sync);
			if (raf) cancelAnimationFrame(raf);
			ro.disconnect();
			io.disconnect();
			player.destroy();
		};
	};
</script>

<section class="track" style:--track={TRACK} {@attach stage}>
	<div class="pin" data-under={lined ? '' : undefined}>
		<div class="plate" role="img" aria-label={forms[active].alt}>
			<img src={still(forms[under], 1536)} alt="" width="1536" height="1536" fetchpriority="high" />
			<canvas class:ready></canvas>
		</div>

		<div class="says" inert={lined}>
			{#each forms as f, k (f.key)}
				<div class="say" style:--k={k} inert={active !== k}>
					{#if f.topic}
						<h2><Lines text={f.topic.name} keep={areaName} /></h2>
						<p><Lines text={f.topic.about.en} keep={short} tail={TAIL} /></p>
						<a class="go" href={to(`research/${f.topic.slug}/`)}>{say.explore}</a>
					{:else}
						<h1>{say.open}</h1>
						<p><Lines text={say.openNote} keep={openNote} tail={TAIL} /></p>
					{/if}
				</div>
			{/each}
		</div>

		<nav class="index" aria-label="Research areas" inert={lined || (tight && active !== 0)}>
			<ul>
				{#each emblems as e, i (e.key)}
					<li class:on={active === i + 1}><a href={to(`research/${e.topic.slug}/`)}>{e.topic.name}</a></li>
				{/each}
			</ul>
		</nav>

		<div class="line" inert={!lined}>
			<div class="lh">
				<h2>{say.lineHead}</h2>
				<a href={to('research/')}>{say.allResearch}</a>
			</div>
			<ul class="doors">
				{#each emblems as e, i (e.key)}
					<li style:--i={i}>
						<a href={to(`research/${e.topic.slug}/`)}>
							<span class="pic" bind:this={slots[i]}>
								{#if i < last}<img src={still(e, 768)} alt="" width="768" height="768" />{/if}
							</span>
							<span class="txt"
								><span class="nm"><Lines text={e.topic.name} keep={areaName} /></span><span class="ab"
									><Lines text={e.topic.about.en} keep={short} tail={TAIL} /></span
								></span
							>
						</a>
					</li>
				{/each}
			</ul>
		</div>
	</div>
</section>

<style>
	.track {
		position: relative;
		height: calc((var(--track) + 1) * 100svh);
	}
	.pin {
		--pos: 0;
		--line: 0;
		--e: 0;
		--tx: 0px;
		--ty: 0px;
		--ts: 1;
		/* the plate's centre line, and its size */
		--cx: 57%;
		--plate: min(100svh - var(--em-head) - 56px, 50vw, 760px);
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}

	.plate {
		position: absolute;
		left: calc(var(--cx) - var(--plate) / 2);
		top: calc(var(--em-head) + (100svh - var(--em-head) - var(--plate)) / 2 - 6px);
		width: var(--plate);
		height: var(--plate);
		transform-origin: 0 0;
		/* 1 = full size; a narrow screen draws the plate back for a wide form, about the plinth */
		--fit: 1;
		transform: translate(calc(var(--tx) * var(--e)), calc(var(--ty) * var(--e))) scale(calc(1 + (var(--ts) - 1) * var(--e)))
			translate(calc(var(--plate) * 0.5 * (1 - var(--fit))), calc(var(--plate) * 0.82 * (1 - var(--fit)))) scale(var(--fit));
		will-change: transform;
		/* the photograph's backdrop runs out into the page's */
		-webkit-mask-image: linear-gradient(to right, transparent, #000 18%, #000 88%, transparent), linear-gradient(to bottom, transparent, #000 14%, #000 94%, transparent);
		mask-image: linear-gradient(to right, transparent, #000 18%, #000 88%, transparent), linear-gradient(to bottom, transparent, #000 14%, #000 94%, transparent);
		-webkit-mask-composite: source-in;
		mask-composite: intersect;
		pointer-events: none;
	}
	.plate img,
	.plate canvas {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
	}
	.plate canvas {
		opacity: 0;
		transition: opacity 0.45s ease;
	}
	.plate canvas.ready {
		opacity: 1;
	}

	/* ── the words beside the sculpture ── */
	.says {
		position: absolute;
		left: var(--em-gut);
		top: var(--em-head);
		bottom: 0;
		/* the plate's left margin is empty backdrop: the words may run a little way into it */
		width: calc(var(--cx) - var(--plate) * 0.36 - var(--em-gut));
		display: grid;
		align-items: end;
		padding-bottom: 15svh;
		box-sizing: border-box;
		opacity: calc(1 - var(--line) * 4);
	}
	.say {
		--d: max(var(--pos) - var(--k), var(--k) - var(--pos));
		grid-area: 1 / 1;
		opacity: clamp(0, 1 - var(--d) / 0.44, 1);
		transform: translateY(calc((var(--k) - var(--pos)) * 40px));
	}
	.say[inert] {
		pointer-events: none;
	}
	h1,
	.say h2 {
		margin: 0;
		font-stretch: var(--em-wide);
		font-weight: 420;
		letter-spacing: -0.018em;
		line-height: 1.06;
		text-wrap: balance;
	}
	h1 {
		font-size: clamp(27px, 2.9vw, 46px);
	}
	.say h2 {
		font-size: clamp(23px, 2.55vw, 38px);
	}
	.say p {
		margin: 16px 0 0;
		max-width: 30em;
		font-size: clamp(15px, 1.2vw, 17px);
		line-height: 1.5;
		color: var(--em-ink-2);
		text-wrap: pretty;
	}
	.go {
		display: inline-block;
		margin-top: 22px;
		padding: 6px 0;
		font-size: 15px;
		font-weight: 500;
		color: var(--em-ink);
		text-decoration: underline;
		text-decoration-color: var(--em-glow);
		text-decoration-thickness: 2px;
		text-underline-offset: 6px;
	}
	.go:hover {
		text-decoration-color: currentColor;
	}

	/* ── the five areas, listed at the right ── */
	.index {
		position: absolute;
		right: var(--em-gut);
		bottom: 15svh;
		width: calc(100% - var(--cx) - var(--plate) / 2 - var(--em-gut) - 16px);
		opacity: calc(1 - var(--line) * 4);
	}
	.index ul,
	.doors {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.index li {
		position: relative;
		padding-left: 14px;
	}
	.index li::before {
		content: '';
		position: absolute;
		left: 0;
		top: 8px;
		bottom: 8px;
		width: 2px;
		background: var(--em-glow);
		transform: scaleY(0);
		transition: transform 0.3s ease;
	}
	.index li.on::before {
		transform: scaleY(1);
	}
	.index a {
		display: block;
		padding: 6px 0;
		font-size: 13.5px;
		line-height: 1.3;
		color: var(--em-ink-2);
		text-decoration: none;
		transition: color 0.3s ease;
	}
	.index li.on a,
	.index a:hover {
		color: var(--em-ink);
	}
	.index a:hover {
		text-decoration: underline;
		text-underline-offset: 4px;
	}

	/* ── the row of doors ── */
	.line {
		position: absolute;
		left: var(--em-gut);
		right: var(--em-gut);
		top: var(--em-head);
		bottom: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding-bottom: 5svh;
		box-sizing: border-box;
	}
	.line[inert] {
		pointer-events: none;
	}
	.lh {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 24px;
		opacity: clamp(0, (var(--line) - 0.3) / 0.3, 1);
	}
	.lh h2 {
		margin: 0;
		font-size: clamp(22px, 2.3vw, 34px);
		font-stretch: var(--em-wide);
		font-weight: 420;
		letter-spacing: -0.015em;
		line-height: 1.1;
	}
	.lh a {
		font-size: 15px;
		font-weight: 500;
		color: var(--em-ink);
		text-decoration: underline;
		text-decoration-color: var(--em-glow);
		text-decoration-thickness: 2px;
		text-underline-offset: 6px;
		white-space: nowrap;
	}
	.lh a:hover {
		text-decoration-color: currentColor;
	}
	.doors {
		display: flex;
		gap: clamp(10px, 1.7vw, 24px);
		margin-top: clamp(14px, 4svh, 44px);
	}
	.doors li {
		/* each picture comes in once the plate, on its way to the last place, has passed its column */
		--a: clamp(0, (var(--line) - 0.16 - var(--i) * 0.15) / 0.25, 1);
		/* the words wait until the plate is nearly home */
		--b: clamp(0, (var(--line) - 0.68 - var(--i) * 0.02) / 0.22, 1);
		flex: 1 1 0;
		min-width: 0;
	}
	.doors .pic {
		opacity: var(--a);
		transform: translateY(calc((1 - var(--a)) * 22px));
	}
	.doors .txt {
		opacity: var(--b);
		transform: translateY(calc((1 - var(--b)) * 10px));
	}
	.doors a {
		display: block;
		color: inherit;
		text-decoration: none;
	}
	.pic {
		/* wider than its column: the photographs' empty margins overlap, the sculptures stand closer */
		--w: min(132%, 100svh - var(--em-head) - 230px);
		display: block;
		aspect-ratio: 1;
		width: var(--w);
		margin-left: calc(50% - var(--w) / 2);
		margin-top: calc(var(--w) * -0.08);
	}
	.pic img {
		display: block;
		width: 100%;
		height: 100%;
		-webkit-mask-image: linear-gradient(to right, transparent, #000 18%, #000 88%, transparent), linear-gradient(to bottom, transparent, #000 14%, #000 94%, transparent);
		mask-image: linear-gradient(to right, transparent, #000 18%, #000 88%, transparent), linear-gradient(to bottom, transparent, #000 14%, #000 94%, transparent);
		-webkit-mask-composite: source-in;
		mask-composite: intersect;
		transition: transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.doors a:hover .pic img,
	.doors a:focus-visible .pic img {
		transform: translateY(-6px);
	}
	.txt {
		display: grid;
		gap: 6px;
		margin-top: 4px;
		padding-right: 8px;
	}
	.nm {
		font-size: clamp(14px, 1.3vw, 18.5px);
		font-stretch: var(--em-wide);
		font-weight: 450;
		line-height: 1.2;
		letter-spacing: -0.005em;
		text-wrap: balance;
	}
	.doors a:hover .nm,
	.doors a:focus-visible .nm {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 4px;
	}
	.ab {
		font-size: 13.5px;
		line-height: 1.4;
		color: var(--em-ink-2);
		text-wrap: pretty;
	}

	a:focus-visible {
		outline: 2px solid var(--em-ink);
		outline-offset: 3px;
	}

	/* lines break where their meaning allows. Each name in the list at the right stays on one line:
	   where the column is narrower than the longest name, the list reaches left into the plate's
	   empty margin. The heading over the doors and its link each stay on one line (the link goes
	   under the heading when both do not fit). */
	.index {
		min-width: max-content;
	}
	.index a {
		white-space: nowrap;
	}
	.lh {
		flex-wrap: wrap;
		row-gap: 4px;
	}

	/* short and wide (a phone on its side): the words keep clear of a smaller plate */
	@media (max-height: 520px) {
		.pin {
			--plate: min(100svh - var(--em-head) - 12px, 44vw);
		}
		.says,
		.index {
			padding-bottom: 0;
			bottom: 9svh;
		}
		.say p {
			margin-top: 8px;
			font-size: 13.5px;
		}
		.go {
			margin-top: 8px;
			font-size: 14px;
		}
		.index a {
			padding: 3px 0;
			font-size: 12.5px;
		}
		.line {
			padding-bottom: 0;
		}
		.ab {
			display: none;
		}
		.pic {
			--w: min(132%, 100svh - var(--em-head) - 96px);
		}
	}

	/* upright screens: the sculpture above, the words under it */
	@media (max-aspect-ratio: 1/1) {
		.pin {
			--cx: 50%;
			/* wider than the screen: the photograph's empty margins fall outside it */
			--plate: min(128vw, 100svh - var(--em-head) - 250px, 760px);
		}
		.plate {
			top: calc(var(--em-head) - var(--plate) * 0.12);
		}
		/* the second form is the widest: on a narrow screen the plate draws back while it stands,
		   so that both its ends stay on the screen */
		@media (max-width: 560px) {
			.plate {
				--fit: calc(1 - 0.13 * max(0, 1 - max(var(--pos) - 2, 2 - var(--pos))));
			}
		}
		.says {
			left: var(--em-gut);
			right: var(--em-gut);
			width: auto;
			top: calc(var(--em-head) + var(--plate) * 0.84);
			bottom: auto;
			align-items: start;
			padding-bottom: 0;
		}
		.say p {
			margin-top: 10px;
		}
		.go {
			margin-top: 12px;
		}
		.index {
			left: var(--em-gut);
			right: var(--em-gut);
			width: auto;
			bottom: max(18px, 3svh);
		}
		.index li.on a {
			font-weight: 500;
		}
		.index a {
			padding: 4px 0;
		}
		.index li::before {
			display: none;
		}
		.index li {
			padding-left: 0;
		}
		.line {
			justify-content: flex-start;
			padding: 6px 0 0;
		}
		.lh a {
			font-size: 14px;
		}
		.doors {
			display: grid;
			gap: 0;
			margin-top: 10px;
		}
		.doors li {
			border-top: 1px solid rgb(27 25 25 / calc(0.24 * var(--b)));
		}
		.doors a {
			display: flex;
			align-items: center;
			gap: 12px;
		}
		.pic {
			flex: none;
			--w: clamp(64px, (100svh - var(--em-head) - 80px) / 5 - 8px, 120px);
			margin: 0;
		}
		.txt {
			margin-top: 0;
			gap: 3px;
		}
		.nm {
			font-size: 16.5px;
		}
		.ab {
			font-size: 13px;
		}
	}
	/* upright and short: no room for the list under an area's words */
	@media (max-aspect-ratio: 1/1) and (max-height: 779px) {
		.index {
			opacity: calc(1 - var(--pos) * 5);
		}
	}
</style>
