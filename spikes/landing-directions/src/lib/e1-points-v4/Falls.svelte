<script lang="ts">
	// What is written into the third place (engine/falls.ts): beside the water, what stands at each height of it, and on
	// the lake how much of what the fuel could do is left where its water has come to. Boiler first, then heat pump.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import { smooth } from './engine/ease.js';
	import type { Points } from './engine/engine.js';
	import { BEAT, landings, layOf, LEVEL, yOf } from './engine/falls.js';
	import type { Kind } from './engine/places.js';
	import type { Hush } from './engine/water.js';
	import { boxOf, fade, onFaces, put } from './written.js';

	const site = getSite();
	const words = $derived(say.falls[site.lang]);
	const names = ['gas', 'flame', 'water', 'radiator', 'room', 'outside', 'power', 'lift'] as const;
	type Name = (typeof names)[number];

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), number = $state<HTMLElement>(), lines = $state<HTMLElement>();
	const at: Partial<Record<Name, HTMLElement>> = $state({});
	let left = $state(100), pump = $state(false), step = $state(0), key = '';
	const way = $derived(pump ? words.pump : words.boiler), all = $derived(pump || step === 3);
	const boxes: Partial<Record<'lift' | 'number' | 'lines', Hush['at']>> = {};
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
			const l = layOf(w, h, kind), [x, half] = l.body, near = x - half * 1.9, far = x - half * 2.8 - 14;
			const front = l.houses[0].at;
			box.style.setProperty('--right', `${Math.max(0, w - front[0] - front[2]).toFixed(1)}px`);
			box.style.setProperty('--sky', `${(pump ? x - 8 : near).toFixed(1)}px`);
			put(at.gas, near, yOf(l, LEVEL.gas));
			put(at.flame, near, yOf(l, LEVEL.flame));
			put(at.water, far, l.y[1]);
			put(at.radiator, far, l.y[2]);
			// (clear of the line of the pool's rim)
			put(at.room, far, l.y[3] - 7 * l.k);
			put(at.outside, far, l.water);
			put(at.power, kind === 'phone' ? x + 16 : x - 26 * l.k, yOf(l, LEVEL.power));
			put(at.lift, kind === 'phone' ? w - 20 : l.lift[0] + 0.35 * l.lift[1], l.lift[2] + 12 * l.k);
			for (const [name, el] of Object.entries({ lift: at.lift, number, lines })) if (el) boxes[name as 'lift' | 'number' | 'lines'] = boxOf(el, box);
			key = now;
		}
		const t = s.clock, dry = s.on[1], wire = s.wire;
		const count = Math.round(s.left);
		if (left !== count) left = count;
		const second = t > wire;
		if (pump !== second) pump = second;
		const come = t < landings.water ? 0 : t < landings.radiator ? 1 : t < landings.room ? 2 : 3;
		if (step !== come) step = come;
		// (each name as the head of the water passes it; what is not true of the second way goes with the fire)
		const gone = 1 - smooth(dry, dry + 0.7, t), here = (from: number) => smooth(from - 0.1, from + 0.35, t);
		fade(at.gas, here(BEAT.pour) * gone);
		fade(at.flame, here(BEAT.pour + 0.75) * gone);
		fade(at.water, here(landings.water) * gone);
		fade(at.radiator, here(landings.radiator) * gone);
		fade(at.room, here(landings.room));
		fade(at.outside, here(landings.room + 0.5));
		fade(at.power, here(wire + 0.1));
		fade(at.lift, here(landings.pump + 0.2));
		const told = smooth(BEAT.pour, BEAT.pour + 0.4, t) * (1 - smooth(dry + 0.1, dry + 0.6, t)) + smooth(landings.pump - 0.35, landings.pump + 0.1, t);
		fade(tell, told);
		// (on a phone it stands in the sky beside the fall)
		const over = kind === 'phone' ? 0 : told;
		const quiet: ['lift' | 'number' | 'lines', number, number][] = [
			['number', over, 40],
			['lines', over, 48],
			['lift', 0.7 * here(landings.pump + 0.2), 30]
		];
		return quiet.flatMap(([name, k, soft]) => (k > 0.02 && boxes[name]?.[2] ? [{ at: boxes[name], a: k * a, soft }] : []));
	}
</script>

<div class="told" bind:this={box}>
	{#each names as name (name)}
		<p class="at {name}" bind:this={at[name]}><span>{words[name]}</span></p>
	{/each}
	<p class="tell" bind:this={tell}>
		<strong bind:this={number}>{words.count[0]}<b>{left}</b>{words.count[1]}</strong>
		<span bind:this={lines}>
			<span>{way.of}</span>
			<span>{way.left[Math.min(step, way.left.length - 1)]}{#if all}<i>{words.and}</i>{/if}</span>
			<span class="aside" class:yet={!all}>{way.aside}</span>
		</span>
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
	/* each name stands to the left of the water, its middle at the height it names */
	.at {
		position: absolute;
		left: 0;
		top: 0;
		width: 0;
		margin: 0;
		font-size: 16px;
		line-height: 24px;
		font-weight: 450;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.at span {
		display: block;
		width: max-content;
		transform: translate(-100%, -50%);
	}
	.lift span {
		transform: translate(-50%, 0);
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
		margin-bottom: 10px;
		font-family: var(--display);
		font-size: clamp(40px, 5vw, 76px);
		line-height: 1;
		font-weight: 330;
		letter-spacing: -0.03em;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.tell b {
		font-weight: 400;
		color: #ff8d7c;
	}
	.tell span {
		display: block;
		font-size: 18px;
		line-height: 1.45;
	}
	.tell i {
		font-style: normal;
	}
	.tell .aside {
		color: rgb(235 230 220 / 0.84);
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
		right: auto;
		left: var(--pad);
		top: calc(var(--head) + 14px);
		bottom: auto;
		max-width: calc(var(--sky) - var(--pad) - 6px);
		text-align: left;
	}
	:global(.track.phone) .tell strong {
		margin-bottom: 4px;
		font-size: min(42px, 11vw);
	}
	:global(.track.phone) .tell strong:lang(ko) {
		font-size: 34px;
		line-height: 42px;
	}
	:global(.track.phone) .tell span {
		font-size: 15px;
		line-height: 1.38;
		text-wrap: balance;
	}
	/* (one sentence there, broken where its few words fall evenly) */
	:global(.track.phone) .tell:lang(en) {
		text-wrap: balance;
	}
	:global(.track.phone) .tell span:not(.aside):lang(en) {
		display: inline;
	}
	:global(.track.phone) .tell span:not(.aside):lang(en)::after {
		content: ' ';
	}
	:global(.track.phone) .tell i,
	:global(.track.phone) .tell .aside,
	:global(.track.phone) .gas,
	:global(.track.phone) .radiator,
	:global(.track.phone) .outside {
		display: none;
	}
	:global(.track.phone) .at {
		font-size: 14px;
	}
	/* (the sky to the left of it is the number's) */
	:global(.track.phone) .power span {
		transform: translate(0, -50%);
	}
	:global(.track.phone) .lift span {
		transform: translate(-100%, 0);
	}
</style>
