<script lang="ts">
	// What is written into the fifth place (engine/air.ts): what an instrument reads in its air as the gusts come and go,
	// over the roof and at either end of the open window; how long that window takes to bring in a roomful of fresh air; and
	// beside the pointer, what is read wherever it is held into the air.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import { BEAT, plateAt, pointOf, readingAt, roomful } from './engine/air.js';
	import { mix } from './engine/ease.js';
	import type { Points } from './engine/engine.js';
	import { placeOf, type Kind } from './engine/places.js';
	import type { Hush } from './engine/water.js';
	import { boxOf, cues, fade, onFaces, put } from './written.js';

	const site = getSite();
	const words = $derived(say.air[site.lang]);
	const { air, plate } = placeOf('environment');
	const minutes = air ? Math.round(roomful(air, plate.aspect) / 60) : 0;
	/** where on the plate each of them is read: in the stream over the taller building, in the upper part of the window and in
	 *  the lower */
	const probes = ['wind', 'leaves', 'comes'] as const;
	type Probe = (typeof probes)[number];
	const PROBES: Record<Probe, [number, number]> = { wind: [0.8, 0.06], leaves: [0.478, 0.545], comes: [0.478, 0.742] };
	type Reading = { warm: boolean; value: number };
	/** how often (a second) those are read, and the one in the hand */
	const OFTEN = 3, HELD = 8;
	/** the one in the hand is written so far from the pointer (px) */
	const ASIDE = [18, 26];

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), hand = $state<HTMLElement>();
	const at: Partial<Record<Probe, HTMLElement>> = $state({});
	const read: Record<Probe, Reading> = $state({ wind: { warm: false, value: 0 }, leaves: { warm: true, value: 0 }, comes: { warm: true, value: 0 } });
	let held = $state<Reading>({ warm: false, value: 0 });
	/** centre and half size of each piece of writing, from the point it is put at */
	const boxes: Partial<Record<Probe | 'tell' | 'hand', Hush['at']>> = {};
	let key = '', tick = -1, beat = -1;
	const cue = cues();
	onFaces(() => (key = ''));

	const written = ({ warm, value }: Reading) => (warm ? words.warmth(value) : words.speed(value));

	/** the pointer over the picture (px of the view), and how far its reading is there */
	let point: [number, number] | undefined, there = 0;
	let last: [number, number] = [0, 0];
	const onMove = (e: PointerEvent) => {
		point = undefined;
		// (a finger scrolls, and what is there to be read or clicked is no place for an instrument)
		if (e.pointerType !== 'mouse' || !box || !(e.target instanceof Element) || e.target.closest('a, button, header, .words')) return;
		const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
		if (x >= 0 && y >= 0 && x <= r.width && y <= r.height) point = [x, y];
	};

	/** Puts each reading where it is taken on a view of this size; `a`: how far the place is there at all. Returns the boxes of
	 *  what is written, for the picture to go quiet behind it. */
	export function show(eng: Points | undefined, a: number, w: number, h: number, kind: Kind): Hush[] | undefined {
		const s = eng?.told.air;
		if (!box) return;
		if (!s || a <= 0.02) {
			fade(box, 0);
			return;
		}
		fade(box, a);
		const t = s.clock, now = Math.floor(s.run * OFTEN);
		cue.tick(s.run);
		if (tick !== now) {
			tick = now;
			for (const id of probes) read[id] = readingAt(s.read, now / OFTEN, ...PROBES[id]) ?? read[id];
		}
		// at the near corner of the roof (at the view's edge, where that is out of the view), beside what leaves the window, and on
		// the paving before it
		const roof = pointOf(s, 0.56, 0.21), edge = w - (kind === 'phone' ? 20 : Math.min(112, Math.max(20, w * 0.044)));
		// (clear of the head line, and on a phone of what stands over the wind)
		const under = kind === 'phone' && boxes.tell ? boxes.tell[1] + boxes.tell[3] + 18 : 94;
		const spots: Record<Probe, [number, number]> = { wind: [Math.min(roof[0], edge), Math.max(roof[1], under)], leaves: pointOf(s, 0.46, 0.452), comes: pointOf(s, 0.495, 0.792) };
		// (it stands to either side of its point, and on a narrow phone comes no nearer to the edge than the others)
		if (boxes.comes) spots.comes[0] = Math.min(spots.comes[0], edge - boxes.comes[2]);
		for (const id of probes) put(at[id], ...spots[id]);
		const size = `${w} ${h} ${kind} ${site.lang}`;
		if (key !== size) {
			key = size;
			for (const id of probes) {
				const el = at[id];
				if (!el) continue;
				const [x, y, half, high] = boxOf(el, box);
				boxes[id] = [x - spots[id][0], y - spots[id][1], half, high];
			}
			if (tell) boxes.tell = boxOf(tell, box);
			if (hand) {
				put(hand, 0, 0);
				boxes.hand = boxOf(hand, box);
			}
		}
		const quiet: Hush[] = [];
		const come = (id: Probe | 'tell') => cue.of(id, t >= BEAT[id]);
		for (const id of probes) {
			const k = fade(at[id], come(id)), b = boxes[id];
			if (b && k > 0.02) quiet.push({ at: [b[0] + spots[id][0], b[1] + spots[id][1], b[2], b[3]], a: 0.82 * k * a, soft: 26 });
		}
		const k = fade(tell, come('tell'));
		if (boxes.tell && k > 0.02) quiet.push({ at: boxes.tell, a: 0.88 * k * a, soft: 64 });

		// the instrument in the hand: nothing in a wall, and it follows a little behind
		const seen = point && t >= BEAT.wind ? readingAt(s.read, s.run, ...plateAt(s, ...point)) : undefined;
		if (seen && beat !== Math.floor(s.run * HELD)) {
			beat = Math.floor(s.run * HELD);
			held = seen;
		}
		there += ((seen ? 1 : 0) - there) * 0.16;
		if (hand && boxes.hand) {
			const [, , half, high] = boxes.hand;
			if (point) last = there < 0.03 ? point : [mix(last[0], point[0], 0.35), mix(last[1], point[1], 0.35)];
			const x = last[0] + (last[0] + ASIDE[0] + 2 * half + 16 > w ? -ASIDE[0] - 2 * half : ASIDE[0]), y = last[1] + (last[1] + ASIDE[1] + 2 * high + 8 > h ? -ASIDE[1] - high : ASIDE[1]);
			put(hand, x, y);
			fade(hand, there);
			if (there > 0.02) quiet.push({ at: [x + half, y, half, high], a: 0.92 * there * a, soft: 24 });
		}
		return quiet;
	}
</script>

<svelte:window onpointermove={onMove} />
<svelte:document onpointerleave={() => (point = undefined)} />

<div class="written" bind:this={box}>
	{#each probes as id (id)}
		<p class="at {id}" bind:this={at[id]}><span>{#if id === 'comes'}<em>{words.comes}</em><em class="brief">{words.brief}</em>{:else}{words[id]}{/if} <b>{written(read[id])}</b></span></p>
	{/each}
	<p class="at hand" class:warm={held.warm && held.value >= 20} class:cool={held.warm && held.value < 20} bind:this={hand} aria-hidden="true"><span><b>{written(held)}</b></span></p>
	<p class="tell" style:--tint="#b4daff" bind:this={tell}>
		<strong><b>{words.count(minutes)}</b></strong>
		<span>{words.brings}</span>
		<small>{words.shut}</small>
	</p>
</div>

<style>
	.at span {
		transform: translate(-100%, -50%);
	}
	.at em {
		font-style: normal;
	}
	.brief,
	:global(.track.phone) .comes em {
		display: none;
	}
	:global(.track.phone) .comes .brief {
		display: inline;
	}
	/* a value has the colour of the air it is read in: how fast it goes, how warm it is */
	.at b {
		font-weight: 600;
		color: #a5efe9;
	}
	.leaves b,
	.warm b {
		color: #ffcf92;
	}
	.comes b,
	.cool b {
		color: #a9d4ff;
	}
	.comes span {
		transform: translate(-50%, 0);
	}
	.hand span {
		transform: translate(0, -50%);
	}
	/* (it does not count: its figures stand as close as letters) */
	.tell strong {
		font-variant-numeric: proportional-nums;
	}
</style>
