<script lang="ts">
	// What is written into the fourth place (engine/earth.ts): whose sun it is, how warm the ground under the lawn has become,
	// and in winter how cold it is outside, how far a heat pump lifts that warmth, how warm it is in the rooms, and how many
	// months later that is. Each stands by the thing it speaks of. The year can be moved along the line
	// of the ground, by hand or with the keyboard: the sun, the rain and the snow, the ground and the houses answer at once.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import { clamp } from './engine/ease.js';
	import { BEAT, coreAt, JULY, layOf, yOf, type EarthState, type Lay } from './engine/earth.js';
	import type { Points } from './engine/engine.js';
	import type { Kind } from './engine/places.js';
	import { DEPTH, GAP, LIFTED, RINGS, SHARE } from './engine/store.js';
	import type { Hush } from './engine/water.js';
	import { boxOf, cues, fade, onFaces, put, unmarked } from './written.js';

	const site = getSite();
	const words = $derived(say.ground[site.lang]);
	/** the year moves in steps of a quarter of a month; it runs from the first of April to the end of March */
	const STEP = 0.25, YEAR = 12, JUNE = 2, SEPTEMBER = 5;
	/** how quiet the picture goes behind each piece of writing */
	const QUIET: Record<string, number> = { sun: 0.75, core: 0.5, up: 0.6, rooms: 0.6, out: 0.6, now: 0.3, from: 0.4, to: 0.4, tell: 0.8 };
	type Name = 'sun' | 'core' | 'up' | 'rooms' | 'out' | 'now' | 'from' | 'to';

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), track = $state<HTMLElement>();
	const at: Partial<Record<Name, HTMLElement>> = $state({});
	let month = $state(0), core = $state(0), later = $state(6), outside = $state(0), inside = $state(21);
	const monthOf = (m: number) => Math.min(YEAR - 1, Math.floor(m + 0.02));
	const name = $derived(words.months[monthOf(month)]);
	const degrees = (n: number) => `${n < 0 ? '\u2212' : ''}${Math.abs(n)}\u00a0°C`;

	let told: EarthState | undefined, lay: Lay | undefined, ends = [0, 0], key = '', held = false, beside = false;
	const cue = cues();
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
		const phone = kind === 'phone', warm = Math.round(coreAt(s.now)), n = Math.max(5, monthOf(s.now) - monthOf(JULY));
		if (core !== warm) core = warm;
		if (outside !== Math.round(s.air[0])) outside = Math.round(s.air[0]);
		if (inside !== Math.round(s.air[3])) inside = Math.round(s.air[3]);
		if (later !== n) later = n;
		if (Math.abs(month - s.now) > 0.02) month = s.now;
		const now = `${w} ${h} ${kind} ${site.lang} ${later}`;
		if (!lay || now !== key) {
			const l = (lay = layOf(w, h, kind)), rim = GAP * (RINGS + 0.5), half = Math.min(phone ? w / 2 - 34 : 0.36 * w, 30 * l.px);
			ends = [l.x - half, l.x + half];
			// (on either side of the store, over the name and the number, and in a narrow window as far off as that allows; on a
			// phone in the corner under its round)
			const wide = (el?: HTMLElement) => el?.firstElementChild?.getBoundingClientRect().width ?? 0;
			put(at.core, phone ? w - 20 : Math.max(l.x - (rim + 0.9) * l.px, 40 + wide(at.core)), yOf(l, phone ? DEPTH - 1.5 : 6.2));
			// (by the foot of the last column of the house to the right: over the snow, where there is air enough before the next
			// house, or under the lawn, clear of the months)
			const foot = l.x + (GAP * RINGS + 0.4) * l.px + 24, air = Math.min(l.x + 0.34 * l.f, w - 20) - foot > wide(at.up) + 24;
			put(at.up, air ? foot : Math.min(l.x + (rim - 0.6) * l.px, w - 64 - wide(at.up)), air ? l.y - 44 : l.y + 92);
			// (over it the rooms, by the middle one of the storeys; and between the two houses the air they stand in)
			beside = w - 16 - foot > wide(at.rooms);
			put(at.rooms, foot, l.y - 0.083 * l.f);
			put(at.out, l.x, l.y - 0.083 * l.f);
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
		const l = lay, t = s.clock, x = ends[0] + ((ends[1] - ends[0]) * s.now) / YEAR, y = s.sun[0], half = boxes.now?.[2] ?? 30;
		// (under it and its light, in the dark between the two houses)
		const under = Math.min(y + l.sun[2] * 3.3, l.y - 26);
		put(at.sun, l.x, under);
		put(at.now, x, l.y);
		if (boxes.sun) [boxes.sun[0], boxes.sun[1]] = [l.x, under];
		if (boxes.now) boxes.now[0] = x;
		track?.style.setProperty('--at', `${(x - ends[0]).toFixed(1)}px`);
		cue.tick(s.run);
		// (in the reader's hand the houses are as warm as the month has them)
		const set = t >= BEAT.spring + 0.3, hand = s.hand > 0.5, winter = s.now >= 7.7 && s.now < 11.4, come = cue.of('come', set);
		fade(track, come);
		const there: Record<string, number> = {
			sun: fade(at.sun, cue.of('sun', set && s.now >= JUNE && s.now < SEPTEMBER - 0.1)),
			core: fade(at.core, come),
			out: fade(at.out, cue.of('out', winter)),
			up: fade(at.up, phone ? 0 : cue.of('up', winter && (hand || t >= BEAT.foot))),
			rooms: fade(at.rooms, beside && !phone ? cue.of('rooms', winter && (hand || t >= BEAT.rooms - 0.9)) : 0),
			now: fade(at.now, come),
			from: fade(at.from, cue.of('from', set && x - half - ends[0] > 54)),
			to: fade(at.to, cue.of('to', set && ends[1] - x - half > 54)),
			// (once the floors it speaks of are warm)
			tell: fade(tell, cue.of('tell', winter && (hand || t >= BEAT.winter)))
		};
		return Object.entries(there).filter(([id, k]) => k > 0.02 && boxes[id]?.[2]).map(([id, k]) => ({ at: boxes[id], a: QUIET[id] * k * a, soft: id === 'now' ? 64 : phone ? 26 : id === 'tell' ? 110 : id === 'core' ? 76 : id === 'from' || id === 'to' ? 56 : 30 }));
	}

	const ask = (m: number) => {
		if (!told) return;
		told.asked = clamp(Math.round(m / STEP) * STEP / YEAR) * YEAR;
		told.askedAt = told.clock;
	};
	const from = (e: PointerEvent) => {
		if (box) ask(((e.clientX - box.getBoundingClientRect().left - ends[0]) / (ends[1] - ends[0])) * YEAR);
	};
	const onDown = (e: PointerEvent) => {
		if (e.button) return;
		held = true;
		track?.setPointerCapture(e.pointerId);
		track?.focus({ preventScroll: true, focusVisible: false });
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
	<p class="at core" bind:this={at.core}><span>{words.core} <b class:cold={core < 14}>{core} °C</b></span></p>
	<p class="at out" bind:this={at.out}><span>{words.out} <b>{degrees(outside)}</b></span></p>
	<p class="at up" bind:this={at.up}><span>{words.up[0]} <b>{words.up[1](degrees(LIFTED))}</b></span></p>
	<p class="at rooms" bind:this={at.rooms}><span>{words.rooms} <b>{degrees(inside)}</b></span></p>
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
		<strong><b>{words.count(later)}</b></strong>
		<span>{words.later[0]} <br />{words.later[1]}</span>
		<small>{words.shared[0](Math.round(SHARE * 100))}<br />{words.shared[1](100 - Math.round(SHARE * 100))}</small>
	</p>
</div>

<style>
	.sun span {
		transform: translate(-50%, -50%);
	}
	.up span,
	.rooms span {
		transform: translateY(-50%);
	}
	.out span {
		text-align: center;
		transform: translate(-50%, -50%);
	}
	.up b,
	.rooms b,
	.out b {
		display: block;
		font-weight: 600;
		color: #ffcf92;
	}
	.out b,
	.core .cold {
		color: #a9d4ff;
	}
	/* to the left of the store */
	.core span {
		text-align: right;
		transform: translate(-100%, -50%);
	}
	.core b {
		display: block;
		font-size: 1.62em;
		line-height: 1.24;
		font-weight: 400;
		letter-spacing: -0.01em;
		color: #ffcf92;
		transition: color 0.5s;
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
	/* (its frame, when it has the focus, ends above the months) */
	.track {
		height: 58px;
	}
	/* (white, or it would be another sun) */
	.track i {
		left: 22px;
		top: 34px;
		width: 11px;
		height: 11px;
		margin: -5.5px;
		background: var(--on-pic);
		box-shadow:
			0 0 0 4px rgb(var(--bg-rgb)),
			0 0 0 5.5px rgb(235 230 220 / 0.8);
	}
	/* a stroke for the first of every month */
	.track::before {
		content: '';
		position: absolute;
		left: 22px;
		right: 21px;
		top: 44px;
		height: 5px;
		background: repeating-linear-gradient(90deg, rgb(235 230 220 / 0.62) 0 1px, transparent 1px calc(100% / 12));
	}
	.tell small {
		margin-top: 0.4em;
	}
	:global(.track.phone) .tell strong:lang(en) {
		font-size: min(42px, 11vw);
	}
	/* (in one line there, clear of the roofs) */
	:global(.track.phone) .tell br,
	:global(.track.phone) .tell small,
	:global(.track.phone) .up,
	:global(.track.phone) .rooms {
		display: none;
	}
	:global(.track.phone) .now span,
	:global(.track.phone) .end small {
		margin-top: 18px;
	}
	/* (the months are nearer the line there) */
	:global(.track.phone) .track {
		height: 48px;
	}
	:global(.track.phone) .core span {
		line-height: 18px;
	}
	:global(.track.phone) .core b {
		font-size: 20px;
		line-height: 24px;
	}
</style>
