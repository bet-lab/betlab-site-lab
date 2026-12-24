<script lang="ts">
	// What is written into the third place (engine/falls.ts): beside the water, what stands at each height of it and how much
	// is left there, and on the lake how much of what the gas gives is in the room. The same water is looked at as heat and
	// then as usefulness, and all the numbers go with the look; once it has been told, the reader can go back and forth.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import { smooth } from './engine/ease.js';
	import type { Points } from './engine/engine.js';
	import { BEAT, landings, layOf, LEVEL, partAt, tintOf, yOf } from './engine/falls.js';
	import type { Kind } from './engine/places.js';
	import type { Hush } from './engine/water.js';
	import { boxOf, fade, onFaces, put } from './written.js';

	const site = getSite();
	const words = $derived(say.falls[site.lang]);
	const names = ['head', 'gas', 'flame', 'loss', 'water', 'radiator', 'room', 'outside'] as const;
	type Name = (typeof names)[number];
	const parts = ['gas', 'flame', 'water', 'radiator', 'room'] as const;

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), number = $state<HTMLElement>(), lines = $state<HTMLElement>(), ways = $state<HTMLElement>();
	const at: Partial<Record<Name, HTMLElement>> = $state({}), kinds: HTMLElement[] = $state([]);
	/** of a hundred parts, how many are there: at each height, and in the room as the look comes down to it */
	const said: Partial<Record<Name, number>> = $state({ outside: 0 });
	let left = $state(90), useful = $state(false), chosen = $state<0 | 1>(1), key = '';
	let stage: Points | undefined;
	/** (the state of the place is a new one in every frame: it is asked of the one that stands) */
	function ask(way: 0 | 1) {
		const s = stage?.told.falls;
		if (s) s.asked = way;
	}
	const tint = $derived(tintOf(left));
	type Quiet = 'number' | 'lines' | 'ways' | 'water' | 'radiator' | 'room' | 'outside';
	const boxes: Partial<Record<Quiet, Hush['at']>> = {};
	/** how far the look has come (0…1) where the words turn from heat to usefulness: as the number begins to fall */
	const TURN = 0.11;
	/** (on a short phone the lines under the number come down to where the flame is named) */
	let under = false;
	onFaces(() => (key = ''));

	/** Puts everything where the water is on a view of this size; `a`: how far the place is there at all. Returns the
	 *  boxes of what is written over the water, for the picture to go quiet there. */
	export function show(eng: Points | undefined, a: number, w: number, h: number, kind: Kind): Hush[] | undefined {
		const s = (stage = eng)?.told.falls, phone = kind === 'phone';
		if (!box) return;
		if (!s || a <= 0.02) {
			fade(box, 0);
			return;
		}
		fade(box, a);
		const now = `${w} ${h} ${kind} ${site.lang} ${useful}`;
		if (now !== key) {
			// (all in one column, for the numbers to stand over one another)
			const l = layOf(w, h, kind), [x, half] = l.body, far = x - half * (phone ? 2.3 : 2.8) - (phone ? 8 : 14), front = l.houses[0].at;
			box.style.setProperty('--right', `${Math.max(0, w - front[0] - front[2]).toFixed(1)}px`);
			box.style.setProperty('--sky', `${(x - half * 1.9).toFixed(1)}px`);
			box.style.setProperty('--far', `${far.toFixed(1)}px`);
			// (on a phone the sky to the left of the top is the number's)
			put(at.gas, phone ? x + half * 1.5 + 10 : far, yOf(l, LEVEL.gas));
			put(at.head, far, yOf(l, LEVEL.gas));
			put(at.flame, far, yOf(l, LEVEL.flame));
			put(at.loss, far, (yOf(l, LEVEL.flame) + l.y[1]) / 2);
			// (the lowest clear of the line of the pool's rim, and on a low window each clear of the one below it)
			const room = l.y[3] - (phone ? 7 : 9), gap = phone ? 19 : 22, radiator = Math.min(l.y[2], room - gap);
			put(at.water, far, Math.min(l.y[1], radiator - gap));
			put(at.radiator, far, radiator);
			put(at.room, far, room);
			put(at.outside, far, l.water);
			for (const [name, el] of Object.entries({ water: at.water, radiator: at.radiator, room: at.room, outside: at.outside, number, lines, ways })) if (el) boxes[name as Quiet] = boxOf(el, box);
			under = phone && !!boxes.ways && boxes.ways[1] + boxes.ways[3] > yOf(l, LEVEL.flame) - 16;
			key = now;
		}
		const t = s.clock, count = Math.round(s.left), second = s.look > TURN, way = s.asked ?? 1;
		if (left !== count) left = count;
		if (useful !== second) useful = second;
		if (chosen !== way) chosen = way;
		for (const name of parts) {
			const n = Math.round(partAt(LEVEL[name], s));
			if (said[name] !== n) said[name] = n;
		}
		// (each name as the head of the water passes it, and what is lost as the look does)
		const here = (from: number) => smooth(from - 0.1, from + 0.35, t), turned = smooth(TURN - 0.05, TURN + 0.05, s.look);
		fade(at.head, here(BEAT.pour + 0.2) * Math.abs(1 - 2 * turned));
		fade(at.gas, here(BEAT.pour));
		fade(at.flame, under ? 0 : here(BEAT.pour + 0.75));
		fade(at.loss, 1 - smooth(LEVEL.water + 2, LEVEL.water + 24, s.front));
		fade(at.water, here(landings.water));
		fade(at.radiator, here(landings.radiator));
		fade(at.room, here(landings.room));
		const nothing = fade(at.outside, 1 - smooth(LEVEL.room - 1, LEVEL.radiator, s.front));
		const counts = fade(tell, here(landings.water + 0.1)), choice = fade(ways, smooth(BEAT.known, BEAT.known + 0.5, t));
		fade(kinds[0], 1 - smooth(0, 0.5, turned));
		fade(kinds[1], smooth(0.5, 1, turned));
		// (on a phone it stands in the sky beside the fall)
		const over = phone ? 0 : counts, spray = 0.55;
		const quiet: [Quiet, number, number][] = [
			['number', over, 40],
			['lines', over, 48],
			['ways', over * choice, 34],
			// (the spray and the pool shine behind the lowest names)
			['water', 0.4 * here(landings.water), 26],
			['radiator', spray * here(landings.radiator), 18],
			['room', (phone ? 0.85 : 0.7) * here(landings.room), 18],
			['outside', 0.5 * nothing, 14]
		];
		return quiet.flatMap(([name, k, soft]) => (k > 0.02 && boxes[name]?.[2] ? [{ at: boxes[name], a: k * a, soft }] : []));
	}
</script>

<div class="written" bind:this={box}>
	{#each names as name (name)}
		{@const part = said[name]}
		<p class="at {name}" bind:this={at[name]}><span>{name === 'head' ? words.head[useful ? 1 : 0] : words[name]}{#if part !== undefined}{@const { ink, glow } = tintOf(part)}<b style:color={ink} style:--glow={glow}>{part}</b>{/if}</span></p>
	{/each}
	<div class="tell" style:--tint={tint.ink} style:--glow={tint.glow} bind:this={tell}>
		<strong bind:this={number}>{words.count[0]}<b>{left}</b>{words.count[1]}</strong>
		<div class="lines" bind:this={lines}>
			{#each words.lines as kind, i (i)}
				<p bind:this={kinds[i]}>{#each kind as line (line)}<span>{line}</span>{/each}</p>
			{/each}
		</div>
		<div class="ways" role="group" aria-label={words.look} bind:this={ways}>
			{#each words.ways as way, i (i)}
				<button type="button" aria-pressed={chosen === i} onclick={() => ask(i ? 1 : 0)}><span class="name">{way}</span></button>
			{/each}
		</div>
	</div>
</div>

<style>
	/* each name stands to the left of the water, its middle at the height it names */
	.at span {
		transform: translate(-100%, -50%);
	}
	/* (what is left at that height, in the colour the water has there) */
	.at b {
		display: inline-block;
		width: 2.2em;
		font-size: 1.25em;
		font-weight: 500;
		text-align: right;
		text-shadow:
			0 0 3px rgb(var(--bg-rgb) / 0.8),
			0 0 14px var(--glow);
	}
	/* (what the numbers count stands over them) */
	.head span {
		margin-top: -2em;
		color: rgb(235 230 220 / 0.92);
	}
	.loss span {
		white-space: pre-line;
		text-align: right;
		color: rgb(235 230 220 / 0.92);
	}
	/* the number, and to the left of it the two ways to look; the room of the longer number is kept free */
	.tell {
		display: grid;
		grid-template-columns: auto auto;
		justify-content: end;
		align-items: baseline;
		column-gap: clamp(16px, 1.8vw, 28px);
	}
	.tell strong {
		grid-area: 1 / 2;
		min-width: 2.25em;
	}
	.tell b {
		text-shadow:
			0 0 3px rgb(var(--bg-rgb) / 0.8),
			0 0 0.5em var(--glow);
	}
	.lines {
		display: grid;
		grid-area: 2 / 1 / 3 / 3;
	}
	.lines p {
		grid-area: 1 / 1;
		margin: 0;
	}
	.ways {
		display: flex;
		grid-area: 1 / 1;
		align-self: center;
		gap: clamp(10px, 1.2vw, 20px);
	}
	.ways button {
		min-width: 44px;
		min-height: 44px;
		pointer-events: auto;
		color: rgb(235 230 220 / 0.68);
		text-shadow: inherit;
		transition: color 0.2s;
	}
	.ways button[aria-pressed='true'] {
		color: var(--on-pic);
	}
	@media (hover: hover) {
		.ways button:hover {
			color: var(--on-pic);
		}
	}
	/* (the chosen one stands over a line of dots, as every choice of the site does: Choices.svelte) */
	.ways .name {
		display: inline-block;
		position: relative;
		font-weight: 500;
		white-space: nowrap;
	}
	.name::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -5px;
		height: 2px;
		background: radial-gradient(circle at 1px 1px, currentColor 0.95px, transparent 1.15px) 0 0 / 5px 2px repeat-x;
		clip-path: inset(0 100% 0 0);
		transition: clip-path 0.36s var(--ease);
	}
	button[aria-pressed='true'] .name::after {
		clip-path: inset(0);
	}
	:global(.track.phone) .tell {
		display: block;
		max-width: calc(var(--sky) - var(--pad) - 6px);
	}
	:global(.track.phone) .lines span {
		text-wrap: balance;
	}
	:global(.track.phone) .ways {
		gap: 12px;
	}
	:global(.track.phone) .ways button {
		text-align: left;
	}
	:global(.track.phone) .head,
	:global(.track.phone) .outside {
		display: none;
	}
	:global(.track.phone) .at b {
		width: 1.3em;
		margin-left: 8px;
		font-size: 18px;
	}
	/* (the sky to the left of it is the number's) */
	:global(.track.phone) .gas span {
		display: flex;
		flex-direction: column-reverse;
		transform: translate(0, -50%);
	}
	:global(.track.phone) .gas b {
		width: auto;
		margin: 0;
		text-align: left;
	}
	:global(.track.phone) .loss span {
		max-width: calc(var(--far) - var(--pad));
		white-space: normal;
		text-wrap: balance;
	}
</style>
