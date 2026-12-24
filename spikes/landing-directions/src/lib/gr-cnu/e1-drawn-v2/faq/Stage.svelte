<script lang="ts">
	// The questions, and beside them the room they are asked in: a sheet of tracing paper over an empty studio, and a pencil
	// drawing on it what will stand there. When a question is opened the eye goes to the thing that answers it, and that thing
	// comes to stand in its own drawing. On an upright screen the room is between the title and the questions, and its lower part
	// stays at the top of the screen while they are read.
	//
	// Standing still (`still`: less motion asked for, no script, or its first pictures did not come) it is the same room with
	// everything in it.
	import type { Snippet } from 'svelte';
	import Roll from '../apply/Roll.svelte';
	import PartTabs from '../PartTabs.svelte';
	import Lines from '../walk/Lines.svelte';
	import { clamp } from '../walk/timeline.js';
	import { calm, onframe, view } from '../walk/view.svelte.js';
	import { ALT, OPEN } from './copy.js';
	import { album, media, most, type Cut } from './pictures.js';
	import { room, type Room } from './room.js';
	import type { Thing } from './space.js';

	let {
		still = false,
		onfail,
		onpick,
		onpoint,
		children
	}: {
		still?: boolean;
		onfail: () => void;
		/** A thing in the picture was pressed, or is pointed at. */
		onpick: (t: Thing) => void;
		onpoint: (t: Thing | null) => void;
		/** The questions. */
		children: Snippet;
	} = $props();

	/** Pixels a canvas may have. */
	const MOST = 7e6;

	let box = $state<HTMLElement>();
	let title = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	let roll = $state<Roll>();
	let over = $state<HTMLElement>();
	/** The canvas has the room on it. */
	let drawn = $state(false);
	/** Everything is there, and the paper is gone. */
	let bare = $state(false);

	/** What was asked so far: a stage that begins again has it from the start. */
	const asked = new Set<Thing>();
	let now: Room | null = null;

	/** Its question was opened; `there`: it was open when the page came. */
	export function ask(t: Thing, there = false) {
		asked.add(t);
		now?.ask(t, there);
	}
	export const leave = (t: Thing) => now?.leave(t);
	export const point = (t: Thing | null) => now?.point(t);

	$effect(() => {
		if (still || view.reduced || calm()) return;
		if (!box || !title || !canvas || !roll || !over) return;
		const [el, words, tube, veil] = [box, title, roll, over];
		const cut: Cut = el.clientWidth < 600 ? 'p' : 'd';
		let gone = false;
		const pictures = album(cut, {
			came: (name) => made?.came(name),
			// without the paper there is nothing to draw on; a thing that does not come stays a drawing
			fail: () => !pictures.get('under') && onfail()
		});
		const made = room(canvas, pictures, (ratio) => most(cut, ratio), {
			drawn: (yes) => (drawn = yes),
			roll(edge, w, off, sides) {
				tube.set(edge, w, off);
				// the roll goes over into the page as the picture does
				if (edge) ['--from', '--l', '--till', '--r'].forEach((name, i) => veil.style.setProperty(name, `${sides[i]}px`));
			},
			there: () => (bare = true)
		});
		if (!made) {
			queueMicrotask(onfail);
			return () => pictures.stop();
		}
		now = made;
		for (const t of asked) made.ask(t, true);
		import('./plan.js').then(
			({ LINES }) => gone || made.draw(LINES),
			() => gone || onfail()
		);

		// ── how large it is, and how much of it is under the head of the page and under the title ──
		let [head, deep, wide] = [0, 0, 0];
		const covered = () => clamp(head - el.getBoundingClientRect().top, 0, deep);
		// the picture takes the title's place once that is gone
		const titled = () => wide && wide * clamp(1 + (words.getBoundingClientRect().bottom - head) / 90);
		const sized = new ResizeObserver(() => {
			const [w, h] = [el.clientWidth, el.clientHeight];
			if (!w || !h) return;
			const css = getComputedStyle(el);
			[head, wide] = [parseFloat(css.scrollMarginTop) || 0, parseFloat(css.scrollMarginLeft) || 0];
			const beside = css.getPropertyValue('--beside').trim() === '1';
			// as far as it goes under the head and stays there; beside the questions it only goes there as they end
			deep = beside ? 0.4 * h : Math.max(0, head - (parseFloat(css.top) || 0));
			made.fit({ w, h, ratio: Math.min(devicePixelRatio || 1, 3, Math.sqrt(MOST / (w * h))), beside, top: covered(), side: titled(), words: wide });
		});
		sized.observe(el);
		const undo = onframe(() => made.under(covered(), titled()));

		// ── the pointer in the picture: a short cut to what the list says too ──────────────────
		let under: Thing | null = null;
		const on = (t: Thing | null) => {
			if (t === under) return;
			under = t;
			el.style.cursor = t ? 'pointer' : '';
			made.point(t);
			onpoint(t);
		};
		const at = (e: MouseEvent) => {
			const r = el.getBoundingClientRect();
			return made.at(e.clientX - r.left, e.clientY - r.top);
		};
		const move = (e: PointerEvent) => e.pointerType !== 'touch' && on(at(e));
		const out = () => on(null);
		const press = (e: MouseEvent) => {
			const t = at(e);
			if (t) onpick(t);
		};
		el.addEventListener('pointermove', move);
		el.addEventListener('pointerleave', out);
		el.addEventListener('click', press);
		return () => {
			gone = true;
			undo();
			sized.disconnect();
			el.removeEventListener('pointermove', move);
			el.removeEventListener('pointerleave', out);
			el.removeEventListener('click', press);
			el.style.cursor = '';
			now = null;
			made.stop();
			pictures.stop();
			tube.set(null);
			drawn = bare = false;
		};
	});
</script>

<section class="ask" class:still aria-labelledby="faq-title">
	<div class="tabs"><PartTabs /></div>
	<div class="open" bind:this={title}>
		<h1 id="faq-title"><Lines lines={OPEN.title} /></h1>
		<p>{#each OPEN.lead as l, i (i)}{i ? ' ' : ''}<span class="ln">{l}</span>{/each}</p>
	</div>
	<div class="room" bind:this={box}>
		<div class="picture" class:drawn>
			<img class="empty" src={media('d/under')} srcset="{media('p/under')} 1400w, {media('d/under')} 2400w" sizes="(max-width: 639px) 124vw, 74vw" alt="" width="2400" height="1800" loading="lazy" decoding="async" fetchpriority="high" />
			<img class="all" src={media('d/all')} srcset="{media('p/all')} 1400w, {media('d/all')} 2400w" sizes="(max-width: 639px) 124vw, 74vw" alt={ALT.there} width="2400" height="1800" loading="lazy" decoding="async" />
		</div>
		<div class="scene" role="img" aria-label={bare ? ALT.there : ALT.drawn}>
			<canvas bind:this={canvas}></canvas>
			<div class="over" bind:this={over}><Roll bind:this={roll} /></div>
		</div>
	</div>
	<div class="list">{@render children()}</div>
</section>

<style>
	/* the words on the axis of the page; the room beside them, out to the right edge of the screen */
	.ask {
		position: relative;
		display: grid;
		--side: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		grid-template-columns: var(--side) clamp(320px, calc(206px + 16.4vw), 480px) clamp(12px, calc(4.6vw - 26px), 40px) minmax(0, 1fr);
		grid-template-rows: auto 1fr;
		padding-top: var(--head-h);
		background: var(--paper);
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
		grid-area: 1 / 2;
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
		grid-area: 2 / 2;
		padding-bottom: clamp(48px, 5vw, 80px);
	}

	/* ── the room ── */
	.room {
		grid-area: 1 / 4 / 3;
		position: sticky;
		top: var(--head-h);
		/* read by the script: what lies over its top, and the room the title takes at its left */
		scroll-margin: var(--head-h) 0 0 var(--words, 0px);
		--beside: 1;
		height: calc(100svh - var(--head-h));
		overflow: hidden;
		container-type: size;
		isolation: isolate;
	}
	.picture,
	.scene,
	.over,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	/* as the canvas lays it (space.ts: homeOn), `--k` px to a unit, and as it goes over into the paper of the page (room.ts: ends):
	   at an end of the photograph that is on the stage, and at the left */
	.picture {
		--k: min(100cqw / 1128, 100cqh / 960);
		--left: min(100cqw - 1333.333 * var(--k), -120 * var(--k));
		--spare: calc(100cqh - 1000 * var(--k));
		--up: min(var(--spare), max(0px, 0.42 * var(--spare) - 24px));
		--soft: clamp(30px, 6.5cqw, 60px);
		--from: 0px;
		--l: var(--soft);
		--r: clamp(0px, 2 * (100cqw - var(--left) - 1333.333 * var(--k)), 0.5 * var(--soft));
		--t: clamp(0px, 99 * var(--up), 44px);
		--f: clamp(0px, 99 * (var(--spare) - var(--up)), 60px);
		--none: rgb(0 0 0 / 0);
		--some: rgb(0 0 0 / 0.156);
		--half: rgb(0 0 0 / 0.5);
		--most: rgb(0 0 0 / 0.844);
		overflow: hidden;
		mask:
			linear-gradient(90deg, var(--none) var(--from), var(--some) calc(var(--from) + 0.25 * var(--l)), var(--half) calc(var(--from) + 0.5 * var(--l)), var(--most) calc(var(--from) + 0.75 * var(--l)), #000 calc(var(--from) + var(--l))),
			linear-gradient(270deg, var(--none) calc(100cqw - var(--left) - 1333.333 * var(--k)), var(--half) calc(100cqw - var(--left) - 1333.333 * var(--k) + 0.5 * var(--r)), #000 calc(100cqw - var(--left) - 1333.333 * var(--k) + var(--r))),
			linear-gradient(var(--none) max(0px, var(--up)), var(--some) calc(max(0px, var(--up)) + 0.25 * var(--t)), var(--half) calc(max(0px, var(--up)) + 0.5 * var(--t)), var(--most) calc(max(0px, var(--up)) + 0.75 * var(--t)), #000 calc(max(0px, var(--up)) + var(--t))),
			linear-gradient(0deg, var(--none) max(0px, var(--spare) - var(--up)), var(--some) calc(max(0px, var(--spare) - var(--up)) + 0.25 * var(--f)), var(--half) calc(max(0px, var(--spare) - var(--up)) + 0.5 * var(--f)), var(--most) calc(max(0px, var(--spare) - var(--up)) + 0.75 * var(--f)), #000 calc(max(0px, var(--spare) - var(--up)) + var(--f)));
		mask-composite: intersect;
	}
	.picture.drawn {
		visibility: hidden;
	}
	img {
		position: absolute;
		left: var(--left);
		top: var(--up);
		width: calc(1333.333 * var(--k));
		height: calc(1000 * var(--k));
		max-width: none;
		/* where it does not come, its description would lie across the edge of the picture */
		color: transparent;
	}
	.all,
	.still .empty {
		display: none;
	}
	.still .all {
		display: block;
	}
	.still .scene {
		display: none;
	}
	.over {
		pointer-events: none;
		mask-image: linear-gradient(90deg, transparent var(--from), #000 calc(var(--from) + var(--l)), #000 calc(var(--till) - var(--r)), transparent var(--till));
	}

	/* ── upright: the title beside the room, the questions under both ── */
	@media (max-width: 639px), (max-aspect-ratio: 1/1) {
		.ask {
			display: block;
			--words: calc(var(--pad) + 262px);
			--h: min(50svh, (100vw - var(--words) - 12px) * 0.948);
			--stay: min(var(--h), clamp(180px, 28svh, 300px));
		}
		.open {
			position: absolute;
			inset: var(--head-h) auto auto 0;
			z-index: 2;
			padding: var(--top) 0 0 var(--pad);
			pointer-events: none;
		}
		.room {
			--beside: 0;
			height: var(--h);
			top: calc(var(--head-h) - var(--h) + var(--stay));
			z-index: 1;
			overflow: visible;
			background: var(--paper);
		}
		/* what is read goes under it softly */
		.room::after {
			content: '';
			position: absolute;
			inset: 100% 0 auto;
			height: 20px;
			background: linear-gradient(var(--paper), rgb(239 236 229 / 0));
			pointer-events: none;
		}
		.list {
			padding: 0 var(--pad) clamp(48px, 12vw, 80px);
		}
		.picture {
			--k: min(100cqw / 1083.333, 100cqh / 1000);
			--left: calc(100cqw - 1333.333 * var(--k));
			--up: var(--spare);
			--soft: 40px;
			--from: max(0px, var(--left), var(--words));
			--l: clamp(0px, 2 * var(--from), var(--soft));
			--t: 16px;
			--f: 26px;
		}
		.over {
			overflow: hidden;
		}
	}
	/* a phone: the title, the room, the questions, one under the other */
	@media (max-width: 639px) {
		.ask {
			--top: 67px;
			--words: 0px;
			--h: min(92.3vw, 46svh);
		}
		.picture {
			--left: min(100cqw - 1333.333 * var(--k), 50cqw - 666.667 * var(--k));
		}
		.open {
			position: static;
			padding: var(--top) var(--pad) 8px;
		}
	}
	/* a phone lying down */
	@media (max-height: 460px) and (min-aspect-ratio: 1/1) {
		.ask {
			--top: 64px;
		}
		.tabs :global(.strip .tabs a) {
			padding-block: 9px 7px;
		}
	}

	/* ── standing still, the room does not stay over the questions ── */
	@media (max-width: 639px), (max-aspect-ratio: 1/1) {
		.still .room {
			position: relative;
			top: 0;
		}
	}
	@media (scripting: none), (prefers-reduced-motion: reduce) {
		.empty,
		.scene {
			display: none;
		}
		.all {
			display: block;
		}
	}
	@media ((scripting: none) or (prefers-reduced-motion: reduce)) and ((max-width: 639px) or (max-aspect-ratio: 1/1)) {
		.room {
			position: relative;
			top: 0;
		}
	}
</style>
