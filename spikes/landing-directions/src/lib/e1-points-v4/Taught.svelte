<script lang="ts">
	// What is written into the second place (engine/taught.ts): who teaches, what the network keeps of them, and the new
	// building, whose windows draw the power it expects to need tomorrow, with the hours under them and a line of dots for what
	// the day then came to. The one number of the scene, how many days of its own it needs, is there from the start and goes
	// down as more of the city teaches. How many do can be moved, by hand or with the keyboard: the city, the windows and the
	// days answer.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import { clamp, mix, smooth } from './engine/ease.js';
	import type { Points } from './engine/engine.js';
	import type { Rect } from './engine/gl.js';
	import type { Kind } from './engine/places.js';
	import { ALL, BEAT, CAME, countsAt, daysAfter, faceAt, footOf, frontOf, MOST, roofOf, seenAt, type LessonState } from './engine/taught.js';
	import type { Hush } from './engine/water.js';
	import { boxOf, cues, fade, onFaces, put, unmarked } from './written.js';

	const site = getSite();
	const words = $derived(say.taught[site.lang]);
	/** how quiet the picture goes behind each piece of writing */
	const QUIET: Record<string, number> = { first: 0.94, those: 0.88, learned: 0.85, common: 0.85, fresh: 0.75, known: 0.75, expected: 0.8, actual: 0.8, hours: 0.94, tell: 0.9, by: 0.9 };

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), number = $state<HTMLElement>(), lines = $state<HTMLElement>(), row = $state<HTMLElement>(), track = $state<HTMLElement>(), front = $state<HTMLElement>();
	const at: Partial<Record<'first' | 'those' | 'learned' | 'common' | 'fresh' | 'known' | 'expected' | 'actual' | 'hours' | 'by', HTMLElement>> = $state({});
	/** what the day came to, as a line over the windows from the upper left of them (px), and how thick its dots are */
	let came = $state(''), thick = $state(3);
	/** how many teach */
	let teachers = $state(0);
	const days = $derived(daysAfter(teachers));
	/** what the number stands for: while it learns alone, and once it is taught */
	const till = $derived([words.till(0), words.till(1)]);

	let told: LessonState | undefined, key = '', held = false, ends = [0, 0], left = 0;
	/** how many the number stood for when it was measured, and how wide it has been taken to be since (half of it, px) */
	let measured = -1, half = 0;
	/** a line of what is written over the picture (px) */
	let tier = 24;
	/** half sizes and offsets of what is written, from the point each stands at */
	const boxes: Record<string, Hush['at']> = {};
	const cue = cues();
	onFaces(() => (key = ''));

	/** storeys of its front */
	const UP = 7;
	/** The line through the hours of the day: level at either end, and nowhere higher or lower than the hours it goes through. */
	function course(s: LessonState): string {
		const [x0, y0] = seenAt(s, faceAt(s, 0, UP)), all = CAME.length, up = (i: number) => CAME[Math.max(0, Math.min(all - 1, i))], out: string[] = [];
		const slope = (i: number) => {
			const a = up(i) - up(i - 1), b = up(i + 1) - up(i);
			return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
		};
		for (let q = 0; q <= all * 10; q++) {
			const u = q / 10, i = Math.floor(u - 0.5), v = u - 0.5 - i, v2 = v * v, v3 = v2 * v;
			const [x, y] = seenAt(s, faceAt(s, u, up(i) * (2 * v3 - 3 * v2 + 1) + slope(i) * (v3 - 2 * v2 + v) + up(i + 1) * (3 * v2 - 2 * v3) + slope(i + 1) * (v3 - v2)));
			out.push(`${(x - x0).toFixed(1)} ${(y - y0).toFixed(1)}`);
		}
		return `M${out.join('L')}`;
	}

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
			let from = phone ? left : Math.max((name ? name.x + name.w : 0) + 48, 0.4 * w), to = phone ? w - 24 : Math.min(boxes.tell[0] - boxes.tell[2] - 56, from + 0.34 * w);
			const over = !phone && !!name && to - from < 200;
			if (over && name) [from, to] = [name.x, name.x + 0.44 * w];
			box.style.setProperty('--hand', over && name ? `${(h - name.y + 20).toFixed(1)}px` : 'var(--foot)');
			// (there is a dot for every teacher, and to the left of them a place for none)
			ends = [from - (to - from) / (MOST - 1), to];
			if (at.by) at.by.style.left = `${from.toFixed(1)}px`;
			// (the front of the new building stands square to the eye: what is on it moves as one)
			came = course(s);
			thick = Math.max(phone ? 2.6 : 3, 3.6 * s.lay.scale);
			const [x0, y0] = seenAt(s, faceAt(s, 0, UP));
			box.style.setProperty('--wide', `${(seenAt(s, faceAt(s, CAME.length, UP))[0] - x0).toFixed(1)}px`);
			box.style.setProperty('--tall', `${(seenAt(s, faceAt(s, 0, 0))[1] - y0).toFixed(1)}px`);
			for (const [id, el] of Object.entries(at)) if (el) {
				el.style.transform = '';
				boxes[id] = boxOf(el, box);
			}
			tier = (at.fresh?.firstElementChild as HTMLElement | undefined)?.offsetHeight ?? tier;
			if (row) Object.assign(row.style, { left: `${(from - 2).toFixed(1)}px`, width: `${(to - from + 4).toFixed(1)}px` });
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
		const known = t >= countsAt(1) - (l.down ? BEAT.give : 0), top = l.down ? high : Math.max(0.135 * h, high), line = top + tier;
		// (on a low view it stands nearly level with the others: then it does)
		const sign = l.down ? Math.max(ry, high + 30) : Math.abs(ry - line) < 20 ? line : Math.max(ry, line);
		write('fresh', rx, sign, cue.of('fresh', t >= 0.1 && !known), 30);
		// (on its front, what it expects stands over the windows of the night, and what came of it over those of the evening, clear of
		// both; the hours go along its foot)
		const drawn = clamp((t - BEAT.came[0]) / (BEAT.came[1] - BEAT.came[0])), last = CAME.length - 1, over = (a: number, b: number) => Math.min(UP - 0.6, Math.max(s.high[a], s.high[b], CAME[a], CAME[b]) + (phone ? 2 : 1));
		const [fx, fy] = seenAt(s, faceAt(s, 0, UP)), foot = seenAt(s, footOf(s))[1];
		put(front, fx, fy);
		fade(front, drawn > 0 ? 1 : 0);
		box.style.setProperty('--come', drawn.toFixed(3));
		write('expected', ...seenAt(s, faceAt(s, phone ? 0.9 : 1, over(0, 1))), cue.of('expected', t >= countsAt(1) + 0.3), 18);
		write('actual', ...seenAt(s, faceAt(s, phone ? 7.25 : 7, over(last - 1, last))), cue.of('actual', drawn > 0.8), 18);
		write('hours', seenAt(s, faceAt(s, 0, 0))[0], foot + (phone ? 3 : 4), cue.of('hours', t >= countsAt(1)), 24);
		// (what they are is told over its roof, or under its hours; on a phone the lines of the number say it)
		write('known', rx, l.down ? foot + 54 : sign, phone ? 0 : cue.of('known', known), 30);
		// (one teaches at first, then more and more of them)
		// (who teaches stands over the city, or under it; what the network keeps over that)
		const many = t >= BEAT.more, under = l.down ? seenAt(s, footOf(s))[1] + 14 : top;
		const mid = (id: string) => (l.down ? l.mid : Math.max(l.layers[2].a[0], left + wide('those') + 40 + wide(id) / 2));
		write('first', left, under, phone ? 0 : cue.of('first', t >= (l.down ? 0.9 : 0.15) && !many), 44);
		write('those', left, under, phone ? 0 : cue.of('those', many), 30);
		write('learned', mid('learned'), top, phone ? 0 : cue.of('learned', t >= BEAT.one + BEAT.come + 0.3 && !many), 30);
		write('common', mid('common'), top, phone ? 0 : cue.of('common', many), 30);

		const hand = cue.of('hand', t >= BEAT.told), x = mix(ends[0], ends[1], s.n / MOST), stands = cue.of('tell', t >= 0.15);
		fade(track, hand);
		box.style.setProperty('--at', `${(x - ends[0]).toFixed(1)}px`);
		// (nobody has taught it anything yet: until then there is nothing to say of those who do)
		const by = cue.of('by', t >= countsAt(1) - 0.1);
		fade(at.by, by);
		fade(row, by);
		fade(tell, stands);
		if (boxes.by && by > 0.02) {
			// (and the dots under it)
			const [, y, , up] = boxes.by, end = ends[1], from = boxes.by[0] - boxes.by[2];
			all.push({ at: boxes.by, a: QUIET.by * by * a, soft: 40 }, { at: [(from + end) / 2, y + up + 22, (end - from) / 2, 8], a: QUIET.by * by * a, soft: 26 });
		}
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
	<p class="at fresh" bind:this={at.fresh}><span>{words.fresh[0]}</span></p>
	<p class="at fresh" bind:this={at.known}><span>{words.fresh[1]}</span></p>
	<div class="front" aria-hidden="true" bind:this={front}>
		<svg style:--thick={thick}>{#each [4.4, 3.4, 2.4] as wide (wide)}<path class="night" style:--wider={wide} d={came} />{/each}<path d={came} /></svg>
	</div>
	<p class="at expected" bind:this={at.expected}><span>{words.day[0]}</span></p>
	<p class="at actual" bind:this={at.actual}><span>{words.day[1]}</span></p>
	<p class="at hours" bind:this={at.hours}>{#each words.hours as hour, i (i)}<span style:--i={i + 1}>{hour}</span>{/each}</p>
	<p class="by" bind:this={at.by}>{words.by(teachers)}</p>
	<div class="row" aria-hidden="true" style:--steps={MOST - 1} bind:this={row}></div>
	<div
		class="track"
		role="slider"
		tabindex="0"
		aria-label={words.slider}
		aria-valuemin={0}
		aria-valuemax={MOST}
		aria-valuenow={teachers}
		aria-valuetext="{words.by(teachers)}, {words.days(days)}"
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
		<span bind:this={lines}>
			{#each till[1] as line, i (i)}
				<span class="line">
					<span class:off={!teachers && till[0][i] !== line} aria-hidden={!teachers && till[0][i] !== line}>{line}</span>
					{#if till[0][i] !== line}<span class:off={!!teachers} aria-hidden={!!teachers}>{till[0][i]}</span>{/if}
				</span>
			{/each}
		</span>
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
	/* (its windows, and what is laid over them) */
	.front {
		position: absolute;
		left: 0;
		top: 0;
		width: var(--wide);
		height: var(--tall);
		clip-path: inset(-12px calc(100% * (1 - var(--come, 0)) - 6px) -12px -6px);
	}
	.front svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.front path {
		fill: none;
		stroke: #f4f7ff;
		stroke-width: var(--thick);
		stroke-linecap: round;
		stroke-dasharray: 0 calc(var(--thick) * 2.5px);
	}
	/* (the night comes in a little on either side of it, so that it is seen on a lit window as well) */
	.front .night {
		stroke: rgb(var(--bg-rgb) / 0.3);
		stroke-width: calc(var(--thick) * var(--wider));
		stroke-dasharray: none;
	}
	.expected {
		color: #ffcf92;
	}
	:is(.expected, .actual) span {
		transform: translate(-50%, -50%);
	}
	.hours {
		color: rgb(235 230 220 / 0.96);
		font-size: clamp(14px, min(1.08vw, 1.76vh), 18px);
	}
	.hours span {
		position: absolute;
		left: calc(var(--wide) * var(--i) / 4);
		transform: translate(-50%, 0);
	}
	:global(.track.phone) :is(.expected, .actual, .hours) {
		font-size: 13px;
	}
	.common span {
		text-align: center;
		transform: translate(-50%, 0);
	}
	.tell small {
		margin-top: 2px;
		font-size: clamp(15px, min(1.12vw, 1.85vh), 20px);
		color: rgb(235 230 220 / 0.86);
	}
	/* (what it says while it learns alone stands where it says the rest once it is taught) */
	.line {
		display: grid;
	}
	.line > span {
		grid-area: 1 / 1;
		transition: opacity 0.4s;
	}
	.line > .off {
		opacity: 0;
	}
	:global(.track.phone) .tell small {
		margin-top: 0;
		font-size: 14px;
	}
	/* (each is one number and not a column of them: a 1 needs no more room than it has) */
	.tell strong {
		font-variant-numeric: normal;
	}
	/* a dot for every building that can teach: those that do are lit, and once all of them do there is a hand on the last */
	.track {
		bottom: calc(var(--hand, var(--foot)) - 8px);
		height: 44px;
	}
	.row {
		position: absolute;
		bottom: calc(var(--hand, var(--foot)) + 12px);
		height: 4px;
	}
	.row::before,
	.row::after {
		content: '';
		position: absolute;
		inset: 0;
		background: radial-gradient(circle at 2px 2px, #ffcf92 1.4px, transparent 2px) 0 0 / calc((100% - 4px) / var(--steps)) 4px;
	}
	.row::before {
		opacity: 0.36;
	}
	.row::after {
		clip-path: inset(-2px calc(100% - var(--at, 100%) + (100% - 4px) / var(--steps) - 4px) -2px 0);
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
