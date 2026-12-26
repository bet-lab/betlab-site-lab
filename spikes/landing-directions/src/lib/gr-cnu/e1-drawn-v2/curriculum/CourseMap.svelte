<script lang="ts">
	// The courses of one major on the ground of their terms: what the first round lays stands under it, and the second on it,
	// storey over storey. Once somebody has said who they are it is their way: only the terms they are here for, and what they
	// take in them. Every course there is a blank to be filled out of a list, as those in the sentence over it are
	// (./Blank.svelte): in the list are the courses that may stand in for it by the rules, and the rest is set right after it.
	// Where everything stands is worked out in ./lay.ts, for a wide screen and for a narrow one.
	import { tick } from 'svelte';
	import CourseName from '../CourseName.svelte';
	import { plain, type Major, type Programme } from '../programme.js';
	import { calm } from '../walk/view.svelte.js';
	import { MAP } from './copy.js';
	import { lay, type Block } from './lay.js';
	import { endOf, halfOf, yearOf, type Change, type Item, type Way } from './planner.js';

	type Props = { plan: Programme; major: Major; way?: Way; changes?: Record<string, Change[]>; onchange?: (out: string, to: Change) => void };
	let { plan, major, way, changes = {}, onchange }: Props = $props();

	const at = $derived(lay(plan, major, way));
	/** The years of this major; a term after them is one of the year after. */
	const years = $derived(endOf(plan, major) / 2);
	const yearName = (c: number) => (yearOf(c) > years ? MAP.after : `${yearOf(c)}학년`);
	const termName = (c: number) => `${yearName(c)} ${halfOf(c)}학기`;
	const px = (v: number) => `${v}px`;
	const place = (s: Block['spot']) => `--c:${s.col};--up:${s.up};--y:${px(s.y)};--h:${px(s.h)};--py:${px(s.py)};--ph:${px(s.ph)}`;
	/** What is said under the name: where it comes from, when it is of a year before or of the other major, and what is unusual in its credits. */
	const more = (i: Item) =>
		[i.major !== major ? MAP.majors[i.major] : way && yearOf(i.at) < Math.min(yearOf(way.put[i.id]), years) ? MAP.year(yearOf(i.at)) : '', i.credits === plan.heavy.rest ? '' : `${i.credits}학점`]
			.filter(Boolean)
			.join(' · ');
	const groupOf = (i: Item) => (i.major === major ? '' : `${MAP.majors[i.major]} `) + MAP.kinds[i.kind];
	const groups = (of: Change[]) => [...new Set(of.map((c) => groupOf(c.item)))].map((name) => ({ name, list: of.filter((c) => groupOf(c.item) === name) }));

	let map: HTMLElement;
	async function put(out: Item, list: HTMLSelectElement) {
		const to = changes[out.id].find((c) => c.item.id === list.value);
		if (!to) return;
		// only for one who goes by keys: under a finger the list might open again
		const keys = list.matches(':focus-visible');
		onchange?.(out.id, to);
		if (!keys) return;
		await tick();
		map.querySelector<HTMLElement>(`[data-id="${CSS.escape(to.item.id)}"] select`)?.focus({ preventScroll: true });
	}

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
	bind:this={map}
	class="map"
	class:way
	class:wait={built === 'wait'}
	class:now={built === 'now'}
	{@attach build}
	style="--n:{at.cols.length};--ground:{px(at.ground)};--height:{px(at.height)};--long:{px(at.long)}"
>
	<!-- the terms, on the ground; each course says its own, and what they come to is said once -->
	<ul class="terms" aria-hidden="true">
		{#each at.cols as c, k (c)}
			<li class:first={k === 0 || halfOf(c) === 1} style="--c:{k};--py:{px(at.rows[k])}">
				<b>{yearName(c)}</b> <span>{halfOf(c)}학기</span>{#if at.loads[k]}<em>{at.loads[k]}학점</em>{/if}
			</li>
		{/each}
	</ul>
	{#if way}<p class="sr">{at.cols.map((c, k) => `${termName(c)} ${at.loads[k]}학점`).join(', ')}</p>{/if}
	<ul class="all" aria-label="{MAP.majors[major]} {MAP.name}">
		{#each at.blocks as { item, spot } (item.id)}
			{@const of = changes[item.id] ?? []}
			<li class="block {item.kind}" class:can={of.length} data-id={item.id} style={place(spot)}>
				<span class="in">
					<span class="name"><CourseName of={item.name} /></span>
					{#if more(item)}<span class="small">{more(item)}</span>{/if}
					<span class="sr">, {termName(at.cols[spot.col])}, {MAP.kinds[item.kind]}</span>
				</span>
				{#if of.length}
					<svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true"><path d="M1 1l4 4 4-4" /></svg>
					<select aria-label="{plain(item.name)}, {MAP.change}" value="" onchange={(e) => put(item, e.currentTarget)}>
						<option value="">{plain(item.name)}</option>
						{#each groups(of) as { name, list } (name)}
							<optgroup label={name}>
								{#each list as c (c.item.id)}<option value={c.item.id}>{plain(c.item.name)}</option>{/each}
							</optgroup>
						{/each}
					</select>
				{/if}
			</li>
		{/each}
	</ul>
</div>

<style>
	.map {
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
			left var(--ease),
			width var(--ease);
	}
	/* the ground itself: heavy under the terms one is here for */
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
	.way .terms li::before {
		height: 4px;
		background: var(--paper-ink);
	}
	b {
		font-weight: var(--fw-item);
	}
	.terms li:not(.first) b {
		font-weight: var(--fw-body);
	}
	em {
		margin-left: 0.3em;
		font-style: normal;
		color: var(--paper-ink-2);
	}
	.way .terms li :is(b, span) {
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
		gap: 10px;
		padding: 0 12px;
		font-size: 15px;
		line-height: 1.32;
		letter-spacing: -0.012em;
		color: var(--paper-ink);
		transition:
			transform var(--ease),
			left var(--ease),
			width var(--ease),
			height var(--ease);
	}
	/* what comes onto a way that stands already */
	.way .block {
		animation: come 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) backwards;
	}
	@keyframes come {
		from {
			opacity: 0;
		}
	}
	.in {
		flex: 1;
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
		background-color: #cfc8b9;
	}
	.general {
		background-color: #e6bd93;
	}
	.core {
		background-color: var(--lamp-deep);
		color: #fdf8f1;
	}
	svg {
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
	}
	select {
		position: absolute;
		inset: 0;
		width: 100%;
		opacity: 0;
		/* under 16px a phone would zoom to it */
		font-size: 16px;
		cursor: pointer;
	}
	.block:has(:focus-visible) {
		outline: 2px solid var(--paper-ink);
		outline-offset: 1px;
		z-index: 1;
	}
	@media (hover: hover) {
		.can:hover .name {
			text-decoration: underline;
			text-decoration-thickness: 1px;
			text-underline-offset: 5px;
		}
	}

	/* built up as it comes onto the screen */
	.wait .block {
		opacity: 0;
	}
	.wait .terms li::before {
		transform: scaleX(0);
	}
	.now .block {
		animation: rise 0.5s calc(var(--c) * 60ms + 240ms + var(--up) * 130ms) cubic-bezier(0.2, 0.7, 0.2, 1) backwards;
	}
	.now .base {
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
			padding-inline: 14px;
		}
		.in {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			justify-content: space-between;
			column-gap: 12px;
		}
		.small {
			margin: 0;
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
			transition: none !important;
			animation: none !important;
		}
	}
</style>
