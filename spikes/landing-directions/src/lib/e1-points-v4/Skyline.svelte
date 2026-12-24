<script lang="ts">
	// What is written into the second place (engine/skyline.ts): what the blue towers are, where the storeys of the evening
	// went, what hour the day has come to and what is drawn in it, and how much lower the evening is. The day can be moved,
	// by hand or with the keyboard: the sun, the sky and the city answer at once.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import type { Points } from './engine/engine.js';
	import type { Rect } from './engine/gl.js';
	import { clamp, smooth } from './engine/ease.js';
	import type { Kind } from './engine/places.js';
	import { BEAT, cityOf, dayOf, hourFrom, lightAt, STOREY, xAt, type City, type SkylineState } from './engine/skyline.js';
	import type { Hush } from './engine/water.js';
	import { boxOf, fade, onFaces, put, unmarked } from './written.js';

	const site = getSite();
	const words = $derived(say.skyline[site.lang]);
	/** the day moves in steps of a quarter of an hour */
	const STEP = 0.25;
	/** how quiet the picture goes behind each piece of writing: on the water it glitters most */
	const QUIET: Record<string, number> = { fore: 0.8, each: 0.8, night: 0.8, noon: 0.8, peak: 0.82, now: 0.98, from: 0.9, to: 0.9, tell: 0.88 };
	/** the hours written along the water between the two ends of the day */
	const HOURLY = [6, 12, 18];
	const day = dayOf(24), lower = Math.round((1 - day.cap / day.peak) * 100);
	const clock = (hour: number) => {
		const m = Math.round(hour * 4) * 15;
		return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
	};

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), track = $state<HTMLElement>(), first = $state<HTMLElement>(), rest = $state<HTMLElement>(), tight = $state(false);
	let at: Record<'fore' | 'each' | 'night' | 'noon' | 'peak' | 'now' | 'from' | 'to', HTMLElement | undefined> = $state({ fore: undefined, each: undefined, night: undefined, noon: undefined, peak: undefined, now: undefined, from: undefined, to: undefined });
	let hours: HTMLElement[] = $state([]);
	let hour = $state(0), seen = $state(day);
	/** what the city took in over the last hour that has come (kW): the last tower that has its lamps lit */
	const power = $derived(seen.real[Math.min(seen.n, Math.max(1, Math.ceil(hour / seen.hours - 0.01))) - 1] * STOREY);

	let told: SkylineState | undefined, city: City | undefined, key = '', held = false;
	/** where each piece of writing stands */
	const boxes: Record<string, Hush['at']> = {};
	/** (on a short phone the number comes down to where the noon is named) */
	let full = false;
	/** half as wide as the hour is at its longest (px) */
	let reach = 0;
	onFaces(() => (key = ''));

	/** Puts everything where the city is on a view of this size; `a`: how far the place is there at all, `name`: where its name
	 *  stands. Returns the boxes of what is written, for the picture to go quiet behind it. */
	export function show(eng: Points | undefined, a: number, w: number, h: number, kind: Kind, name?: Rect): Hush[] | undefined {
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
			// (what is said of the towers stands under the network they come out of; a phone has its number there)
			if (kind === 'phone') put(at.fore, left, over(7.4));
			else put(at.fore, left, layers[3].y + 26 + (at.fore?.firstElementChild?.getBoundingClientRect().height ?? 0));
			put(at.each, left, layers[3].y + 26);
			HOURLY.forEach((hour, i) => put(hours[i], xAt(city as City, hour), water));
			put(at.night, left, over(8));
			put(at.noon, xAt(city, 13), over(13));
			// (on a window without room for it on the right it stands left of the evening, on a phone over it: in one line)
			const slim = w < 1100, settled = tight === slim;
			if (!settled) tight = slim;
			if (kind === 'phone') put(at.peak, right, water - (city.day.peak + 0.9) * floor - 22);
			else put(at.peak, xAt(city, slim ? 16.3 : 21) + 5, over(20.2));
			put(at.from, left, water);
			put(at.to, right, water);
			box.style.setProperty('--right', `${(w - right).toFixed(1)}px`);
			box.style.setProperty('--under', `${(layers[3].y + 26).toFixed(1)}px`);
			if (track) {
				const from = xAt(city, 0), high = water - over(20.2);
				Object.assign(track.style, { left: `${from.toFixed(1)}px`, width: `${(xAt(city, 24) - from).toFixed(1)}px`, top: `${(water - high).toFixed(1)}px`, height: `${(high + 24).toFixed(1)}px` });
			}
			for (const [id, el] of Object.entries({ ...at, tell })) if (el) boxes[id] = boxOf(el, box);
			hours.forEach((el, i) => el && box && (boxes[`h${i}`] = boxOf(el, box)));
			reach = (at.now?.firstElementChild?.getBoundingClientRect().width ?? 0) / 2;
			full = kind === 'phone' && boxes.tell[1] + boxes.tell[3] > boxes.noon[1] - boxes.noon[3] - 4;
			// (it is written in its one line from the next frame on, and measured then)
			key = settled ? now : '';
		}
		// (the hour stands under the sun's place on the water's edge, and stays on the view at either end of the day)
		const t = s.clock, x = xAt(city, s.now), half = boxes.now?.[2] ?? 56, right = xAt(city, 24), here = Math.min(Math.max(x, city.left + half), right - reach);
		if (Math.abs(hour - s.now) > 0.01) hour = s.now;
		put(at.now, here, city.water);
		if (boxes.now) boxes.now[0] = here;
		track?.style.setProperty('--at', `${(x - xAt(city, 0)).toFixed(1)}px`);
		const come = smooth(BEAT.dawn, BEAT.dawn + 0.3, t), ends = smooth(BEAT.last, BEAT.last + 0.4, t);
		// (what is written over the roofs is for the hours without sun: by day the city stands alone)
		const dark = 1 - smooth(0.12, 0.5, lightAt(s.now)[0]);
		const left = smooth(BEAT.shift + 0.9, BEAT.shift + 1.4, t), counted = smooth(BEAT.told, BEAT.told + 0.45, t);
		/** an hour makes way for the place's name where a low window has them in one place */
		const clear = (id: string) => (name && boxes[id] && boxes[id][1] + boxes[id][3] > name.y + 3 && boxes[id][0] - boxes[id][2] < name.x + name.w + 12 ? 0 : 1);
		fade(rest, left);
		fade(first, tight ? 1 - smooth(0, 0.5, left) : 1);
		fade(track, come);
		const there: Record<string, number> = {
			fore: fade(at.fore, smooth(BEAT.first + 0.1, BEAT.first + 0.6, t) * (1 - (kind === 'phone' ? smooth(BEAT.shift + 0.2, BEAT.shift + 0.6, t) : smooth(BEAT.dawn - 0.3, BEAT.dawn, t)))),
			each: fade(at.each, smooth(BEAT.dawn, BEAT.dawn + 0.4, t) * (kind === 'phone' ? 1 - smooth(BEAT.told - 0.5, BEAT.told - 0.1, t) : 1)),
			peak: fade(at.peak, dark * smooth(BEAT.last - 0.1, BEAT.last + 0.35, t)),
			night: fade(at.night, dark * smooth(BEAT.shift + 1, BEAT.shift + 1.4, t)),
			noon: fade(at.noon, dark * smooth(BEAT.shift + 1.2, BEAT.shift + 1.6, t) * (full ? 1 - counted : 1)),
			now: fade(at.now, come),
			// (the ends of the day make way for the hour it is, and the first of them for the place's name on a low window)
			from: fade(at.from, clear('from') * ends * Math.max(1 - come, clamp((x - half - city.left - 42) / 20))),
			to: fade(at.to, ends * clamp((right - x - half - 50) / 20)),
			tell: fade(tell, counted)
		};
		HOURLY.forEach((hour, i) => (there[`h${i}`] = fade(hours[i], kind === 'phone' || !city ? 0 : 0.78 * clear(`h${i}`) * ends * Math.max(1 - come, clamp((Math.abs(xAt(city, hour) - here) - half - (boxes[`h${i}`]?.[2] ?? 20) - 34) / 14)))));
		return Object.entries(there).filter(([id, there]) => there > 0.02 && boxes[id]).map(([id, there]) => ({ at: boxes[id], a: (kind === 'phone' && id === 'peak' ? 0.97 : (QUIET[id] ?? 0.9)) * there * a * (kind === 'phone' && id === 'tell' ? 0.7 : 1), soft: kind === 'phone' ? 22 : id === 'tell' ? 90 : id === 'each' || id === 'fore' ? 72 : id === 'now' ? 48 : 34 }));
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

<div class="written" bind:this={box}>
	<p class="at fore" bind:this={at.fore}><span>{words.fore[0]}<br />{words.fore[1]}</span></p>
	<p class="at each" bind:this={at.each}><span>{words.each[0]}<br /><em class="ahead">{words.each[1]}</em>{words.each[2]}<em class="come">{words.each[3]}</em></span></p>
	<p class="at night" bind:this={at.night}><small>{words.night}</small></p>
	<p class="at noon" bind:this={at.noon}><small>{words.noon}</small></p>
	<p class="at peak" class:tight bind:this={at.peak}><small><em bind:this={first}>{words.peak}</em><em bind:this={rest}>{words.else(day.peak * STOREY)}</em></small></p>
	<p class="at from" bind:this={at.from}><small>0:00</small></p>
	{#each HOURLY as hour, i (hour)}
		<p class="at hour" aria-hidden="true" bind:this={hours[i]}><small>{hour}:00</small></p>
	{/each}
	<p class="at to" bind:this={at.to}><small>24:00</small></p>
	<p class="at now" bind:this={at.now}><span>{words.now} {clock(hour)} <small>{words.power(power)}</small></span></p>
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
		onselectstart={unmarked}
		onkeydown={onKey}
	>
		<i></i>
	</div>
	<p class="tell" style:--tint="#ffcf92" bind:this={tell}>
		<strong><b>{words.share(lower)}</b></strong>
		<span>{words.mean}</span>
		<small>{words.how}</small>
	</p>
</div>

<style>
	/* what stands over the roofs grows upward from them */
	.fore > *,
	.night > *,
	.noon > * {
		transform: translateY(-100%);
	}
	.noon > * {
		transform: translate(-50%, -100%);
	}
	.peak em {
		display: block;
		font-style: normal;
	}
	.each em {
		font-style: normal;
	}
	.ahead {
		color: #9fc6ff;
	}
	.come {
		color: #ffcf92;
	}
	.tight > * {
		display: grid;
		justify-items: end;
		transform: translateX(-100%);
	}
	.tight em {
		grid-area: 1 / 1;
	}
	.from,
	.hour,
	.to,
	.now {
		margin-top: 9px;
	}
	.hour > * {
		transform: translateX(-50%);
	}
	.to > * {
		transform: translateX(-100%);
	}
	.now > * {
		transform: translateX(-50%);
		text-align: center;
	}
	/* (as wide at any hour) */
	.now span {
		min-width: 9.6em;
		color: #ffcf92;
	}
	.now small {
		margin-left: 0.25em;
	}
	/* the whole city is the handle: the day goes where it is taken */
	.track i {
		bottom: 24px;
	}
	/* on a phone it stands over the low towers of the night */
	:global(.track.phone) .tell {
		top: var(--under);
	}
	:global(.track.phone) .tell small {
		display: none;
	}
</style>
