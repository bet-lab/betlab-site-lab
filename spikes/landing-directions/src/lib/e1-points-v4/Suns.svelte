<script lang="ts">
	// What is written into the second place where a new building practises (engine/suns.ts): what it lacks and who has it, what
	// a silver arc is, which day of practice it has come to, what the gold one is, and what all of it was good for. How long it
	// may practise can be set, by hand or with the keyboard: the arcs, the lit storeys and the number answer at once.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import { clamp } from './engine/ease.js';
	import type { Points } from './engine/engine.js';
	import type { Rect } from './engine/gl.js';
	import { comfortAfter, DAYS as ALL, hundredths } from './engine/learned.js';
	import type { Kind } from './engine/places.js';
	import { BEAT, daysOf, edgeAt, layOf, sunAt, turnedAt, type Lay, type SunsState } from './engine/suns.js';
	import type { Hush } from './engine/water.js';
	import { boxOf, cues, fade, onFaces, put, unmarked } from './written.js';

	const site = getSite();
	const words = $derived(say.suns[site.lang]);
	/** the practice moves in so many steps, each so many times as many days as the one before */
	const STEPS = 40;
	/** how quiet the picture goes behind each piece of writing */
	const QUIET: Record<string, number> = { fresh: 0.92, old: 0.96, arc: 0.7, gold: 0.92, now: 0.9, from: 0.85, to: 0.85, tell: 0.9 };
	type Name = 'fresh' | 'old' | 'arc' | 'gold' | 'now' | 'from' | 'to';

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), track = $state<HTMLElement>();
	const at: Partial<Record<Name, HTMLElement>> = $state({});
	/** days of practice so far, and those the number speaks of */
	let days = $state(1), whole = $state(ALL);
	const right = $derived(hundredths(comfortAfter(whole)));
	/** what it would come to without any: said as long as the practice has made a difference */
	const without = hundredths(comfortAfter(1)), better = $derived(right > without);

	let told: SunsState | undefined, lay: Lay | undefined, ends = [0, 0], key = '', held = false;
	const boxes: Record<string, Hush['at']> = {};
	const cue = cues();
	onFaces(() => (key = ''));

	/** a number of days as one would say it: no more figures than it has a use for */
	const tidy = (n: number) => (n < 100 ? Math.round(n) : n < 1000 ? Math.round(n / 5) * 5 : n < ALL * 0.99 ? Math.round(n / 50) * 50 : ALL);

	/** Puts everything where the building is on a view of this size; `a`: how far the place is there at all, `name`: where its
	 *  name stands. Returns the boxes of what is written, for the picture to go quiet behind it. */
	export function show(eng: Points | undefined, a: number, w: number, h: number, kind: Kind, name?: Rect): Hush[] | undefined {
		const s = (told = eng?.told.suns);
		if (!box) return;
		if (!s || a <= 0.02) {
			fade(box, 0);
			return;
		}
		fade(box, a);
		const phone = kind === 'phone', t = s.clock, count = s.asked === undefined ? Math.max(1, Math.round(daysOf(s.at))) : tidy(daysOf(s.asked)), end = s.asked === undefined ? ALL : count;
		if (days !== count) days = count;
		if (whole !== end) whole = end;
		const now = `${w} ${h} ${kind} ${site.lang}`;
		if (!lay || now !== key) {
			const l = (lay = layOf(w, h, kind)), { tower: b, water, mid, round } = l, half = phone ? w / 2 - 34 : Math.min(0.36 * w, 0.66 * round), edge = Math.min(112, Math.max(20, 0.044 * w)), pad = phone ? edge : Math.max(edge, mid - round * 1.13);
			ends = [mid - half, mid + half];
			put(at.fresh, phone ? pad : b.x + b.w + 20, phone ? 70 : water - b.h * 0.66);
			// (on the other side of the place's name, under the neighbours there)
			// (a phone has them in the sky, the one under the other)
			put(at.old, phone ? pad : b.x + b.w + 0.2 * b.h, phone ? 124 : water + 14);
			// (outside of the dome, where its shoulder leaves the sky free)
			const o = at.arc?.firstElementChild?.getBoundingClientRect();
			put(at.arc, pad, phone ? 70 : Math.max(w <= 900 ? 66 : 84, Math.min(water - round * 0.86, edgeAt(l, pad + (o?.width ?? 150)) - (o?.height ?? 50) - 14)));
			put(at.gold, 0, 0);
			put(at.now, mid, water);
			// (on a phone the ends of the line are so near those of the view that their names stand a little further in)
			const half1 = (el?: HTMLElement) => (el?.firstElementChild?.getBoundingClientRect().width ?? 60) / 2;
			put(at.from, Math.max(ends[0], half1(at.from) + Math.min(pad, 20)), water);
			put(at.to, Math.min(ends[1], w - half1(at.to) - Math.min(pad, 20)), water);
			if (track) Object.assign(track.style, { left: `${(ends[0] - 22).toFixed(1)}px`, width: `${(2 * half + 44).toFixed(1)}px`, top: `${(water - 22).toFixed(1)}px` });
			for (const [id, el] of Object.entries({ ...at, tell })) if (el) boxes[id] = boxOf(el, box);
			if (boxes.now) boxes.now[2] = Math.max(boxes.now[2], 62);
			key = now;
		}
		const q = clamp(s.at), x = ends[0] + (ends[1] - ends[0]) * q, wide = boxes.now?.[2] ?? 62, here = Math.min(Math.max(x, wide + 16), w - wide - 16);
		put(at.now, here, lay.water);
		if (boxes.now) boxes.now[0] = here;
		track?.style.setProperty('--at', `${(x - ends[0]).toFixed(1)}px`);
		// the name of the gold one goes with it: at its left, over the way it has come; where the view ends there, over it
		const g = boxes.gold, [sx, sy] = sunAt(lay, turnedAt(lay, t, s.rest)), rim = phone ? 20 : 24, off = 52 * lay.k, aside = !!g && sunAt(lay, -lay.halt)[0] - off - 2 * g[2] > rim;
		const gx = g && Math.max(rim, aside ? sx - off - 2 * g[2] : sx - g[2]), gy = g && Math.max(phone && boxes.tell ? boxes.tell[1] + boxes.tell[3] + 9 : 66, sy - 2 * g[3] - (aside ? 6 : phone ? 38 : 48) * lay.k);
		if (g) put(at.gold, gx, gy);
		cue.tick(s.run);
		const hand = cue.of('hand', t >= BEAT.told + 0.2);
		/** what stands on the water makes way for the place's name where a low window has them in one place */
		const clear = (id: string) => (name && boxes[id] && boxes[id][1] + boxes[id][3] > name.y + 3 && boxes[id][0] - boxes[id][2] < name.x + name.w + 12 ? 0 : 1);
		fade(track, hand);
		const there: Record<string, number> = {
			fresh: fade(at.fresh, cue.of('fresh', t >= 1.1 && t < BEAT.taken - 0.2)),
			old: fade(at.old, (phone ? 1 : clear('old')) * cue.of('old', t >= BEAT.give && t < BEAT.taken - (phone ? 0.3 : 0))),
			arc: fade(at.arc, cue.of('arc', t >= BEAT.first + 0.3 && t < BEAT.last)),
			gold: fade(at.gold, cue.of('gold', t >= BEAT.dawn + 1 && sx > (aside && g ? rim + off + 2 * g[2] : 0.05 * w))),
			now: fade(at.now, cue.of('now', t >= BEAT.first)),
			from: fade(at.from, clear('from') * hand * cue.of('from', here - wide - (boxes.from?.[0] ?? ends[0]) - (boxes.from?.[2] ?? 24) > 32)),
			to: fade(at.to, hand * cue.of('to', (boxes.to?.[0] ?? ends[1]) - here - wide - (boxes.to?.[2] ?? 40) > 32)),
			tell: fade(tell, cue.of('tell', t >= BEAT.told))
		};
		const where = { ...boxes, gold: g && ([g[0] + gx, g[1] + gy, g[2], g[3]] as Hush['at']) };
		return Object.entries(there).filter(([id, k]) => k > 0.02 && boxes[id]?.[2]).map(([id, k]) => ({ at: where[id as keyof typeof where] ?? boxes[id], a: QUIET[id] * k * a, soft: phone ? 22 : id === 'tell' ? 80 : id === 'now' ? 36 : 44 }));
	}

	const ask = (q: number) => {
		if (!told) return;
		told.asked = clamp(Math.round(q * STEPS) / STEPS);
		told.askedAt = told.clock;
	};
	const from = (e: PointerEvent) => {
		if (box) ask((e.clientX - box.getBoundingClientRect().left - ends[0]) / (ends[1] - ends[0]));
	};
	const onDown = (e: PointerEvent) => {
		if (e.button) return;
		held = true;
		track?.setPointerCapture(e.pointerId);
		from(e);
	};
	const onKey = (e: KeyboardEvent) => {
		const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key];
		if (by === undefined && e.key !== 'Home' && e.key !== 'End') return;
		e.preventDefault();
		let to = by === undefined ? (e.key === 'Home' ? 0 : 1) : (told?.asked ?? 1) + by / STEPS;
		// (among the first days a step is less than one: on to the next)
		if (by) while (to > 0 && to < 1 && tidy(daysOf(to)) === days) to += Math.sign(by) / STEPS;
		ask(to);
	};
</script>

<div class="written" bind:this={box}>
	<p class="at" bind:this={at.fresh}><span>{words.fresh[0]}<br /><small>{words.fresh[1]}</small></span></p>
	<p class="at" bind:this={at.old}><span>{words.old[0]}<br /><small>{words.old[1]}</small></span></p>
	<p class="at" bind:this={at.arc}><span>{words.arc[0]}<em class="silver">{words.arc[1]}</em>{words.arc[2]}<br />{words.arc[3]}</span></p>
	<p class="at" bind:this={at.gold}><span>{words.gold[0]}<em class="gold">{words.gold[1]}</em>{words.gold[2]}<br />{words.gold[3]}</span></p>
	<p class="at end" bind:this={at.from}><small>{words.day(1)}</small></p>
	<p class="at end" bind:this={at.to}><small>{words.day(ALL)}</small></p>
	<p class="at now" bind:this={at.now}><span>{words.practice(days)}</span></p>
	<div
		class="track"
		role="slider"
		tabindex="0"
		aria-label={words.slider}
		aria-valuemin={1}
		aria-valuemax={ALL}
		aria-valuenow={days}
		aria-valuetext="{words.practice(days)}, {words.then(right, better)}{better ? ` ${words.without(without)}` : ''}"
		bind:this={track}
		onpointerdown={onDown}
		onpointermove={(e) => held && from(e)}
		onpointerup={() => (held = false)}
		onpointercancel={() => (held = false)}
		onselectstart={unmarked}
		onkeydown={onKey}
	>
		<i></i>
	</div>
	<p class="tell" style:--tint="#ffcf92" bind:this={tell}>
		<strong><b>{words.span(whole)}</b></strong>
		<span>{words.mean}</span>
		<span>{words.then(right, better)}</span>
		<small class:same={!better}>{words.without(without)}</small>
	</p>
</div>

<style>
	em {
		font-style: normal;
	}
	.silver {
		color: #cfe0ff;
	}
	.gold {
		color: #ffcf92;
	}
	.now,
	.end {
		margin-top: 13px;
	}
	.now > *,
	.end > * {
		transform: translateX(-50%);
		text-align: center;
	}
	/* (it is one number and not a column of them: a 1 or a 7 needs no more room than it has) */
	.tell strong {
		font-variant-numeric: normal;
	}
	/* (it has a line more than the others: it stands lower, clear of the day over it) */
	.tell {
		bottom: calc(0.7 * var(--foot));
	}
	:global(.track.phone) .tell {
		bottom: auto;
	}
	/* (quieter than what it is held against; it keeps its place when there is nothing to say) */
	.tell small {
		margin-top: 2px;
		font-size: clamp(15px, min(1.12vw, 1.85vh), 20px);
		color: rgb(235 230 220 / 0.76);
	}
	.tell .same {
		visibility: hidden;
	}
	:global(.track.phone) .tell small {
		margin-top: 0;
		font-size: 14px;
	}
	/* (its longest line keeps the margin on the narrowest phones) */
	@media (max-width: 359px) {
		.tell span {
			font-size: 14px;
		}
	}
	/* (as wide on any day) */
	.now span {
		min-width: 10em;
	}
	/* a finger finds it: the line of the water's edge and what is round it */
	.track {
		height: 44px;
	}
	.track i {
		left: 22px;
		top: 22px;
	}
</style>
