<script lang="ts">
	// What is written into the third place (engine/falls.ts): beside the water, what stands at each height of it and how much
	// is left there, and on the lake how much of what the gas gives is in the room. The same water is looked at as heat and
	// then as usefulness, and all the numbers go with the look; once it has been told, the reader can go back and forth.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import type { Points } from './engine/engine.js';
	import { BEAT, heatOf, landings, layOf, LEVEL, seenAt, tintOf, useOf, yOf } from './engine/falls.js';
	import type { Kind } from './engine/places.js';
	import type { Hush } from './engine/water.js';
	import { boxOf, cues, fade, onFaces, put } from './written.js';

	const site = getSite();
	const words = $derived(say.falls[site.lang]);
	const names = ['head', 'gas', 'flame', 'loss', 'water', 'radiator', 'room', 'outside'] as const;
	type Name = (typeof names)[number];
	const parts = ['gas', 'flame', 'water', 'radiator', 'room', 'outside'] as const;
	type Part = (typeof parts)[number];
	/** of a hundred parts, how many are there: as heat, as usefulness (all of it is reckoned from the air outside) */
	const PARTS = Object.fromEntries(parts.map((name) => [name, name === 'outside' ? [0, 0] : [Math.round(heatOf(LEVEL[name])), Math.round(useOf(LEVEL[name]))]])) as Record<Part, [number, number]>;

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), number = $state<HTMLElement>(), lines = $state<HTMLElement>(), end = $state<HTMLElement>(), ways = $state<HTMLElement>();
	const at: Partial<Record<Name, HTMLElement>> = $state({}), kinds: HTMLElement[] = $state([]);
	const counts: Partial<Record<Part, HTMLElement>> = $state({});
	let left = $state(90), chosen = $state<0 | 1>(1), key = '';
	/** which look the writing beside the water stands for, and how far each piece of it is there: all of it goes before any for
	 *  the other look comes, for no two that count different things ever to stand in one column */
	let turned = $state<0 | 1>(0);
	/** (on its way down the look counts what is left so far down; what reaches the room it knows once it is there) */
	let ending = $state<0 | 1>(0);
	const cue = cues(), quick = cues(0.2);
	let stage: Points | undefined;
	/** (the state of the place is a new one in every frame: it is asked of the one that stands) */
	function ask(way: 0 | 1) {
		const s = stage?.told.falls;
		if (s) Object.assign(s, { asked: way, askedAt: s.clock });
	}
	const tint = $derived(tintOf(left));
	type Quiet = 'number' | 'lines' | 'ways' | 'water' | 'radiator' | 'room' | 'outside';
	const boxes: Partial<Record<Quiet, Hush['at']>> = {};
	/** (on a short phone the lines under the number come down to where the flame is named) */
	let under = false, roomy = $state(false);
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
		const now = `${w} ${h} ${kind} ${site.lang}`;
		if (now !== key) {
			// (all in one column, for the numbers to stand over one another, right at the edge of the lower step)
			const l = layOf(w, h, kind), [x, half] = l.body, far = x - half * (phone ? 2.3 : 2.35) - (phone ? 8 : 11), front = l.houses[0].at;
			box.style.setProperty('--right', `${Math.max(0, w - front[0] - front[2]).toFixed(1)}px`);
			box.style.setProperty('--sky', `${(x - half * 1.9).toFixed(1)}px`);
			box.style.setProperty('--far', `${far.toFixed(1)}px`);
			// (on a phone the sky to the left of the top is the number's)
			put(at.gas, phone ? x + half * 1.5 + 10 : far, yOf(l, LEVEL.gas));
			put(at.head, far, yOf(l, LEVEL.gas));
			// (what usefulness is, where there is sky enough for it under the head line)
			roomy = !phone && l.y[0] - (w <= 900 ? 56 : 64) >= 74;
			put(at.flame, far, yOf(l, LEVEL.flame));
			put(at.loss, far, (yOf(l, LEVEL.flame) + l.y[1]) / 2);
			// (the lowest clear of the line of the pool's rim, and each clear of the one below it)
			const room = l.y[3] - (phone ? 10 : 14), gap = phone ? 20 : Math.max(24, Math.min(30, 27 * l.k)), radiator = Math.min(l.y[2], room - gap);
			put(at.water, far, Math.min(l.y[1], radiator - gap));
			put(at.radiator, far, radiator);
			put(at.room, far, room);
			put(at.outside, far, phone ? l.y[3] + 20 : l.water);
			for (const [name, el] of Object.entries({ water: at.water, radiator: at.radiator, room: at.room, outside: at.outside, number, lines, ways })) if (el) boxes[name as Quiet] = boxOf(el, box);
			under = phone && !!boxes.ways && boxes.ways[1] + boxes.ways[3] > yOf(l, LEVEL.flame) - 16;
			key = now;
		}
		const t = s.clock, count = Math.round(s.left), way = s.asked ?? 1;
		if (left !== count) left = count;
		if (chosen !== way) chosen = way;
		cue.tick(s.run);
		quick.tick(s.run);
		const stays = turned === s.way, to = (name: Part | 'words' | 'end', there: boolean) => quick.of(name, stays && there);
		// (all of the gas is there either way: its number stays)
		const seen = parts.map((name) => (name === 'gas' ? (fade(counts.gas, 1), 0) : fade(counts[name], to(name, name === 'outside' ? s.way > 0 && seenAt(1.5, s) > 0.5 : seenAt(LEVEL[name], s) > 0.5))));
		const clear = to('words', true);
		if (!stays && clear <= 0 && seen.every((a) => a <= 0)) turned = s.way;
		const last = turned && s.front > LEVEL.room + 0.5 ? 1 : 0;
		if (fade(end, to('end', ending === last)) <= 0) ending = last;
		// (each name as the head of the water passes it, and what is lost as the look does)
		const here = (name: string, from: number) => cue.of(name, t >= from);
		fade(at.head, here('head', BEAT.pour + 0.2) * clear);
		fade(at.gas, here('gas', BEAT.pour));
		fade(at.flame, under ? 0 : here('flame', BEAT.pour + 0.75));
		fade(at.loss, turned * clear * cue.of('loss', s.front > LEVEL.radiator));
		const water = fade(at.water, here('water', landings.water)), radiator = fade(at.radiator, here('radiator', landings.radiator)), room = fade(at.room, here('room', landings.room));
		const outside = fade(at.outside, here('outside', landings.room + 0.3));
		const told = fade(tell, here('tell', landings.radiator + 0.2)), choice = fade(ways, here('ways', BEAT.known));
		kinds.forEach((el, i) => fade(el, turned === i ? clear : 0));
		// (on a phone it stands in the sky beside the fall)
		const over = phone ? 0 : told, spray = 0.55;
		const quiet: [Quiet, number, number][] = [
			['number', over, 40],
			['lines', over, 48],
			['ways', over * choice, 34],
			// (the spray and the pool shine behind the lowest names, and on a narrow window the city)
			['water', 0.7 * water, 22],
			['radiator', spray * radiator, 18],
			['room', (phone ? 0.85 : 0.7) * room, 18],
			['outside', 0.8 * outside, 14]
		];
		return quiet.flatMap(([name, k, soft]) => (k > 0.02 && boxes[name]?.[2] ? [{ at: boxes[name], a: k * a, soft }] : []));
	}
</script>

<div class="written" bind:this={box}>
	{#each names as name (name)}
		<p class="at {name}" bind:this={at[name]}>
			{#if name === 'head'}
				<span>{words.head[turned]}{#if turned && roomy}<small>{words.means}</small>{/if}</span>
			{:else if name === 'loss'}
				<span>{words.loss}</span>
			{:else}
				{@const part = PARTS[name][turned]}{@const { ink, glow } = tintOf(part)}
				<span>{words[name]}<b style:color={ink} style:--glow={glow} bind:this={counts[name]}>{part}</b></span>
			{/if}
		</p>
	{/each}
	<div class="tell" style:--tint={tint.ink} style:--glow={tint.glow} bind:this={tell}>
		<strong bind:this={number}>{words.count[0]}<b>{left}</b>{words.count[1]}</strong>
		<div class="lines" bind:this={lines}>
			{#each words.of as line, i (i)}<span class="of" bind:this={kinds[i]}>{line}</span>{/each}
			<span bind:this={end}>{words.ends[ending]}</span>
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
	/* (what the numbers count stands over them, and what that is) */
	.head span {
		margin-top: -1.25em;
		color: rgb(235 230 220 / 0.92);
		text-align: right;
		line-height: 1.35;
		transform: translate(-100%, -100%);
	}
	.head small {
		display: block;
		font-weight: 420;
		color: rgb(235 230 220 / 0.7);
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
	/* (one word of it changes with the look: broken, the longer one would leave the other a line short) */
	.of {
		grid-area: 1 / 1;
		text-wrap: nowrap;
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
	:global(.track.phone) .lines span:not(.of) {
		text-wrap: balance;
	}
	:global(.track.phone) .ways {
		gap: 12px;
	}
	:global(.track.phone) .ways button {
		text-align: left;
	}
	:global(.track.phone) .head {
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
