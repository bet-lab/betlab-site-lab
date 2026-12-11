<script lang="ts">
	// The pinned stage. One plaster model stands on its plinth: an ordinary old building. As the page
	// scrolls it becomes, in turn, the form of each problem — the building leaking heat, one room cut
	// open, the wall hung with old equipment, the empty roof over the ground, the hot alley — and the
	// page's ground takes the colour of each backdrop. At the end the five forms stand in a row under
	// the line that names who this programme is for. Script: timeline.ts. Drawing: player.ts.
	import type { Attachment } from 'svelte/attachments';
	import Lines from './Lines.svelte';
	import { OPEN, OPEN_ALT, REVEAL, SCENES, SITE } from './copy.js';
	import { still } from './media.js';
	import { createPlayer, mix } from './player.js';
	import { STILL } from './tones.js';
	import { TRACK, place, restAt } from './timeline.js';

	let { onfail }: { onfail: () => void } = $props();

	const PLASTER = '#ebe7e1';
	const alts = [OPEN_ALT, ...SCENES.map((s) => s.alt)];
	const last = SCENES.length - 1;

	let active = $state(0);
	let lined = $state(false);
	let ready = $state(false);
	let under = $state(0);

	const slots: HTMLElement[] = [];
	let trackEl: HTMLElement | undefined;

	const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
	const lum = (h: string) => {
		const c = [1, 3, 5].map((i) => {
			const v = parseInt(h.slice(i, i + 2), 16) / 255;
			return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
		});
		return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
	};
	/** Words on a ground: whichever of the two inks stands further from it (no blend between them —
	 *  a grey between the two would fail on the mid grounds). */
	const DARK = '#000000';
	const LIGHT = '#f6f4f0';
	const LD = lum(DARK);
	const LL = lum(LIGHT);
	const inkOn = (ground: string) => {
		const L = lum(ground);
		return (L + 0.05) / (LD + 0.05) >= (LL + 0.05) / (L + 0.05) ? DARK : LIGHT;
	};

	function paint(ground: string) {
		const root = document.documentElement;
		root.style.setProperty('--fm-ground', ground);
		root.style.setProperty('--fm-ink', inkOn(ground));
	}

	/** Go to where form `k` rests. */
	function go(k: number) {
		if (!trackEl) return;
		const h = trackEl.querySelector<HTMLElement>('.pin')?.clientHeight ?? innerHeight;
		const top = trackEl.getBoundingClientRect().top + scrollY;
		scrollTo({ top: top + restAt(k) * h, behavior: 'smooth' });
	}

	const stage: Attachment<HTMLElement> = (track) => {
		trackEl = track;
		const pin = track.querySelector<HTMLElement>('.pin')!;
		const plate = pin.querySelector<HTMLElement>('.plate')!;
		const canvas = plate.querySelector('canvas')!;
		const line = pin.querySelector<HTMLElement>('.line')!;

		let tone: string = STILL[0];
		let lineE = 0;
		const ground = () => paint(lineE > 0 ? mix(tone, PLASTER, lineE) : tone);

		const small = plate.offsetWidth * Math.min(devicePixelRatio || 1, 2) <= 960;
		const player = createPlayer(canvas, {
			small,
			onready: () => (ready = true),
			onfail,
			ontone: (hex) => {
				tone = hex;
				ground();
			}
		});

		let raf = 0;
		let seen = false;
		let nowActive = 0;
		let nowLined = false;
		const read = () => {
			raf = 0;
			const h = pin.clientHeight || 1;
			const p = Math.min(TRACK, Math.max(0, -track.getBoundingClientRect().top / h));
			const at = place(p);
			const e = ease(Math.min(1, at.line / 0.85));
			pin.style.setProperty('--pos', at.pos.toFixed(4));
			pin.style.setProperty('--line', at.line.toFixed(4));
			pin.style.setProperty('--e', e.toFixed(4));
			if (e !== lineE) {
				lineE = e;
				ground();
			}
			player.set(at.pos);
			const a = Math.round(at.pos);
			if (a !== nowActive) active = nowActive = a;
			if (!seen) {
				seen = true;
				under = a;
				// before the canvas has drawn, the ground is the still's
				tone = STILL[a];
				ground();
			}
			const l = at.line > 0.5;
			if (l !== nowLined) lined = nowLined = l;
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(read);
		};

		// Where the plate goes when the forms line up: the last tile's picture box.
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

		let visible = true;
		const sync = () => player.run(visible && !document.hidden);
		const io = new IntersectionObserver(([en]) => {
			visible = en.isIntersecting;
			sync();
		});
		io.observe(track);
		document.addEventListener('visibilitychange', sync);
		addEventListener('scroll', onScroll, { passive: true });
		measure();
		sync();

		return () => {
			removeEventListener('scroll', onScroll);
			document.removeEventListener('visibilitychange', sync);
			if (raf) cancelAnimationFrame(raf);
			ro.disconnect();
			io.disconnect();
			player.destroy();
			trackEl = undefined;
		};
	};
</script>

<section class="track" style:--track={TRACK} data-tone="stage" {@attach stage}>
	<div class="pin">
		<div class="plate" role="img" aria-label={alts[lined ? 5 : active]}>
			<img src={still(under, 1536)} alt="" width="1536" height="1536" fetchpriority="high" />
			<canvas class:ready></canvas>
		</div>

		<nav class="index" aria-label="다섯 가지 문제" inert={lined}>
			<ul>
				{#each SCENES as s, i (s.name)}
					<li class:on={active === i + 1}><button type="button" onclick={() => go(i + 1)}>{s.name}</button></li>
				{/each}
			</ul>
		</nav>

		<div class="says" inert={lined}>
			<div class="say" style:--k={0} inert={active !== 0}>
				<h1 class="head-type"><Lines lines={OPEN.head} /></h1>
				<p>{OPEN.note}</p>
			</div>
			{#each SCENES as s, i (s.name)}
				<div class="say" style:--k={i + 1} inert={active !== i + 1}>
					<h2 class="head-type"><Lines lines={s.head} /></h2>
					<p>{s.body}</p>
				</div>
			{/each}
		</div>

		<div class="line" inert={!lined}>
			<div class="lh">
				<h2 class="head-type"><Lines lines={REVEAL.head} /></h2>
				<p class="mark"><span class="nm">{SITE.name}</span><span class="hm">{SITE.home}</span></p>
			</div>
			<ul class="row">
				{#each SCENES as s, i (s.name)}
					<li style:--i={i}>
						<span class="pic" {@attach (el) => { slots[i] = el; }}>
							{#if i < last}<img src={still(i + 1, 480)} alt="" width="480" height="480" loading="lazy" />{/if}
						</span>
						<span class="cap">{s.name}</span>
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
		background: var(--fm-ground, #707c85);
	}
	.pin {
		--pos: 0;
		--line: 0;
		--e: 0;
		--tx: 0px;
		--ty: 0px;
		--ts: 1;
		--cx: 61%;
		--plate: min(100svh - var(--head) - 36px, 54vw, 880px);
		--f: calc(1 - var(--e));
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		color: var(--fm-ink);
	}

	.plate {
		position: absolute;
		left: calc(var(--cx) - var(--plate) / 2);
		top: calc(var(--head) + (100svh - var(--head) - var(--plate)) / 2);
		width: var(--plate);
		height: var(--plate);
		transform-origin: 0 0;
		transform: translate(calc(var(--tx) * var(--e)), calc(var(--ty) * var(--e))) scale(calc(1 + (var(--ts) - 1) * var(--e)));
		will-change: transform;
		/* the backdrop of the photograph runs out into the page's; in the row it becomes a square tile */
		-webkit-mask-image:
			linear-gradient(to right, transparent, #000 calc(16% * var(--f)), #000 calc(100% - 12% * var(--f)), transparent),
			linear-gradient(to bottom, transparent, #000 calc(10% * var(--f)), #000 calc(100% - 8% * var(--f)), transparent);
		mask-image:
			linear-gradient(to right, transparent, #000 calc(16% * var(--f)), #000 calc(100% - 12% * var(--f)), transparent),
			linear-gradient(to bottom, transparent, #000 calc(10% * var(--f)), #000 calc(100% - 8% * var(--f)), transparent);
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

	/* ── the five problems, listed at the upper left ── */
	.index {
		position: absolute;
		left: var(--gut);
		top: calc(var(--head) + 7svh);
		opacity: calc(1 - var(--line) * 4);
	}
	.index ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.index li {
		position: relative;
		padding-left: 16px;
	}
	.index li::before {
		content: '';
		position: absolute;
		left: 0;
		top: 11px;
		bottom: 11px;
		width: 2px;
		background: var(--heat);
		transform: scaleY(0);
		transition: transform 0.3s ease;
	}
	.index li.on::before {
		transform: scaleY(1);
	}
	.index button {
		display: block;
		min-height: 36px;
		padding: 6px 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		line-height: 1.5;
		text-align: left;
		cursor: pointer;
	}
	.index li.on button {
		font-weight: var(--fw-item);
	}
	.index button:hover {
		text-decoration: underline;
		text-underline-offset: 5px;
	}

	/* ── the words beside the sculpture ── */
	.says {
		position: absolute;
		left: var(--gut);
		top: var(--head);
		bottom: 0;
		width: min(30em, calc(var(--cx) - var(--plate) * 0.42 - var(--gut)));
		display: grid;
		align-items: end;
		padding-bottom: 14svh;
		opacity: calc(1 - var(--line) * 4);
		/* the layer spans the column; only the words in view take the pointer */
		pointer-events: none;
	}
	.say:not([inert]) {
		pointer-events: auto;
	}
	.say {
		--d: max(var(--pos) - var(--k), var(--k) - var(--pos));
		grid-area: 1 / 1;
		opacity: clamp(0, 1 - var(--d) / 0.42, 1);
		transform: translateY(calc((var(--k) - var(--pos)) * 36px));
	}
	.say[inert] {
		pointer-events: none;
	}
	h1,
	.say h2 {
		margin: 0;
		font-size: var(--fs-scene);
	}
	h1 {
		font-size: var(--fs-hero);
	}
	.say p {
		margin: 18px 0 0;
		max-width: 26em;
		font-size: var(--fs-body);
		line-height: var(--lh-body);
	}

	/* ── the row: who this is for, and the five forms ── */
	.line {
		position: absolute;
		left: 0;
		right: 0;
		top: var(--head);
		bottom: 0;
		display: grid;
		align-content: center;
		justify-items: center;
		gap: 44px;
		padding: 0 var(--gut) 4svh;
		pointer-events: none;
	}
	.line:not([inert]) {
		pointer-events: auto;
	}
	.lh {
		text-align: center;
		opacity: clamp(0, (var(--line) - 0.55) / 0.3, 1);
		transform: translateY(calc((1 - clamp(0, (var(--line) - 0.55) / 0.3, 1)) * 14px));
	}
	.lh h2 {
		margin: 0;
		font-size: var(--fs-reveal);
	}
	.mark {
		margin: 26px 0 0;
		display: grid;
		gap: 2px;
		line-height: 1.4;
	}
	.mark .nm {
		font-size: 19px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.015em;
	}
	.mark .hm {
		font-size: var(--fs-small);
	}
	.row {
		--tile: min(calc((min(1120px, 100vw - 2 * var(--gut)) - 4 * 16px) / 5), 30svh);
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		gap: 16px;
	}
	.row li {
		width: var(--tile);
		display: grid;
		gap: 12px;
		justify-items: center;
	}
	.pic {
		position: relative;
		display: block;
		width: var(--tile);
		height: var(--tile);
		/* each form joins the row once the plate has passed its place */
		--in: clamp(0, (var(--e) - 0.42 - var(--i) * 0.13) / 0.12, 1);
		opacity: var(--in);
		transform: translateY(calc((1 - var(--in)) * 18px));
	}
	.row li:last-child .pic {
		opacity: 1;
		transform: none;
	}
	.pic img {
		display: block;
		width: 100%;
		height: 100%;
	}
	.cap {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		line-height: 1.4;
		text-align: center;
		text-wrap: balance;
		opacity: clamp(0, (var(--line) - 0.6) / 0.3, 1);
	}

	/* ── an upright screen: the plate at the top, the words beneath ── */
	@media (max-width: 899.98px), (max-aspect-ratio: 1/1) {
		.pin {
			--plate: min(118vw, 56svh, 640px);
			--cx: 50%;
		}
		.plate {
			top: calc(var(--head) - 2svh);
		}
		.index {
			display: none;
		}
		.says {
			left: var(--gut);
			right: var(--gut);
			top: calc(var(--head) + var(--plate) - 6svh);
			width: auto;
			align-items: start;
			padding-bottom: 0;
		}
		.say p {
			margin-top: 12px;
		}
		.line {
			gap: 28px;
		}
		.row {
			--tile: calc((100vw - 2 * var(--gut) - 2 * 12px) / 3);
			flex-wrap: wrap;
			justify-content: center;
			gap: 18px 12px;
			max-width: calc(3 * var(--tile) + 2 * 12px);
		}
		.row li {
			gap: 8px;
		}
	}
	/* a low wide window (a phone on its side): the plate beside the words again, as on a wide screen,
	   smaller words, and the five forms back in one row — stacked, they would not fit the height */
	@media (max-height: 560px) and (min-aspect-ratio: 1/1) {
		.pin {
			--plate: min(100svh - var(--head) - 12px, 50vw);
			--cx: 66%;
			/* the column beside the plate is narrow: the hand-set lines must still fit it whole */
			--fs-hero: clamp(18px, 3.2vw, 29px);
			--fs-scene: clamp(17px, 2.8vw, 23px);
			--fs-reveal: clamp(20px, 3vw, 27px);
		}
		.plate {
			top: calc(var(--head) + (100svh - var(--head) - var(--plate)) / 2);
		}
		.index {
			display: none;
		}
		.says {
			left: var(--gut);
			right: auto;
			top: var(--head);
			width: min(30em, calc(var(--cx) - var(--plate) / 2 - var(--gut) - 16px));
			align-items: end;
			padding-bottom: 8svh;
		}
		.say p {
			display: none;
		}
		.line {
			gap: 14px;
		}
		.row {
			--tile: min(calc((100vw - 2 * var(--gut) - 4 * 12px) / 5), max(72px, calc(100svh - var(--head) - 215px)));
			flex-wrap: nowrap;
			gap: 12px;
			max-width: none;
		}
	}
	/* lower still (a small phone on its side with the browser's bars): the forms speak without their names */
	@media (max-height: 340px) and (min-aspect-ratio: 1/1) {
		/* out of sight, still read aloud: the names tell the five forms apart */
		.cap {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.hm {
			display: none;
		}
		.line {
			gap: 10px;
			padding-bottom: 0;
		}
	}
</style>
