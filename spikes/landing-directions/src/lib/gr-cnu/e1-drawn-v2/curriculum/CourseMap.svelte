<script lang="ts">
	// The courses of one major on the ground of their terms: what the first round lays stands under it, and the second on it,
	// storey over storey. Once a term to come in is chosen it is that student's: the courses to take are left solid, over the
	// terms they take, and those of the terms before can be pressed as had. A course missed in its own term goes over to the same
	// term of a later year. Where everything stands is worked out in ./lay.ts, for a wide screen and for a narrow one.
	import CourseName from '../CourseName.svelte';
	import { plain, type Major, type Programme } from '../programme.js';
	import { calm } from '../walk/view.svelte.js';
	import { MAP } from './copy.js';
	import { lay, type Block } from './lay.js';
	import { halfOf, yearOf, type Item, type Way } from './planner.js';

	type Props = { plan: Programme; major: Major; start?: number; had?: ReadonlySet<string>; way?: Way; onpress?: (id: string) => void };
	let { plan, major, start, had = new Set(), way, onpress }: Props = $props();

	const at = $derived(lay(plan, major, start, had, way));
	/** The years of this major; a term after them is one of the year after. */
	const years = $derived(yearOf(Math.max(...at.blocks.map((b) => b.item.at))));
	const yearName = (c: number) => (yearOf(c) > years ? MAP.after : `${yearOf(c)}학년`);
	const termName = (c: number) => `${yearName(c)} ${halfOf(c)}학기`;
	const px = (v: number) => `${v}px`;
	const place = (s: Block['spot']) => `--c:${s.col};--up:${s.up};--y:${px(s.y)};--h:${px(s.h)};--py:${px(s.py)};--ph:${px(s.ph)}`;
	const heavy = (i: Item) => (i.credits === plan.heavy.rest ? '' : `${i.credits}학점`);
	const kindName = (i: Item) => MAP.kinds[i.kind];
	/** What is said under the name of one that is not in its own place. */
	const from = (i: Item) => (i.major === major ? MAP.year(yearOf(i.at)) : MAP.majors[i.major]);

	/** It is built once, as it comes onto the screen: the footing, the ground, and the storeys one on another. */
	let built = $state<'wait' | 'now' | ''>('');
	function build(node: HTMLElement) {
		const r = node.getBoundingClientRect();
		if (calm() || !r.height || (r.top < innerHeight * 0.9 && r.bottom > 0)) return;
		built = 'wait';
		let done = 0;
		const io = new IntersectionObserver(
			([seen]) => {
				if (!seen.isIntersecting) return;
				io.disconnect();
				built = 'now';
				done = window.setTimeout(() => (built = ''), 2400);
			},
			{ rootMargin: '0px 0px -22% 0px' }
		);
		io.observe(node);
		return () => {
			io.disconnect();
			clearTimeout(done);
		};
	}
</script>

<div
	class="map"
	class:chosen={start !== undefined}
	class:wait={built === 'wait'}
	class:now={built === 'now'}
	{@attach build}
	style="--n:{at.cols.length};--ground:{px(at.ground)};--height:{px(at.height)};--long:{px(at.long)}"
>
	<!-- the terms, on the ground -->
	<ul class="terms" aria-hidden="true">
		{#each at.cols as c, k (c)}
			<li class:in={k >= at.from && k <= at.to && at.from >= 0} class:gone={start !== undefined && c < start} class:first={k === 0 || halfOf(c) === 1} style="--c:{k};--py:{px(at.rows[k])}">
				<b>{yearName(c)}</b> <span>{halfOf(c)}학기</span>{#if at.loads[k]}<em>{at.loads[k]}학점</em>{/if}
			</li>
		{/each}
	</ul>
	<ul class="all" aria-label="{MAP.majors[major]} {MAP.name}">
		{#each at.blocks as { item, state, spot } (item.id)}
			{@const can = (state === 'past' || state === 'had') && !!onpress}
			<li class="block {item.kind} {state}" class:can style={place(spot)}>
				<span class="in" aria-hidden={can}>
					<span class="name"><CourseName of={item.name} /></span>
					{#if heavy(item) && state !== 'off'}<span class="small">{heavy(item)}</span>{/if}
					<span class="sr">, {termName(item.at)}, {kindName(item)}{start === undefined ? '' : `, ${MAP.states[state]}`}</span>
				</span>
				{#if can}
					<svg class="tick" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path class="box" d="M1.5 1.5h13v13h-13z" /><path class="v" pathLength="1" d="M4 8.4l3 3 5.4-6.6" /></svg>
					<button type="button" aria-pressed={state === 'had'} aria-label="{plain(item.name)} — {termName(item.at)} {kindName(item)}, {MAP.took}" onclick={() => onpress?.(item.id)}></button>
				{/if}
			</li>
		{/each}
		{#each at.moved as { item, spot, home } (item.id)}
			<li class="block {item.kind} on moved" style="{place(spot)};--fx:{(home?.col ?? spot.col) - spot.col};--fy:{px((home?.y ?? spot.y) - spot.y)};--fpy:{px((home?.py ?? spot.py) - spot.py)}">
				<span class="in">
					<span class="name"><CourseName of={item.name} /></span>
					<span class="small">{from(item)}{heavy(item) && ` · ${heavy(item)}`}</span>
					<span class="sr">, {kindName(item)}, {MAP.states.on}</span>
				</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	.map {
		--base: #cfc8b9;
		--general: #e6bd93;
		--core: var(--lamp-deep);
		--col: calc(100% / var(--n));
		--ease: 0.62s cubic-bezier(0.3, 0.1, 0.16, 1);
		position: relative;
		height: var(--height);
		transition: height var(--ease);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.terms li {
		position: absolute;
		top: 0;
		left: calc(var(--c) * var(--col));
		transform: translateY(var(--ground));
		width: var(--col);
		height: 50px;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		column-gap: 0.4em;
		padding-left: 12px;
		font-size: var(--fs-small);
		line-height: 1.3;
		color: var(--paper-ink);
		white-space: nowrap;
		transition:
			transform var(--ease),
			color 0.3s;
	}
	/* the ground itself, and over it the terms one is here for */
	.terms li::before {
		content: '';
		position: absolute;
		inset: 0 3px auto 0;
		height: 2px;
		background: var(--paper-ink-3);
		transition:
			background 0.3s,
			height 0.3s;
	}
	.terms li.in::before {
		height: 5px;
		background: var(--paper-ink);
	}
	b {
		font-weight: var(--fw-item);
	}
	.terms li:not(.first) b {
		font-weight: var(--fw-body);
	}
	.chosen .terms li:not(.in) {
		color: var(--paper-ink-3);
	}
	.chosen .terms li:not(.in)::before {
		background: var(--paper-rule);
	}
	em {
		margin-left: 0.3em;
		font-style: normal;
		color: var(--paper-ink-2);
	}
	.terms li.in b,
	.terms li.in span {
		font-weight: var(--fw-item);
	}

	.block {
		position: absolute;
		top: 0;
		left: calc(var(--c) * var(--col));
		width: calc(var(--col) - 3px);
		height: var(--h);
		transform: translateY(var(--y));
		box-sizing: border-box;
		display: flex;
		align-items: center;
		padding: 0 10px 0 12px;
		font-size: 15px;
		line-height: 1.32;
		letter-spacing: -0.012em;
		color: var(--paper-ink);
		transition:
			transform var(--ease),
			height var(--ease),
			opacity 0.4s,
			background-color 0.4s,
			color 0.4s;
	}
	.in {
		min-width: 0;
	}
	.name {
		display: block;
		font-weight: var(--fw-item);
		overflow-wrap: anywhere;
	}
	.small {
		display: block;
		margin-top: 1px;
		font-size: 13px;
		letter-spacing: 0;
		opacity: 0.86;
	}
	.base {
		background-color: var(--base);
	}
	.general {
		background-color: var(--general);
	}
	.core {
		background-color: var(--core);
		color: #fdf8f1;
	}
	/* before one comes in: pale, until it is pressed as had */
	.past,
	.had {
		color: var(--paper-ink-2);
	}
	.past.base {
		background-color: color-mix(in srgb, var(--base) 40%, var(--paper));
	}
	.past.general {
		background-color: color-mix(in srgb, var(--general) 34%, var(--paper));
	}
	.past.core {
		background-color: color-mix(in srgb, var(--core) 20%, var(--paper));
	}
	/* had: hatched with the pencil, as what stands already is on a drawing */
	.had {
		background-color: var(--paper);
		background-image: repeating-linear-gradient(135deg, rgb(43 48 55 / 0.27) 0 1px, transparent 1px 6px);
	}
	.had .name {
		color: var(--paper-ink);
	}
	.off {
		background-color: transparent;
		color: var(--paper-ink-3);
		font-size: 13px;
		white-space: nowrap;
	}
	.off .name {
		font-weight: var(--fw-body);
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.off :global(wbr) {
		display: none;
	}
	.moved {
		z-index: 1;
		animation: over 0.72s cubic-bezier(0.3, 0.1, 0.16, 1) backwards;
	}
	@keyframes over {
		from {
			opacity: 0.2;
			transform: translate(calc(var(--fx) * (100% + 3px)), calc(var(--y) + var(--fy)));
		}
	}

	/* built up as it comes onto the screen */
	.wait .block {
		opacity: 0;
	}
	.wait .terms li::before {
		transform: scaleX(0);
	}
	.now .block:not(.moved) {
		animation: rise 0.5s calc(var(--c) * 60ms + 240ms + var(--up) * 130ms) cubic-bezier(0.2, 0.7, 0.2, 1) backwards;
	}
	.now .base:not(.moved) {
		animation-delay: calc(var(--c) * 60ms + var(--up) * 80ms);
	}
	.now .terms li::before {
		transform-origin: 0 50%;
		animation: line 0.3s calc(var(--c) * 90ms + 120ms) linear backwards;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(calc(var(--y) - 20px));
		}
	}
	@keyframes line {
		from {
			transform: scaleX(0);
		}
	}

	button {
		position: absolute;
		inset: 0;
		border: 0;
		padding: 0;
		background: none;
		cursor: pointer;
	}
	button:focus-visible {
		outline: 2px solid var(--ring, currentColor);
		outline-offset: -2px;
	}
	.can {
		padding-left: 36px;
	}
	.tick {
		position: absolute;
		left: 11px;
		top: calc(50% - 8px);
		fill: none;
		stroke: var(--paper-ink-2);
		stroke-width: 1.4;
	}
	.box {
		fill: var(--paper);
	}
	.v {
		stroke: var(--paper-ink);
		stroke-width: 2.2;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 0.22s;
	}
	.had .v {
		stroke-dashoffset: 0;
	}
	@media (hover: hover) {
		.can:hover {
			color: var(--paper-ink);
		}
		.can:hover .tick {
			stroke: var(--paper-ink);
		}
	}

	@media (max-width: 960px) {
		.map {
			height: var(--long);
			--left: 92px;
		}
		.terms li {
			left: 0;
			width: 100%;
			height: auto;
			transform: translateY(var(--py));
			display: block;
			padding: 11px 0 0;
		}
		.terms li::before {
			inset: 0 auto auto 0;
			width: calc(var(--left) - 12px);
		}
		.terms :is(b, span, em) {
			display: block;
			margin: 0;
		}
		.block {
			left: var(--left);
			width: calc(100% - var(--left));
			height: var(--ph);
			transform: translateY(var(--py));
			font-size: 16px;
			padding-inline: 14px 12px;
		}
		.in {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			justify-content: space-between;
			column-gap: 12px;
			flex: 1;
		}
		.small {
			margin: 0;
		}
		.off {
			font-size: 14px;
		}
		.can {
			padding-left: 42px;
		}
		.tick {
			left: 14px;
		}
		@keyframes over {
			from {
				opacity: 0.2;
				transform: translateY(calc(var(--py) + var(--fpy)));
			}
		}
		@keyframes rise {
			from {
				opacity: 0;
				transform: translateY(calc(var(--py) + 16px));
			}
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.map,
		.map * {
			transition: none;
			animation: none;
		}
	}
</style>
