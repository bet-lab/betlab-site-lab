<script lang="ts" module>
	import { title, line } from './wrap.js';
	export type Moment = { href: string; date: string; meta: string[]; title: string; line: string };
</script>

<script lang="ts">
	// Milestones as points along a beam of light that runs across the page and on past its edge: the
	// newest on the left, lit amber, and the older ones after it. When they do not all fit, the row
	// scrolls sideways along the beam, with a pair of buttons to step through it; the row itself then
	// takes the keyboard's focus, so the arrow keys move it where Tab passes over links (Safari, see
	// scroll.ts). The words of each point lead to its page.
	import type { Attachment } from 'svelte/attachments';
	import { scrollBox } from './scroll.js';

	let { items, label }: { items: Moment[]; label: string } = $props();

	let scroller: HTMLDivElement | undefined;
	let fits = $state(true);
	let atStart = $state(true);
	let atEnd = $state(true);

	function measure() {
		if (!scroller) return;
		const { scrollLeft, scrollWidth, clientWidth } = scroller;
		fits = scrollWidth <= clientWidth + 1;
		atStart = scrollLeft <= 1;
		atEnd = scrollLeft + clientWidth >= scrollWidth - 1;
	}

	/** Keeps the buttons in step with the row as the window or the row changes width. */
	const watch: Attachment<HTMLDivElement> = (node) => {
		scroller = node;
		const observer = new ResizeObserver(measure);
		observer.observe(node);
		if (node.firstElementChild) observer.observe(node.firstElementChild);
		measure();
		return () => {
			observer.disconnect();
			scroller = undefined;
		};
	};

	function step(direction: 1 | -1) {
		if (!scroller) return;
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		scroller.scrollBy({ left: direction * scroller.clientWidth * 0.8, behavior: still ? 'auto' : 'smooth' });
	}
</script>

<div class="rail">
	{#if !fits}
		<div class="steps">
			<button type="button" aria-label="Newer" disabled={atStart} onclick={() => step(-1)}>
				<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg>
			</button>
			<button type="button" aria-label="Older" disabled={atEnd} onclick={() => step(1)}>
				<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
			</button>
		</div>
	{/if}
	<div class="scroller" {@attach watch} {@attach scrollBox(label)} onscroll={measure}>
		<ol class="track">
			{#each items as item, i (item.href)}
				<li class:newest={i === 0}>
					<a href={item.href}>
						<span class="date">{item.date}</span>
						<span class="dot" aria-hidden="true"></span>
						<span class="words">
							<span class="meta">{#each item.meta as m (m)}<span>{m}</span>{/each}</span>
							<h2 class="title">{title(item.title)}</h2>
							<span class="line">{line(item.line)}</span>
						</span>
					</a>
				</li>
			{/each}
		</ol>
	</div>
</div>

<style>
	/* Its own block, so the scroller's negative margin below does not carry the rail (and the paging
	   buttons placed from it) up with it. */
	.rail {
		--d: clamp(26px, 2.4vw, 36px);
		--beam-y: calc(var(--d) + 28px + 4.5px);
		display: flow-root;
		position: relative;
		margin-inline: calc(-1 * var(--gutter));
	}
	/* Room over the items for the ring of a focused one, taken back from the space above the rail. */
	.scroller {
		padding-top: 8px;
		margin-top: -8px;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scroll-padding-inline: var(--gutter);
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
	}
	.scroller::-webkit-scrollbar {
		display: none;
	}
	.scroller:focus-visible {
		outline: 2px solid #fff;
		outline-offset: -2px;
	}
	.track {
		position: relative;
		display: grid;
		grid-auto-columns: clamp(300px, 27vw, 400px);
		grid-auto-flow: column;
		gap: clamp(40px, 4vw, 64px);
		box-sizing: border-box;
		width: max-content;
		min-width: 100%;
		margin: 0;
		padding: 0 var(--gutter) 8px;
		list-style: none;
	}
	/* The beam: warm at the newest point on the left, cooling toward the older ones, and running out
	   past the last of them. */
	.track::before {
		position: absolute;
		top: var(--beam-y);
		right: 0;
		left: 0;
		height: 1px;
		background: linear-gradient(
			90deg,
			transparent,
			rgb(255 178 102 / 0.95) var(--gutter),
			rgb(255 250 242 / 0.95) 40%,
			rgb(214 226 255 / 0.75) 85%,
			transparent
		);
		box-shadow: 0 0 10px rgb(255 236 210 / 0.35);
		content: '';
	}
	li {
		scroll-snap-align: start;
	}
	a {
		position: relative;
		display: grid;
		grid-template-rows: var(--d) 9px auto;
		row-gap: 28px;
		color: inherit;
		text-decoration: none;
	}
	.date {
		color: var(--text);
		font-size: var(--d);
		font-weight: 300;
		line-height: 1;
		letter-spacing: -0.015em;
		font-variant-numeric: tabular-nums;
	}
	.dot {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: #f4f1ff;
		box-shadow: 0 0 0 4px var(--ink), 0 0 14px 2px rgb(214 226 255 / 0.55);
	}
	.newest .dot {
		background: #ffb066;
		box-shadow: 0 0 0 4px var(--ink), 0 0 16px 3px rgb(255 160 80 / 0.6);
	}
	.words {
		display: grid;
		gap: 10px;
	}
	.meta {
		color: var(--text-3);
		font-size: 14.5px;
	}
	.title {
		margin: 0;
		color: var(--text);
		font-size: clamp(21px, 1.7vw, 25px);
		font-weight: 500;
		line-height: 1.22;
		letter-spacing: -0.015em;
		text-wrap: balance;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		transition: text-decoration-color 0.2s ease;
	}
	a:hover .title {
		text-decoration-color: rgb(255 244 230 / 0.6);
	}
	.line {
		color: var(--text-2);
		font-size: 16px;
		line-height: 1.5;
		text-wrap: pretty;
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 6px;
		border-radius: 2px;
	}
	/* Above the row, at its right end, in the room the list leaves above it. */
	.steps {
		position: absolute;
		top: -60px;
		right: var(--gutter);
		display: flex;
		gap: 8px;
	}
	button {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		padding: 0;
		border: 1px solid var(--line);
		border-radius: 50%;
		background: none;
		color: var(--text);
		cursor: pointer;
		transition:
			border-color 0.2s ease,
			opacity 0.2s ease;
	}
	button:hover:not(:disabled) {
		border-color: rgb(255 244 230 / 0.5);
	}
	button:disabled {
		opacity: 0.3;
		cursor: default;
	}
	button:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 3px;
	}
	svg {
		width: 16px;
		height: 16px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	@media (max-width: 699.98px) {
		.rail {
			--d: 24px;
		}
		.track {
			grid-auto-columns: 76vw;
			gap: 28px;
		}
		.steps {
			display: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.title,
		button {
			transition: none;
		}
	}
</style>
