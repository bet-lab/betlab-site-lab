<script lang="ts">
	// What is written into the fourth place (engine/earth.ts): whose sun it is, how warm the ground under the lawn has become,
	// and in winter how many months later that sun warms the rooms. The year can be moved along the line of the ground, by
	// hand or with the keyboard: the sun, the rain and the snow, the ground and the windows answer at once.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import { clamp, smooth } from './engine/ease.js';
	import { BEAT, coreAt, JULY, layOf, yOf, type EarthState, type Lay } from './engine/earth.js';
	import type { Points } from './engine/engine.js';
	import type { Kind } from './engine/places.js';
	import { DEPTH, GAP, RINGS } from './engine/store.js';
	import type { Hush } from './engine/water.js';
	import { boxOf, fade, onFaces, put } from './written.js';

	const site = getSite();
	const words = $derived(say.ground[site.lang]);
	/** the year moves in steps of a quarter of a month; it runs from the first of April to the end of March */
	const STEP = 0.25, YEAR = 12;
	/** how quiet the picture goes behind each piece of writing */
	const QUIET: Record<string, number> = { sun: 0.75, core: 0.6, up: 0.6, now: 0.42, from: 0.7, to: 0.7, tell: 0.9 };
	type Name = 'sun' | 'core' | 'up' | 'now' | 'from' | 'to';

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), track = $state<HTMLElement>();
	const at: Partial<Record<Name, HTMLElement>> = $state({});
	let month = $state(0), core = $state(0), later = $state(6);
	const name = $derived(words.months[Math.min(YEAR - 1, Math.floor(month))]);

	let told: EarthState | undefined, lay: Lay | undefined, ends = [0, 0], key = '', held = false;
	const boxes: Record<string, Hush['at']> = {};
	onFaces(() => (key = ''));

	/** Puts everything where the store is on a view of this size; `a`: how far the place is there at all. Returns the boxes
	 *  of what is written, for the picture to go quiet behind it. */
	export function show(eng: Points | undefined, a: number, w: number, h: number, kind: Kind): Hush[] | undefined {
		const s = (told = eng?.told.year);
		if (!box) return;
		if (!s || a <= 0.02) {
			fade(box, 0);
			return;
		}
		fade(box, a);
		const phone = kind === 'phone', warm = Math.round(coreAt(s.now)), n = Math.min(8, Math.max(4, Math.round(s.now - JULY)));
		if (core !== warm) core = warm;
		if (later !== n) later = n;
		if (Math.abs(month - s.now) > 0.02) month = s.now;
		const now = `${w} ${h} ${kind} ${site.lang} ${later}`;
		if (!lay || now !== key) {
			const l = (lay = layOf(w, h, kind)), rim = GAP * (RINGS + 0.5), half = Math.min(phone ? w / 2 - 34 : 0.36 * w, 30 * l.px);
			ends = [l.x - half, l.x + half];
			// (on either side of the store, over the name and the number; on a phone in the corner under its round)
			put(at.core, phone ? w - 20 : l.x - (rim + 2) * l.px, yOf(l, phone ? DEPTH - 1.5 : 6.2));
			put(at.up, l.x + (rim + 2) * l.px, yOf(l, 6.2));
			put(at.now, l.x, l.y);
			put(at.from, ends[0], l.y);
			put(at.to, ends[1], l.y);
			if (track) Object.assign(track.style, { left: `${(ends[0] - 22).toFixed(1)}px`, width: `${(2 * half + 44).toFixed(1)}px`, top: `${(l.y - 34).toFixed(1)}px` });
			for (const [id, el] of Object.entries({ ...at, tell })) if (el) boxes[id] = boxOf(el, box);
			// (wide enough for the longest of the months)
			if (boxes.now) boxes.now[2] = phone ? 34 : 40;
			key = now;
		}
		// the sun carries its name along, the hand of the year the month
		const l = lay, t = s.clock, x = ends[0] + ((ends[1] - ends[0]) * s.now) / YEAR, y = l.sun[1] + (l.sun[0] - l.sun[1]) * s.sun[0], half = boxes.now?.[2] ?? 30;
		put(at.sun, l.x + l.sun[2] * 1.75, y);
		put(at.now, x, l.y);
		if (boxes.sun) [boxes.sun[0], boxes.sun[1]] = [l.x + l.sun[2] * 1.75 + boxes.sun[2], y];
		if (boxes.now) boxes.now[0] = x;
		track?.style.setProperty('--at', `${(x - ends[0]).toFixed(1)}px`);
		const come = smooth(BEAT.spring + 0.3, BEAT.spring + 0.9, t), side = smooth(BEAT.turn, BEAT.turn + 0.5, t);
		fade(track, come);
		const there: Record<string, number> = {
			sun: fade(at.sun, come * smooth(2.4, 3, s.now) * (1 - smooth(4.5, 5.1, s.now))),
			core: fade(at.core, come),
			up: fade(at.up, phone ? 0 : smooth(7.3, 7.9, s.now) * (1 - smooth(10.6, 11.2, s.now))),
			now: fade(at.now, come),
			from: fade(at.from, side * clamp((x - half - ends[0] - 44) / 20)),
			to: fade(at.to, side * clamp((ends[1] - x - half - 44) / 20)),
			tell: fade(tell, smooth(7.1, 7.6, s.now))
		};
		return Object.entries(there).filter(([id, k]) => k > 0.02 && boxes[id]?.[2]).map(([id, k]) => ({ at: boxes[id], a: QUIET[id] * k * a, soft: id === 'now' ? 40 : phone ? 22 : id === 'tell' ? 64 : 30 }));
	}

	const ask = (m: number) => {
		if (told) told.asked = clamp(Math.round(m / STEP) * STEP / YEAR) * YEAR;
	};
	const from = (e: PointerEvent) => {
		if (box) ask(((e.clientX - box.getBoundingClientRect().left - ends[0]) / (ends[1] - ends[0])) * YEAR);
	};
	const onDown = (e: PointerEvent) => {
		if (e.button) return;
		held = true;
		track?.setPointerCapture(e.pointerId);
		from(e);
	};
	const onKey = (e: KeyboardEvent) => {
		const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -3, PageUp: 3 }[e.key];
		if (by === undefined && e.key !== 'Home' && e.key !== 'End') return;
		e.preventDefault();
		ask(by === undefined ? (e.key === 'Home' ? 0 : YEAR) : (told?.asked ?? month) + by);
	};
</script>

<div class="written" bind:this={box}>
	<p class="at sun" bind:this={at.sun}><span>{words.sun}</span></p>
	<p class="at core" bind:this={at.core}><span>{words.core} <b>{core} °C</b> <small>{words.deep(DEPTH)}</small></span></p>
	<p class="at up" bind:this={at.up}><span>{words.up}</span></p>
	<p class="at end" bind:this={at.from}><small>{words.months[0]}</small></p>
	<p class="at end" bind:this={at.to}><small>{words.months[YEAR - 1]}</small></p>
	<p class="at now" bind:this={at.now}><span>{name}</span></p>
	<div
		class="track"
		role="slider"
		tabindex="0"
		aria-label={words.slider}
		aria-valuemin={0}
		aria-valuemax={YEAR}
		aria-valuenow={Math.round(month * 4) / 4}
		aria-valuetext="{name}, {words.core} {core} °C"
		bind:this={track}
		onpointerdown={onDown}
		onpointermove={(e) => held && from(e)}
		onpointerup={() => (held = false)}
		onpointercancel={() => (held = false)}
		onkeydown={onKey}
	>
		<i></i>
	</div>
	<p class="tell" style:--tint="#ffcf92" bind:this={tell}>
		<strong><b>{words.count(later)}</b></strong>
		<span>{words.later[0]} <br />{words.later[1]}</span>
		<small>{words.shared[0]}<br />{words.shared[1]}</small>
	</p>
</div>

<style>
	.at {
		font-size: 16px;
		line-height: 24px;
		font-weight: 450;
		font-variant-numeric: tabular-nums;
	}
	.at > * {
		display: block;
		width: max-content;
	}
	.at small {
		font-size: 15px;
		color: rgb(235 230 220 / 0.88);
	}
	.sun span,
	.up span {
		transform: translateY(-50%);
	}
	/* to the left of the store */
	.core span {
		text-align: right;
		transform: translate(-100%, -50%);
	}
	.core b {
		display: block;
		font-size: 26px;
		line-height: 32px;
		font-weight: 400;
		letter-spacing: -0.01em;
		color: #ffcf92;
	}
	/* the months stand under the line of the ground and its pipes */
	.now span {
		margin-top: 28px;
		font-weight: 500;
		transform: translateX(-50%);
	}
	.end small {
		margin-top: 28px;
		transform: translateX(-50%);
	}
	.track {
		position: absolute;
		height: 68px;
		pointer-events: auto;
		cursor: ew-resize;
		touch-action: pan-y;
		outline: none;
		-webkit-tap-highlight-color: transparent;
	}
	.track i {
		position: absolute;
		left: 22px;
		top: 34px;
		width: 15px;
		height: 15px;
		margin: -7.5px;
		border-radius: 50%;
		background: #ffe3b8;
		box-shadow:
			0 0 0 4px rgb(var(--bg-rgb)),
			0 0 0 5.5px rgb(224 176 116 / 0.75);
		transform: translate3d(var(--at, 0), 0, 0);
	}
	.track:focus-visible i {
		box-shadow:
			0 0 0 4px rgb(var(--bg-rgb)),
			0 0 0 7px var(--on-pic);
	}
	:global(.track.phone) .tell strong:lang(en) {
		font-size: min(42px, 11vw);
	}
	/* (in one line there, clear of the roofs) */
	:global(.track.phone) .tell br,
	:global(.track.phone) .tell small,
	:global(.track.phone) .core small,
	:global(.track.phone) .up {
		display: none;
	}
	:global(.track.phone) .at {
		font-size: 14px;
	}
	:global(.track.phone) .now span,
	:global(.track.phone) .end small {
		margin-top: 18px;
	}
	:global(.track.phone) .at small {
		font-size: 13px;
	}
	:global(.track.phone) .core span {
		line-height: 18px;
	}
	:global(.track.phone) .core b {
		font-size: 20px;
		line-height: 24px;
	}
</style>
