<script lang="ts">
	// What is written into the first place (engine/mornings.ts): tonight's hour, how mild or bitter the night may get, the
	// hour the heating comes on with what it means, and in how many of the hundred mornings the room is warm. The hour can
	// be moved, by hand or with the keyboard: the nights and their windows answer at once.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import type { Points } from './engine/engine.js';
	import { BEAT, CHOSEN, endOf, ENOUGH, hourFrom, layOf, MANY, REACH, SPREAD, xOf, yOf, type Lay, type MorningsState } from './engine/mornings.js';
	import type { Kind } from './engine/places.js';

	const site = getSite();
	const words = $derived(say.mornings[site.lang]);
	/** the hour moves in steps of five minutes */
	const STEP = 1 / 12;
	const MILD = 4.4, BITTER = 5.2, mild = endOf(MILD, true), bitter = endOf(BITTER, false);
	const clock = (hour: number) => {
		const m = Math.round(((22 + hour) % 24) * 12) * 5;
		return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;
	};

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), track = $state<HTMLElement>();
	let at: Record<'now' | 'mild' | 'bitter' | 'heat' | 'eight', HTMLElement | undefined> = $state({ now: undefined, mild: undefined, bitter: undefined, heat: undefined, eight: undefined });
	let count = $state(0), saved = $state(0), start = $state(0), asked = $state(false), stage = $state<'usual' | 'moves' | 'made'>('usual');
	const note = $derived.by(() => {
		if (asked) return count < ENOUGH ? words.late(MANY - count) : start < CHOSEN - STEP / 2 ? words.early(Math.round((CHOSEN - start) * 12) * 5) : words.chosen(ENOUGH);
		return stage === 'usual' ? words.usual : stage === 'made' ? words.chosen(ENOUGH) : '';
	});

	let told: MorningsState | undefined, lay: Lay | undefined, key = '', seat: [number, number, number, number] = [0, 0, 0, 0], held = false;
	const smooth = (a: number, b: number, x: number) => {
		const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
		return t * t * (3 - 2 * t);
	};
	const fade = (el: HTMLElement | undefined, a: number) => {
		if (!el) return;
		el.style.opacity = a.toFixed(3);
		// (what is in a hidden layer stays hidden with it: a handle nobody sees must not catch the pointer of the next place)
		el.style.visibility = a > 0.02 ? 'inherit' : 'hidden';
	};
	const put = (el: HTMLElement | undefined, x: number, y: number) => {
		if (el) el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
	};

	/** Puts everything where the nights are on a view of this size; `a`: how far the place is there at all. Returns the box of
	 *  the number under the building, for the picture to go quiet behind it. */
	export function show(eng: Points | undefined, a: number, w: number, h: number, kind: Kind) {
		const s = (told = eng?.told.nights);
		if (!box) return;
		if (!s || a <= 0.02) {
			fade(box, 0);
			return;
		}
		fade(box, a);
		const now = `${w} ${h} ${kind} ${site.lang}`;
		if (!lay || now !== key) {
			lay = layOf(w, h, kind);
			const o = box.getBoundingClientRect(), r = tell?.getBoundingClientRect();
			if (r) seat = [r.left - o.left + r.width / 2, r.top - o.top + r.height / 2, r.width / 2, r.height / 2];
			put(at.now, lay.x0, lay.y0);
			put(at.mild, xOf(lay, MILD), yOf(lay, mild));
			put(at.bitter, xOf(lay, BITTER), yOf(lay, bitter));
			put(at.eight, lay.x1, lay.water);
			box.style.setProperty('--right', `${(w - lay.right).toFixed(1)}px`);
			box.style.setProperty('--left', `${lay.left.toFixed(1)}px`);
			box.style.setProperty('--room', `${(xOf(lay, CHOSEN) - 16).toFixed(1)}px`);
			if (track) {
				const from = xOf(lay, REACH[0]), to = xOf(lay, REACH[1]);
				track.style.left = `${from.toFixed(1)}px`;
				track.style.width = `${(to - from).toFixed(1)}px`;
				track.style.top = `${lay.water}px`;
			}
			key = now;
		}
		const t = s.clock, x = xOf(lay, s.start);
		put(at.heat, x, lay.water);
		track?.style.setProperty('--at', `${(x - xOf(lay, REACH[0])).toFixed(1)}px`);
		if (count !== s.count) count = s.count;
		const share = Math.round(s.saved * 100);
		if (saved !== share) saved = share;
		if (Math.abs(start - s.start) > 0.004) start = s.start;
		if (asked !== (s.asked !== undefined)) asked = s.asked !== undefined;
		const is = t < BEAT.choice + 0.25 ? 'usual' : t < BEAT.made - 0.35 ? 'moves' : 'made';
		if (stage !== is) stage = is;
		fade(at.now, smooth(BEAT.past + 0.4, BEAT.now, t));
		fade(at.mild, smooth(3.5, 4.2, t));
		fade(at.bitter, smooth(3.9, 4.6, t));
		fade(at.heat, smooth(4.1, 4.6, t));
		fade(track, smooth(4.1, 4.6, t));
		fade(at.eight, smooth(BEAT.eight - 0.6, BEAT.eight - 0.1, t));
		// (the number is there once every night has had its answer: before, it would be half a count)
		const counted = smooth(BEAT.eight + SPREAD - 0.05, BEAT.eight + SPREAD + 0.4, t);
		fade(tell, counted);
		// (on a phone it stands beside the building, over an all but empty sky)
		return [{ at: seat, a: kind === 'phone' ? 0 : 0.88 * counted * a, soft: 72 }];
	}

	const ask = (hour: number) => {
		if (told) told.asked = Math.min(REACH[1], Math.max(REACH[0], Math.round(hour / STEP) * STEP));
	};
	const from = (e: PointerEvent) => {
		if (box && lay) ask(hourFrom(lay, e.clientX - box.getBoundingClientRect().left));
	};
	const onDown = (e: PointerEvent) => {
		if (e.button) return;
		held = true;
		track?.setPointerCapture(e.pointerId);
		from(e);
	};
	const onKey = (e: KeyboardEvent) => {
		const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -6, PageUp: 6 }[e.key];
		if (by === undefined && e.key !== 'Home' && e.key !== 'End') return;
		e.preventDefault();
		ask(by === undefined ? REACH[e.key === 'Home' ? 0 : 1] : (told?.asked ?? start) + by * STEP);
	};
</script>

<div class="told" bind:this={box}>
	<p class="at now" bind:this={at.now}><span>{words.now}</span><small>{words.indoors}</small></p>
	<p class="at mild" bind:this={at.mild}><small>{words.mild}</small></p>
	<p class="at bitter" bind:this={at.bitter}><small>{words.bitter}</small></p>
	<p class="at heat" bind:this={at.heat}><span><em>{words.heat(clock(start))}</em><small>{note}</small></span></p>
	<p class="at eight" bind:this={at.eight}><span>{words.eight}</span></p>
	<div
		class="track"
		role="slider"
		tabindex="0"
		aria-label={words.slider}
		aria-valuemin={REACH[0]}
		aria-valuemax={REACH[1]}
		aria-valuenow={start}
		aria-valuetext="{clock(start)}, {words.count[0]}{count}{words.count[1]} {words.mean}"
		bind:this={track}
		onpointerdown={onDown}
		onpointermove={(e) => held && from(e)}
		onpointerup={() => (held = false)}
		onpointercancel={() => (held = false)}
		onkeydown={onKey}
	>
		<i></i>
	</div>
	<p class="tell" bind:this={tell}>
		<strong>{words.count[0]}<b>{count}</b>{words.count[1]}</strong>
		<span>{words.mean}<i>{words.and}</i></span>
		<small>{words.spared(saved)}</small>
	</p>
</div>

<style>
	.told {
		position: absolute;
		inset: 0;
		z-index: 3;
		visibility: hidden;
		pointer-events: none;
		color: var(--on-pic);
		text-shadow: 0 0 10px rgb(var(--bg-rgb) / 0.9), 0 0 3px rgb(var(--bg-rgb) / 0.8);
	}
	.at {
		position: absolute;
		left: 0;
		top: 0;
		margin: 0;
		white-space: nowrap;
	}
	/* what is written stands off its point: over it, or to its left */
	.at > * {
		display: block;
	}
	.at span {
		font-size: 17px;
		line-height: 1.3;
		font-weight: 500;
	}
	.at small {
		font-size: 15px;
		line-height: 1.4;
		font-weight: 450;
		color: rgb(235 230 220 / 0.84);
	}
	.now {
		margin: -70px 0 0 -4px;
	}
	.mild {
		margin: -48px 0 0 0;
	}
	.bitter,
	.eight {
		width: 0;
	}
	.bitter > *,
	.eight > * {
		width: max-content;
		transform: translateX(-100%);
	}
	.bitter {
		margin: 16px 0 0 -10px;
	}
	/* (it grows upward from the water) */
	.heat span {
		position: absolute;
		right: 16px;
		bottom: 9px;
		width: max-content;
		text-align: right;
	}
	.heat em {
		display: block;
		font-style: normal;
		color: var(--amber);
		font-variant-numeric: tabular-nums;
	}
	.heat small {
		display: block;
		min-height: 1.4em;
	}
	.eight {
		margin: 10px 0 0 -2px;
	}
	/* the hour the heating comes on is a handle on the water's edge */
	.track {
		position: absolute;
		height: 44px;
		margin-top: -22px;
		pointer-events: auto;
		cursor: ew-resize;
		touch-action: pan-y;
		outline: none;
		-webkit-tap-highlight-color: transparent;
	}
	.track i {
		position: absolute;
		left: 0;
		top: 50%;
		width: 15px;
		height: 15px;
		margin: -7.5px;
		border-radius: 50%;
		background: #ffd9a2;
		box-shadow:
			0 0 0 4px rgb(var(--bg-rgb)),
			0 0 0 5.5px rgb(224 176 116 / 0.75),
			0 0 22px 4px rgb(224 176 116 / 0.45);
		transform: translate3d(var(--at, 0), 0, 0);
	}
	.track:focus-visible i {
		box-shadow:
			0 0 0 4px rgb(var(--bg-rgb)),
			0 0 0 7px var(--on-pic);
	}
	.tell {
		position: absolute;
		right: var(--right, var(--pad));
		bottom: 9vh;
		margin: 0;
		text-align: right;
	}
	.tell strong {
		display: block;
		font-family: var(--display);
		font-size: clamp(40px, 5vw, 76px);
		line-height: 1;
		font-weight: 330;
		letter-spacing: -0.03em;
		white-space: nowrap;
	}
	.tell b {
		font-weight: 400;
		color: #ffcf92;
	}
	.tell span,
	.tell small {
		display: block;
		font-size: 18px;
		line-height: 1.45;
	}
	.tell span {
		margin-top: 10px;
	}
	.tell small {
		color: rgb(235 230 220 / 0.84);
	}
	.tell i {
		font-style: normal;
	}
	:global(.track.phone) .tell {
		right: auto;
		left: var(--pad);
		top: calc(var(--head) + 14px);
		bottom: auto;
		text-align: left;
	}
	:global(.track.phone) .tell strong {
		font-size: 42px;
	}
	:global(.track.phone) .tell strong:lang(ko) {
		font-size: 34px;
		line-height: 42px;
	}
	:global(.track.phone) .tell span {
		max-width: calc(var(--left) - var(--pad) - 14px);
		margin-top: 4px;
		font-size: 15px;
		line-height: 1.38;
		text-wrap: balance;
	}
	:global(.track.phone) .heat small {
		max-width: min(11.2em, calc(var(--room) - var(--pad)));
		white-space: normal;
		text-wrap: balance;
	}
	:global(.track.phone) .mild,
	:global(.track.phone) .bitter,
	:global(.track.phone) .now small,
	:global(.track.phone) .tell small,
	:global(.track.phone) .tell i {
		display: none;
	}
	:global(.track.phone) .now {
		margin-top: -44px;
	}
	:global(.track.phone) .at span {
		font-size: 15px;
	}
	:global(.track.phone) .at small {
		font-size: 13px;
	}
</style>
