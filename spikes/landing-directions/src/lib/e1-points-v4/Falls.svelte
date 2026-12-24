<script lang="ts">
	// What is written into the third place (engine/falls.ts): beside the water, what stands at each height of it, and on
	// the lake how much of what the fuel could do is left where its water has come to. Boiler first, then heat pump.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import { mix, smooth } from './engine/ease.js';
	import type { Points } from './engine/engine.js';
	import { BEAT, landings, layOf, LEFT, LEVEL, yOf } from './engine/falls.js';
	import type { Kind } from './engine/places.js';
	import type { Hush } from './engine/water.js';
	import { boxOf, fade, onFaces, put } from './written.js';

	const site = getSite();
	const words = $derived(say.falls[site.lang]);
	const names = ['head', 'gas', 'flame', 'loss', 'water', 'radiator', 'room', 'outside', 'power', 'lift'] as const;
	type Name = (typeof names)[number];

	/** of a hundred parts of what the fuel could do, how many are there at each height; the room's as the reader comes to it */
	const parts: Partial<Record<Name, number>> = { gas: 100, flame: LEFT.flame, water: LEFT.water, radiator: LEFT.radiator, outside: 0, power: 100 };

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), number = $state<HTMLElement>(), lines = $state<HTMLElement>();
	const at: Partial<Record<Name, HTMLElement>> = $state({});
	let left = $state(100), room = $state(Math.round(LEFT.boiler)), pump = $state(false), step = $state(0), key = '';
	const way = $derived(pump ? words.pump : words.boiler), all = $derived(pump || step === 3);
	type Quiet = 'lift' | 'number' | 'lines' | 'water' | 'radiator' | 'room';
	const boxes: Partial<Record<Quiet, Hush['at']>> = {};
	/** (on a short phone the lines under the number come down to where the flame is named) */
	let under = false;
	onFaces(() => (key = ''));

	/** Puts everything where the water is on a view of this size; `a`: how far the place is there at all. Returns the
	 *  boxes of what is written over the water, for the picture to go quiet there. */
	export function show(eng: Points | undefined, a: number, w: number, h: number, kind: Kind): Hush[] | undefined {
		const s = eng?.told.falls;
		if (!box) return;
		if (!s || a <= 0.02) {
			fade(box, 0);
			return;
		}
		fade(box, a);
		const now = `${w} ${h} ${kind} ${site.lang} ${pump} ${step}`;
		if (now !== key) {
			// (all in one column, for the numbers to stand over one another)
			const l = layOf(w, h, kind), [x, half] = l.body, phone = kind === 'phone', far = x - half * (phone ? 2.3 : 2.8) - (phone ? 8 : 14);
			const front = l.houses[0].at;
			box.style.setProperty('--right', `${Math.max(0, w - front[0] - front[2]).toFixed(1)}px`);
			box.style.setProperty('--sky', `${(pump ? x - 8 : x - half * 1.9).toFixed(1)}px`);
			put(at.head, far, yOf(l, pump ? LEVEL.power : LEVEL.gas));
			put(at.gas, far, yOf(l, LEVEL.gas));
			put(at.flame, far, yOf(l, LEVEL.flame));
			put(at.loss, far, (yOf(l, LEVEL.flame) + l.y[1]) / 2);
			put(at.water, far, l.y[1]);
			put(at.radiator, far, l.y[2]);
			// (clear of the line of the pool's rim)
			put(at.room, far, l.y[3] - 7 * l.k);
			put(at.outside, far, l.water);
			put(at.power, phone ? x + 16 : far, yOf(l, LEVEL.power));
			put(at.lift, phone ? w - 20 : l.lift[0] + 0.35 * l.lift[1], l.lift[2] + 12 * l.k);
			for (const [name, el] of Object.entries({ lift: at.lift, water: at.water, radiator: at.radiator, room: at.room, number, lines })) if (el) boxes[name as Quiet] = boxOf(el, box);
			under = phone && !!boxes.lines && boxes.lines[1] + boxes.lines[3] > yOf(l, LEVEL.flame) - 16;
			key = now;
		}
		const t = s.clock, dry = s.on[1], wire = s.wire;
		const count = Math.round(s.left);
		if (left !== count) left = count;
		// (the room's own turns with its pool, once the electricity has come down to it)
		const held = Math.round(mix(LEFT.boiler, LEFT.pump, smooth(0, 0.8, t - wire - (landings.pump - BEAT.wire))));
		if (room !== held) room = held;
		const second = t > wire;
		if (pump !== second) pump = second;
		const come = t < landings.water ? 0 : t < landings.radiator ? 1 : t < landings.room ? 2 : 3;
		if (step !== come) step = come;
		// (each name as the head of the water passes it; what is not true of the second way goes with the fire)
		const gone = 1 - smooth(dry, dry + 0.7, t), here = (from: number) => smooth(from - 0.1, from + 0.35, t);
		fade(at.head, Math.max(here(BEAT.pour + 0.2) * gone, here(wire + 0.1)));
		fade(at.gas, here(BEAT.pour) * gone);
		fade(at.flame, under ? 0 : here(BEAT.pour + 0.75) * gone);
		fade(at.loss, here(landings.water + 0.2) * gone);
		fade(at.water, here(landings.water) * gone);
		fade(at.radiator, here(landings.radiator) * gone);
		fade(at.room, here(landings.room));
		fade(at.outside, here(landings.room + 0.5));
		fade(at.power, here(wire + 0.1));
		fade(at.lift, here(landings.pump + 0.2));
		const told = smooth(BEAT.pour, BEAT.pour + 0.4, t) * (1 - smooth(dry + 0.1, dry + 0.6, t)) + smooth(landings.pump - 0.35, landings.pump + 0.1, t);
		fade(tell, told);
		// (on a phone it stands in the sky beside the fall)
		const over = kind === 'phone' ? 0 : told, spray = kind === 'phone' ? 0.8 : 0.6;
		const quiet: [Quiet, number, number][] = [
			['number', over, 40],
			['lines', over, 48],
			['lift', 0.7 * here(landings.pump + 0.2), 30],
			// (the spray and the pool shine behind the lowest names)
			['water', spray * here(landings.water) * gone, 16],
			['radiator', spray * here(landings.radiator) * gone, 14],
			['room', spray * here(landings.room), 18]
		];
		return quiet.flatMap(([name, k, soft]) => (k > 0.02 && boxes[name]?.[2] ? [{ at: boxes[name], a: k * a, soft }] : []));
	}
</script>

<div class="written" bind:this={box}>
	{#each names as name (name)}
		{@const part = name === 'room' ? room : parts[name]}
		<p class="at {name}" bind:this={at[name]}><span>{#if name === 'lift'}<em>{words.lift}</em><em class="brief">{words.brief}</em>{:else}{words[name]}{/if}{#if part !== undefined}<b>{Math.round(part)}</b>{/if}</span></p>
	{/each}
	<p class="tell" style:--tint="#ff8d7c" bind:this={tell}>
		<strong bind:this={number}>{words.count[0]}<b>{left}</b>{words.count[1]}</strong>
		<span bind:this={lines}>
			<span>{way.of}</span>
			<span>{way.left[Math.min(step, way.left.length - 1)]}{#if all}<i>{words.and}</i>{/if}</span>
			<span class="aside" class:yet={!all}>{way.aside}</span>
		</span>
	</p>
</div>

<style>
	/* each name stands to the left of the water, its middle at the height it names */
	.at span {
		transform: translate(-100%, -50%);
	}
	/* (what is left at that height) */
	.at b {
		display: inline-block;
		width: 2.2em;
		color: #ff8d7c;
		font-size: 1.25em;
		font-weight: 500;
		text-align: right;
	}
	.at em {
		font-style: normal;
	}
	/* (what the numbers count stands over them, in their colour) */
	.head span {
		margin-top: -2em;
		color: #ff8d7c;
	}
	.loss span {
		white-space: pre-line;
		text-align: right;
		color: rgb(235 230 220 / 0.92);
	}
	.brief {
		display: none;
	}
	:global(.track.phone) .lift em {
		display: none;
	}
	:global(.track.phone) .lift .brief {
		display: inline;
	}
	.lift span {
		white-space: pre-line;
		text-align: center;
		transform: translate(-50%, 0);
	}
	.tell i {
		font-style: normal;
	}
	.tell .aside {
		transition: opacity 0.5s 0.25s;
	}
	/* (its line is kept free until the heat has arrived) */
	.tell .yet {
		opacity: 0;
		transition: none;
	}
	/* (two lines where there is a building's width only) */
	@media (max-width: 1000px) {
		.tell .aside {
			max-width: 17em;
			margin-left: auto;
			text-wrap: balance;
		}
	}
	:global(.track.phone) .tell {
		max-width: calc(var(--sky) - var(--pad) - 6px);
	}
	:global(.track.phone) .tell strong:lang(en) {
		font-size: min(42px, 11vw);
	}
	:global(.track.phone) .tell span {
		text-wrap: balance;
	}
	/* (one sentence there, broken where its few words fall evenly, on lines as high as the others') */
	:global(.track.phone) .tell:lang(en) {
		font-size: 15px;
		line-height: 1.38;
		text-wrap: balance;
	}
	:global(.track.phone) .tell span:not(.aside):lang(en) {
		display: inline;
	}
	:global(.track.phone) .tell span:not(.aside):lang(en)::after {
		content: ' ';
	}
	:global(.track.phone) .head,
	:global(.track.phone) .loss,
	:global(.track.phone) .gas,
	:global(.track.phone) .radiator,
	:global(.track.phone) .outside {
		display: none;
	}
	:global(.track.phone) .at b {
		width: 1.3em;
		margin-left: 8px;
		font-size: 18px;
	}
	:global(.track.phone) .power b {
		width: auto;
	}
	/* (the sky to the left of it is the number's) */
	:global(.track.phone) .power span {
		transform: translate(0, -50%);
	}
	:global(.track.phone) .lift span {
		transform: translate(-100%, 0);
	}
</style>
