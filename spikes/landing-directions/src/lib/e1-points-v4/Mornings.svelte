<script lang="ts">
	// What is written into the first place (engine/mornings.ts): tonight's hour, how mild or bitter the night may get, the
	// hour the heating comes on with what it means, and in how many of the hundred mornings the room is warm. The hour can
	// be moved, by hand or with the keyboard: the nights and their windows answer at once.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import type { Points } from './engine/engine.js';
	import type { Rect } from './engine/gl.js';
	import { BEAT, hourAt, hourFrom, layOf, rangeOf, SPREAD, xOf, yOf, type Lay, type MorningsState } from './engine/mornings.js';
	import { CHOSEN, endOf, ENOUGH, MANY, REACH, USUAL, warmWith } from './engine/nights.js';
	import type { Kind } from './engine/places.js';
	import type { Hush } from './engine/water.js';
	import { boxOf, cues, fade, onFaces, put, unmarked } from './written.js';

	const site = getSite();
	const words = $derived(say.mornings[site.lang]);
	/** the hour moves in steps of five minutes */
	const STEP = 1 / 12;
	const MILD = 3.6, BITTER = 5.2, mild = endOf(MILD, true), bitter = endOf(BITTER, false), before = warmWith(USUAL);
	/** the hours of the night that are written along the water (h after 22:00) */
	const HOURLY = [2, 4, 6, 8];
	/** (to the minute: while the hour moves, the count beside it is that of this very minute) */
	const clock = (hour: number) => {
		const m = Math.round((22 + hour) * 60) % 1440;
		return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
	};

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), track = $state<HTMLElement>();
	let at: Record<'now' | 'mild' | 'bitter' | 'heat' | 'eight' | 'each', HTMLElement | undefined> = $state({ now: undefined, mild: undefined, bitter: undefined, heat: undefined, eight: undefined, each: undefined });
	let hours: HTMLElement[] = $state([]);
	let count = $state(0), start = $state(0), asked = $state(false), stage = $state<'usual' | 'moves' | 'made'>('usual');
	/** how warm the mildest and the bitterest night have left the room when the heating comes on (°C) */
	let least = $state([19, 13]);
	const note = $derived.by(() => {
		if (asked) return count < ENOUGH ? words.late(MANY - count) : start < CHOSEN - STEP / 2 ? words.early(Math.round((CHOSEN - start) * 12) * 5) : words.chosen(ENOUGH);
		return stage === 'usual' ? words.usual : stage === 'made' ? words.chosen(ENOUGH) : '';
	});

	let told: MorningsState | undefined, lay: Lay | undefined, key = '', seat: Hush['at'] = [0, 0, 0, 0], held = false;
	/** which of the hours have room over the place's name */
	let free: boolean[] = [];
	const cue = cues();
	onFaces(() => (key = ''));

	/** Puts everything where the nights are on a view of this size; `a`: how far the place is there at all, `name`: where its name
	 *  stands. Returns the box of the number under the building, for the picture to go quiet behind it. */
	export function show(eng: Points | undefined, a: number, w: number, h: number, kind: Kind, name?: Rect) {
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
			put(at.now, lay.x0, lay.y0);
			put(at.mild, xOf(lay, MILD), yOf(lay, mild));
			put(at.bitter, xOf(lay, BITTER), yOf(lay, bitter));
			put(at.eight, lay.x1, lay.water);
			// (from the building's left end; where that is narrower than the words, up to its right one)
			put(at.each, Math.min(lay.left, lay.right - (at.each?.firstElementChild?.getBoundingClientRect().width ?? 0)), lay.top - 10);
			box.style.setProperty('--right', `${(w - lay.right).toFixed(1)}px`);
			box.style.setProperty('--left', `${lay.left.toFixed(1)}px`);
			box.style.setProperty('--room', `${(xOf(lay, CHOSEN) - 16).toFixed(1)}px`);
			if (track) {
				const from = xOf(lay, REACH[0]), to = xOf(lay, REACH[1]);
				track.style.left = `${from.toFixed(1)}px`;
				track.style.width = `${(to - from).toFixed(1)}px`;
				track.style.top = `${lay.water}px`;
			}
			if (tell) seat = boxOf(tell, box);
			free = HOURLY.map((hour, i) => {
				put(hours[i], xOf(lay as Lay, hour), (lay as Lay).water);
				const [x, y, across, high] = hours[i] && box ? boxOf(hours[i], box) : [0, 0, 0, 0];
				return !name || y + high < name.y - 2 || x - across > name.x + name.w + 12;
			});
			key = now;
		}
		const t = s.clock, x = xOf(lay, s.start);
		put(at.heat, x, lay.water);
		track?.style.setProperty('--at', `${(x - xOf(lay, REACH[0])).toFixed(1)}px`);
		if (count !== s.count) count = s.count;
		if (Math.abs(start - s.start) > 0.004) {
			start = s.start;
			const now = rangeOf(s, start).map(Math.round);
			if (now[0] !== least[0] || now[1] !== least[1]) least = now;
		}
		if (asked !== (s.asked !== undefined)) asked = s.asked !== undefined;
		const is = t < BEAT.choice + 0.25 ? 'usual' : t < BEAT.made - 0.35 ? 'moves' : 'made';
		if (stage !== is) stage = is;
		cue.tick(s.run);
		fade(at.now, cue.of('now', t >= BEAT.past + 0.4));
		fade(at.mild, cue.of('mild', t >= 3.6));
		fade(at.bitter, cue.of('bitter', t >= 4));
		const heats = cue.of('heat', t >= 4.2);
		fade(at.heat, heats);
		fade(track, heats);
		const come = hourAt(t);
		HOURLY.forEach((hour, i) => fade(hours[i], kind !== 'phone' && free[i] ? 0.72 * cue.of(`h${i}`, come >= hour) : 0));
		fade(at.eight, cue.of('eight', t >= BEAT.eight - 0.5));
		fade(at.each, cue.of('each', t >= BEAT.eight));
		// (the number is there once every night has had its answer: before, it would be half a count)
		const counted = fade(tell, cue.of('tell', t >= BEAT.eight + SPREAD));
		// (on a phone it stands beside the building, over an all but empty sky)
		return [{ at: seat, a: kind === 'phone' ? 0 : 0.88 * counted * a, soft: 72 }];
	}

	const ask = (hour: number) => {
		if (!told) return;
		told.asked = Math.min(REACH[1], Math.max(REACH[0], Math.round(hour / STEP) * STEP));
		told.askedAt = told.clock;
	};
	const from = (e: PointerEvent) => {
		if (box && lay) ask(hourFrom(lay, e.clientX - box.getBoundingClientRect().left));
	};
	const onDown = (e: PointerEvent) => {
		if (e.button) return;
		held = true;
		track?.setPointerCapture(e.pointerId);
		track?.focus({ preventScroll: true, focusVisible: false });
		from(e);
	};
	const onKey = (e: KeyboardEvent) => {
		const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -6, PageUp: 6 }[e.key];
		if (by === undefined && e.key !== 'Home' && e.key !== 'End') return;
		e.preventDefault();
		ask(by === undefined ? REACH[e.key === 'Home' ? 0 : 1] : (told?.asked ?? start) + by * STEP);
	};
</script>

<div class="written" bind:this={box}>
	<p class="at now" bind:this={at.now}><span>{words.now}</span><small>{words.indoors}</small></p>
	<p class="at mild" bind:this={at.mild}><small>{words.mild(least[0])}</small></p>
	<p class="at bitter" bind:this={at.bitter}><small>{words.bitter(least[1])}</small></p>
	{#each HOURLY as hour, i (hour)}
		<p class="at hour" aria-hidden="true" bind:this={hours[i]}><small>{clock(hour)}</small></p>
	{/each}
	<p class="at heat" bind:this={at.heat}><span><em>{words.heat(clock(start))}</em><small>{note}</small></span></p>
	<p class="at eight" bind:this={at.eight}><span>{words.eight}</span></p>
	<p class="at each" bind:this={at.each}><span>{@render coloured(words.each)}</span></p>
	<div
		class="track"
		role="slider"
		tabindex="0"
		aria-label={words.slider}
		aria-valuemin={REACH[0]}
		aria-valuemax={REACH[1]}
		aria-valuenow={start}
		aria-valuetext="{clock(start)}, {words.count[0]}{count}{words.count[1]} {words.mean.replace(/,$/, '')}"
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
		<strong class:all={count === MANY}>{words.count[0]}<b>{count}</b>{words.count[1]}</strong>
		<span>{words.mean}</span>
		<small class="aside" class:cold={count < ENOUGH}>{count < ENOUGH ? words.cold(MANY - count) : words.up(before, clock(USUAL))}</small>
		<small class="brief"><span>{words.one[0]}</span><span>{@render coloured(words.one.slice(1))}</span></small>
	</p>
</div>

{#snippet coloured([a, warm, b, cold, c]: readonly string[])}{a}<em class="warm">{warm}</em>{b}<em class="cold">{cold}</em>{c ?? ''}{/snippet}

<style>
	/* what is written stands off its point: over it, or to its left */
	.now {
		margin: calc(-3em - 26px) 0 0 -4px;
	}
	.mild {
		margin: calc(-1.5em - 24px) 0 0 0;
	}
	.bitter > *,
	.eight > * {
		transform: translateX(-100%);
	}
	/* (what is said of the windows stands in their colours) */
	.warm {
		font-style: normal;
		color: #ffcf92;
	}
	.cold,
	.tell .cold {
		font-style: normal;
		color: #9fc6ff;
	}
	.hour {
		margin-top: 10px;
	}
	.hour > * {
		transform: translateX(-50%);
	}
	.bitter {
		margin: 16px 0 0 -10px;
	}
	/* (it grows upward from the water) */
	.heat span {
		position: absolute;
		right: 16px;
		bottom: 9px;
		text-align: right;
	}
	.heat em {
		display: block;
		font-style: normal;
	}
	.heat small {
		display: block;
		min-height: 1.5em;
	}
	.eight {
		margin: 10px 0 0 -2px;
	}
	/* the hour the heating comes on is a handle on the water's edge */
	.track {
		height: 44px;
		margin-top: -22px;
	}
	.track i {
		top: 50%;
	}
	/* (over the building's roof; on a phone there is no room, and it stands with the number) */
	.each > * {
		transform: translateY(-100%);
	}
	.brief {
		display: none;
	}
	/* (one line: what does not fit beside the building falls to a second one, which is not seen) */
	:global(.track.phone) .brief {
		display: flex;
		flex-wrap: wrap;
		max-width: calc(var(--left) - var(--pad) - 4px);
		height: 1.38em;
		overflow: hidden;
	}
	:global(.track.phone) .brief span {
		flex: none;
		max-width: none;
		white-space: pre;
	}
	/* (no wider than the sky beside the building: --em is how long the number is in its own size) */
	:global(.track.phone) .tell strong {
		--em: 4.65;
		--sky: calc(var(--left) - var(--pad) - 12px);
		font-size: min(42px, calc(var(--sky) / var(--em)));
	}
	:global(.track.phone) .tell strong.all {
		--em: 5.3;
	}
	:global(.track.phone) .tell strong:lang(ko) {
		--em: 5.9;
		font-size: min(34px, calc(var(--sky) / var(--em)));
	}
	:global(.track.phone) .tell strong.all:lang(ko) {
		--em: 6.6;
	}
	:global(.track.phone) .tell span {
		max-width: calc(var(--left) - var(--pad) - 14px);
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
	:global(.track.phone) .each,
	:global(.track.phone) .aside {
		display: none;
	}
	:global(.track.phone) .now {
		margin-top: -44px;
	}
</style>
