<script lang="ts">
	// What is written into the second place (engine/taught.ts): who teaches, what the network keeps of them, and the new
	// building with the one number of the scene, how many days of its own it needs. The number is there from the start and goes
	// down as more of the city teaches. How many do can be moved, by hand or with the keyboard: the city and the days answer.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import { clamp, mix, smooth } from './engine/ease.js';
	import type { Points } from './engine/engine.js';
	import type { Rect } from './engine/gl.js';
	import type { Kind } from './engine/places.js';
	import { ALL, BEAT, daysAfter, footOf, frontOf, MOST, roofOf, seenAt, type LessonState } from './engine/taught.js';
	import type { Hush } from './engine/water.js';
	import { boxOf, cues, fade, onFaces, put, unmarked } from './written.js';

	const site = getSite();
	const words = $derived(say.taught[site.lang]);
	/** how quiet the picture goes behind each piece of writing */
	const QUIET: Record<string, number> = { first: 0.94, those: 0.88, learned: 0.85, common: 0.85, fresh: 0.75, tell: 0.9, by: 0.9 };

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), number = $state<HTMLElement>(), lines = $state<HTMLElement>(), track = $state<HTMLElement>();
	const at: Partial<Record<'first' | 'those' | 'learned' | 'common' | 'fresh' | 'by', HTMLElement>> = $state({});
	/** how many teach */
	let teachers = $state(0);
	const days = $derived(daysAfter(teachers));

	let told: LessonState | undefined, key = '', held = false, ends = [0, 0], left = 0;
	/** how many the number stood for when it was measured, and how wide it has been taken to be since (half of it, px) */
	let measured = -1, half = 0;
	/** half sizes and offsets of what is written, from the point each stands at */
	const boxes: Record<string, Hush['at']> = {};
	const cue = cues();
	onFaces(() => (key = ''));

	/** Puts everything where the buildings are on a view of this size; `a`: how far the place is there at all, `name`: where its
	 *  name stands. Returns the boxes of what is written, for the picture to go quiet behind it. */
	export function show(eng: Points | undefined, a: number, w: number, h: number, kind: Kind, name?: Rect): Hush[] | undefined {
		const s = (told = eng?.told.lesson);
		if (!box) return;
		if (!s || a <= 0.02) {
			fade(box, 0);
			return;
		}
		fade(box, a);
		const t = s.clock, phone = kind === 'phone';
		cue.tick(s.run);

		const size = `${w} ${h} ${kind} ${site.lang} ${Math.round(name?.w ?? 0)}`;
		if (size !== key) {
			boxes.tell = tell ? boxOf(tell, box) : [0, 0, 0, 0];
			measured = -1;
			if (lines) {
				const [x, y, half, up] = boxOf(lines, box), [, low, , down] = boxes.tell, top = y - up, foot = low + down;
				boxes.lines = [x, (top + foot) / 2, half, (foot - top) / 2];
			}
			left = phone ? boxes.tell[0] - boxes.tell[2] : (name?.x ?? 40);
			// (where there is no room for the handle between the name and the number, it stands over the name, by the city)
			let from = phone ? 34 : Math.max((name ? name.x + name.w : 0) + 48, 0.4 * w), to = phone ? w - 34 : Math.min(boxes.tell[0] - boxes.tell[2] - 56, from + 0.34 * w);
			const over = !phone && !!name && to - from < 200;
			if (over && name) [from, to] = [name.x, name.x + 0.44 * w];
			box.style.setProperty('--hand', over && name ? `${(h - name.y + 20).toFixed(1)}px` : 'var(--foot)');
			ends = [from, to];
			if (at.by) at.by.style.left = `${from.toFixed(1)}px`;
			for (const [id, el] of Object.entries(at)) if (el) {
				el.style.transform = '';
				boxes[id] = boxOf(el, box);
			}
			if (track) Object.assign(track.style, { left: `${(ends[0] - 22).toFixed(1)}px`, width: `${(ends[1] - ends[0] + 44).toFixed(1)}px` });
			key = size;
		}
		// The number grows shorter as it goes down, and the ground comes back beside it. (What it says now has been in the page since
		// the last frame. Its box begins at the top of the figures: over them the building is still to be seen in the ground.)
		if (number && measured !== teachers) {
			const [x, y, wide, up] = boxOf(number, box), over = 0.12 * parseFloat(getComputedStyle(number).fontSize);
			boxes.number = [x, y + over, wide, up - over];
			if (measured < 0) half = wide;
			measured = teachers;
		}
		const n = Math.round(s.n);
		if (teachers !== n) teachers = n;
		const all: Hush[] = [];
		/** writes a piece at a point of the view, and has the picture go quiet behind it */
		const write = (id: keyof typeof at, x: number, y: number, k: number, soft: number) => {
			put(at[id], x, y);
			fade(at[id], k);
			const b = boxes[id];
			if (k > 0.02 && b?.[2]) all.push({ at: [x + b[0], y + b[1], b[2], b[3]], a: QUIET[id] * k * a, soft });
		};
		const high = 72, l = s.lay, wide = (id: string) => 2 * (boxes[id]?.[2] ?? 0);
		// (where the network stands over its roof, its name is on its front for as long as that is dark)
		const [rx, ry] = seenAt(s, l.down ? frontOf(s) : roofOf(s));
		write('fresh', rx, Math.max(ry, high + 30), cue.of('fresh', t >= 0.1 && (!l.down || t < BEAT.one + BEAT.come + BEAT.think)), 30);
		// (one teaches at first, then more and more of them)
		// (who teaches stands over the city, or under it; what the network keeps over that)
		const many = t >= BEAT.more, top = l.down ? high : Math.max(0.135 * h, high), under = l.down ? seenAt(s, footOf(s))[1] + 14 : top;
		const mid = (id: string) => (l.down ? l.mid : Math.max(l.layers[2].a[0], left + wide('those') + 40 + wide(id) / 2));
		write('first', left, under, phone ? 0 : cue.of('first', t >= (l.down ? 0.9 : 0.15) && !many), 44);
		write('those', left, under, phone ? 0 : cue.of('those', many), 30);
		write('learned', mid('learned'), top, phone ? 0 : cue.of('learned', t >= BEAT.one + BEAT.come + 0.3 && !many), 30);
		write('common', mid('common'), top, phone ? 0 : cue.of('common', many), 30);

		const hand = cue.of('hand', t >= BEAT.told), x = mix(ends[0], ends[1], s.n / MOST), stands = cue.of('tell', t >= 0.15);
		fade(track, hand);
		track?.style.setProperty('--at', `${(x - ends[0]).toFixed(1)}px`);
		fade(at.by, cue.of('by', t >= 0.3));
		fade(tell, stands);
		if (boxes.by) all.push({ at: boxes.by, a: QUIET.by * a, soft: 40 });
		// (the number stands before the building's image in the wet ground, the lines under it on the ground alone)
		if (stands > 0.02 && boxes.number && boxes.lines) {
			const [x, y, wide, up] = boxes.number, k = QUIET.tell * stands * a * (phone ? 0.8 : 1);
			half += (wide - half) * 0.12;
			all.push({ at: [phone ? x - wide + half : x + wide - half, y, half, up], a: k, soft: 22 }, { at: boxes.lines, a: k, soft: phone ? 22 : 60 });
		}
		return all;
	}

	const ask = (n: number) => {
		if (!told) return;
		told.asked = Math.round(clamp(n / MOST) * MOST);
		told.askedAt = told.clock;
	};
	const from = (e: PointerEvent) => {
		if (box) ask(((e.clientX - box.getBoundingClientRect().left - ends[0]) / (ends[1] - ends[0])) * MOST);
	};
	const onDown = (e: PointerEvent) => {
		if (e.button) return;
		held = true;
		track?.setPointerCapture(e.pointerId);
		track?.focus({ preventScroll: true, focusVisible: false });
		from(e);
	};
	const onKey = (e: KeyboardEvent) => {
		const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key];
		if (by === undefined && e.key !== 'Home' && e.key !== 'End') return;
		e.preventDefault();
		ask(by === undefined ? (e.key === 'Home' ? 0 : MOST) : (told?.asked ?? teachers) + by);
	};
</script>

<div class="written" bind:this={box}>
	<p class="at those" bind:this={at.first}><span>{words.those[0]}</span></p>
	<p class="at those" bind:this={at.those}><span>{words.those[1]}</span></p>
	<p class="at common" bind:this={at.learned}><span>{words.common[0]}</span></p>
	<p class="at common" bind:this={at.common}><span>{words.common[1]}</span></p>
	<p class="at fresh" bind:this={at.fresh}><span>{words.fresh}</span></p>
	<p class="by" bind:this={at.by}>{words.by(teachers)}</p>
	<div
		class="track"
		role="slider"
		tabindex="0"
		aria-label={words.slider}
		aria-valuemin={0}
		aria-valuemax={MOST}
		aria-valuenow={teachers}
		aria-valuetext="{words.by(teachers)}, {words.days(days)}"
		style:--steps={MOST}
		bind:this={track}
		onpointerdown={onDown}
		onmousedown={unmarked}
		onpointermove={(e) => held && from(e)}
		onpointerup={() => (held = false)}
		onpointercancel={() => (held = false)}
		onselectstart={unmarked}
		onkeydown={onKey}
	>
		<i></i>
	</div>
	<p class="tell" style:--tint="#ffcf92" bind:this={tell}>
		<strong bind:this={number}><b>{words.days(days)}</b></strong>
		<span bind:this={lines}>{#each words.till as line, i (i)}{#if i}<br />{/if}{line}{/each}</span>
		<small>{words.of(ALL)}</small>
	</p>
</div>

<style>
	.common,
	.fresh {
		color: #cfe0ff;
	}
	.those {
		color: #ffcf92;
	}
	.fresh span {
		text-align: center;
		transform: translate(-50%, -100%);
	}
	.common span {
		text-align: center;
		transform: translate(-50%, 0);
	}
	.tell small {
		margin-top: 2px;
		font-size: clamp(15px, min(1.12vw, 1.85vh), 20px);
		color: rgb(235 230 220 / 0.76);
	}
	:global(.track.phone) .tell small {
		margin-top: 0;
		font-size: 14px;
	}
	/* (each is one number and not a column of them: a 1 needs no more room than it has) */
	.tell strong {
		font-variant-numeric: normal;
	}
	/* a dot for every building that can teach, and the hand on the last that does */
	.track {
		bottom: calc(var(--hand, var(--foot)) - 8px);
		height: 44px;
	}
	.track::before,
	.track::after {
		content: '';
		position: absolute;
		left: 22px;
		top: 20px;
		width: calc(100% - 44px);
		height: 4px;
		margin-left: -2px;
		background: radial-gradient(circle at 2px 2px, #ffcf92 1.4px, transparent 2px) 0 0 / calc((100% - 4px) / var(--steps)) 4px;
		padding-right: 4px;
	}
	.track::before {
		opacity: 0.42;
	}
	.track::after {
		clip-path: inset(0 calc(100% - var(--at, 100%) - 4px) 0 0);
	}
	.track i {
		left: 22px;
		top: 22px;
	}
	.by {
		position: absolute;
		left: 0;
		bottom: calc(var(--hand, var(--foot)) + 40px);
		margin: 0;
		font-size: var(--note);
		line-height: 1.5;
		font-weight: 470;
		font-variant-numeric: tabular-nums;
	}
</style>
