<script lang="ts">
	// What is written into the second place (engine/skyline.ts): what the blue towers are, where the storeys of the evening
	// went, what hour the day has come to and what is drawn in it, and how much lower the evening is. The day can be moved,
	// by hand or with the keyboard: the sun, the sky and the city answer at once.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import type { Points } from './engine/engine.js';
	import { clamp, smooth } from './engine/ease.js';
	import type { Kind } from './engine/places.js';
	import { BEAT, cityOf, dayOf, hourFrom, lightAt, STOREY, xAt, type City, type SkylineState } from './engine/skyline.js';
	import type { Hush } from './engine/water.js';

	const site = getSite();
	const words = $derived(say.skyline[site.lang]);
	/** the day moves in steps of a quarter of an hour */
	const STEP = 0.25;
	/** how quiet the picture goes behind each piece of writing: on the water it glitters most */
	const QUIET: Record<string, number> = { fore: 0.7, night: 0.7, noon: 0.7, peak: 0.72, now: 0.98, from: 0.9, to: 0.9, tell: 0.88 };
	const day = dayOf(24), lower = Math.round((1 - day.cap / day.peak) * 100);
	const clock = (hour: number) => {
		const m = Math.round(hour * 4) * 15;
		return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
	};

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), track = $state<HTMLElement>(), rest = $state<HTMLElement>();
	let at: Record<'fore' | 'night' | 'noon' | 'peak' | 'now' | 'from' | 'to', HTMLElement | undefined> = $state({ fore: undefined, night: undefined, noon: undefined, peak: undefined, now: undefined, from: undefined, to: undefined });
	let hour = $state(0), seen = $state(day);
	/** what the city took in over the last hour that has come (kW): the last tower that has its lamps lit */
	const power = $derived(seen.real[Math.min(seen.n, Math.max(1, Math.ceil(hour / seen.hours - 0.01))) - 1] * STOREY);

	let told: SkylineState | undefined, city: City | undefined, key = '', held = false;
	/** where each piece of writing stands: centre and half size of its box, about the point it is put at */
	const boxes: Record<string, [number, number, number, number]> = {};
	const fade = (el: HTMLElement | undefined, a: number) => {
		if (!el) return a;
		el.style.opacity = a.toFixed(3);
		// (what is in a hidden layer stays hidden with it: a handle nobody sees must not catch the pointer of the next place)
		el.style.visibility = a > 0.02 ? 'inherit' : 'hidden';
		return a;
	};
	const put = (el: HTMLElement | undefined, x: number, y: number) => {
		if (el) el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
	};

	/** Puts everything where the city is on a view of this size; `a`: how far the place is there at all. Returns the boxes
	 *  of what is written, for the picture to go quiet behind it. */
	export function show(eng: Points | undefined, a: number, w: number, h: number, kind: Kind): Hush[] | undefined {
		const s = (told = eng?.told.day);
		if (!box) return;
		if (!s || a <= 0.02) {
			fade(box, 0);
			return;
		}
		fade(box, a);
		const now = `${w} ${h} ${kind} ${site.lang}`;
		if (!city || now !== key) {
			city = cityOf(w, h, kind);
			seen = city.day;
			const { left, pitch, wide, water, floor, layers } = city, right = left + (city.day.n - 1) * pitch + wide;
			/** y over the roofs of a tower so many storeys high */
			const over = (storeys: number) => water - (storeys + 1.7) * floor;
			put(at.fore, left, over(7.4));
			put(at.night, left, over(8));
			put(at.noon, xAt(city, 13), over(13));
			// (on a phone there is no room beside the tower: it stands over it, in one line to the edge)
			put(at.peak, kind === 'phone' ? w - city.left : xAt(city, 21) + 5, kind === 'phone' ? water - (city.day.peak + 0.9) * floor - 22 : over(20.2));
			put(at.from, left, water);
			put(at.to, right, water);
			box.style.setProperty('--right', `${(w - right).toFixed(1)}px`);
			box.style.setProperty('--under', `${(layers[3].y + 26).toFixed(1)}px`);
			if (track) {
				const from = xAt(city, 0), high = water - over(20.2);
				Object.assign(track.style, { left: `${from.toFixed(1)}px`, width: `${(xAt(city, 24) - from).toFixed(1)}px`, top: `${(water - high).toFixed(1)}px`, height: `${(high + 24).toFixed(1)}px` });
			}
			const o = box.getBoundingClientRect();
			for (const [id, el] of Object.entries({ ...at, tell })) {
				if (!el) continue;
				const all = [...el.children].map((x) => x.getBoundingClientRect()), l = Math.min(...all.map((r) => r.left)), r = Math.max(...all.map((r) => r.right)), t = Math.min(...all.map((r) => r.top)), b = Math.max(...all.map((r) => r.bottom));
				boxes[id] = [(l + r) / 2 - o.left, (t + b) / 2 - o.top, (r - l) / 2, (b - t) / 2];
			}
			key = now;
		}
		// (the hour stands under the sun's place on the water's edge, and stays on the view at either end of the day)
		const t = s.clock, x = xAt(city, s.now), half = boxes.now?.[2] ?? 56, right = xAt(city, 24), here = Math.min(Math.max(x, city.left + half), right - half);
		if (Math.abs(hour - s.now) > 0.01) hour = s.now;
		put(at.now, here, city.water);
		if (boxes.now) boxes.now[0] = here;
		track?.style.setProperty('--at', `${(x - xAt(city, 0)).toFixed(1)}px`);
		const come = smooth(BEAT.dawn, BEAT.dawn + 0.3, t), ends = smooth(BEAT.last, BEAT.last + 0.4, t);
		// (what is written over the roofs is for the hours without sun: by day the city stands alone)
		const dark = 1 - smooth(0.12, 0.5, lightAt(s.now)[0]);
		fade(rest, smooth(BEAT.shift + 0.9, BEAT.shift + 1.4, t));
		fade(track, come);
		const there: Record<string, number> = {
			fore: fade(at.fore, smooth(BEAT.first + 0.35, BEAT.first + 0.9, t) * (1 - smooth(BEAT.shift + 0.2, BEAT.shift + 0.6, t))),
			peak: fade(at.peak, dark * smooth(BEAT.last - 0.1, BEAT.last + 0.35, t)),
			night: fade(at.night, dark * smooth(BEAT.shift + 1, BEAT.shift + 1.4, t)),
			noon: fade(at.noon, dark * smooth(BEAT.shift + 1.2, BEAT.shift + 1.6, t)),
			now: fade(at.now, come),
			// (the ends of the day make way for the hour it is)
			from: fade(at.from, ends * Math.max(1 - come, clamp((x - half - city.left - 42) / 20))),
			to: fade(at.to, ends * clamp((right - x - half - 50) / 20)),
			tell: fade(tell, smooth(BEAT.told, BEAT.told + 0.45, t))
		};
		return Object.entries(there).filter(([id, there]) => there > 0.02 && boxes[id]).map(([id, there]) => ({ at: boxes[id], a: QUIET[id] * there * a * (kind === 'phone' && id === 'tell' ? 0.7 : 1), soft: kind === 'phone' ? 22 : id === 'tell' ? 90 : id === 'now' ? 48 : 34 }));
	}

	const ask = (hour: number) => {
		if (told) told.asked = clamp(Math.round(hour / STEP) * STEP / 24) * 24;
	};
	const from = (e: PointerEvent) => {
		if (box && city) ask(hourFrom(city, e.clientX - box.getBoundingClientRect().left));
	};
	const onDown = (e: PointerEvent) => {
		if (e.button) return;
		held = true;
		track?.setPointerCapture(e.pointerId);
		from(e);
	};
	const onKey = (e: KeyboardEvent) => {
		const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -12, PageUp: 12 }[e.key];
		if (by === undefined && e.key !== 'Home' && e.key !== 'End') return;
		e.preventDefault();
		ask(by === undefined ? (e.key === 'Home' ? 0 : 24) : (told?.asked ?? hour) + by * STEP);
	};
</script>

<div class="told" bind:this={box}>
	<p class="at fore" bind:this={at.fore}><span>{words.fore[0]}<br />{words.fore[1]}</span></p>
	<p class="at night" bind:this={at.night}><small>{words.night}</small></p>
	<p class="at noon" bind:this={at.noon}><small>{words.noon}</small></p>
	<p class="at peak" bind:this={at.peak}><small>{words.peak[0]} <i bind:this={rest}>{words.peak[1]}</i></small></p>
	<p class="at from" bind:this={at.from}><small>0:00</small></p>
	<p class="at to" bind:this={at.to}><small>24:00</small></p>
	<p class="at now" bind:this={at.now}><span>{clock(hour)} <small>{words.power(power)}</small></span></p>
	<div
		class="track"
		role="slider"
		tabindex="0"
		aria-label={words.slider}
		aria-valuemin={0}
		aria-valuemax={24}
		aria-valuenow={Math.round(hour * 4) / 4}
		aria-valuetext="{clock(hour)}, {words.power(power)}"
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
		<strong>{words.share(lower)}</strong>
		<span>{words.mean}</span>
		<small>{words.how}</small>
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
		width: 0;
		margin: 0;
		white-space: nowrap;
	}
	.at > * {
		display: block;
		width: max-content;
	}
	.at span {
		font-size: 17px;
		line-height: 1.35;
		font-weight: 500;
	}
	.at small {
		font-size: 15px;
		line-height: 1.4;
		font-weight: 450;
		color: rgb(235 230 220 / 0.88);
	}
	/* what stands over the roofs grows upward from them */
	.fore > *,
	.night > *,
	.noon > * {
		transform: translateY(-100%);
	}
	.noon > * {
		transform: translate(-50%, -100%);
	}
	.peak i {
		display: block;
		font-style: normal;
	}
	.from,
	.to,
	.now {
		margin-top: 9px;
	}
	.to > * {
		transform: translateX(-100%);
	}
	.now > * {
		transform: translateX(-50%);
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	/* (as wide at any hour) */
	.now span {
		min-width: 7.1em;
		color: #ffcf92;
	}
	.now small {
		margin-left: 0.25em;
	}
	/* the whole city is the handle: the day goes where it is taken */
	.track {
		position: absolute;
		pointer-events: auto;
		cursor: ew-resize;
		touch-action: pan-y;
		outline: none;
		-webkit-tap-highlight-color: transparent;
	}
	.track i {
		position: absolute;
		left: 0;
		bottom: 24px;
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
		font-weight: 400;
		letter-spacing: -0.03em;
		white-space: nowrap;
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
	/* on a phone it stands over the low towers of the night */
	:global(.track.phone) .tell {
		right: auto;
		left: var(--pad);
		top: var(--under);
		bottom: auto;
		text-align: left;
	}
	:global(.track.phone) .tell strong {
		font-size: 42px;
	}
	:global(.track.phone) .tell span {
		margin-top: 2px;
		font-size: 15px;
		line-height: 1.38;
	}
	:global(.track.phone) .tell small {
		display: none;
	}
	:global(.track.phone) .peak > * {
		transform: translateX(-100%);
	}
	:global(.track.phone) .peak i {
		display: inline;
	}
	:global(.track.phone) .at span {
		font-size: 15px;
	}
	:global(.track.phone) .at small {
		font-size: 13px;
	}
</style>
