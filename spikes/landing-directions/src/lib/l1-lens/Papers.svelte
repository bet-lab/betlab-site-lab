<script lang="ts">
	// Recent papers, on the one light chapter. The round window on the left shows the theme of
	// the paper nearest the middle of the screen (or the one pointed at), read that theme's way.
	import { onMount } from 'svelte';
	import PaperLens from './PaperLens.svelte';
	import type { SceneConfig } from './types.js';
	import { papers, topics, type TopicId } from '#lib/content.js';

	let {
		scenes,
		readings,
		reduced = false
	}: { scenes: Record<TopicId, SceneConfig>; readings: Record<TopicId, string>; reduced?: boolean } = $props();

	let list: HTMLOListElement;
	let near = $state(0);
	let pointed = $state(-1);
	const active = $derived(pointed >= 0 ? pointed : near);
	const topicOf = (id: TopicId) => topics.find((t) => t.id === id)!;
	const short: Record<TopicId, string> = {
		network: 'Networks',
		probabilistic: 'Uncertainty',
		ml: 'Machine learning',
		exergy: 'Exergy'
	};

	onMount(() => {
		let raf = 0;
		const read = () => {
			raf = 0;
			const mid = window.innerHeight * 0.5;
			let best = 0;
			let bd = Infinity;
			list.querySelectorAll('li').forEach((li, i) => {
				const r = li.getBoundingClientRect();
				const d = Math.abs(r.top + r.height / 2 - mid);
				if (d < bd) {
					bd = d;
					best = i;
				}
			});
			near = best;
		};
		const on = () => {
			if (!raf) raf = requestAnimationFrame(read);
		};
		read();
		window.addEventListener('scroll', on, { passive: true });
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('scroll', on);
		};
	});
</script>

<section id="publications" class="papers" aria-labelledby="l1-papers">
	<div class="side">
		<div class="sticky">
			<p class="eyebrow"><span>07</span> Publications</p>
			<h2 id="l1-papers">Recent papers</h2>
			<div class="win">
				<PaperLens topic={papers[active].topic} {scenes} {reduced} />
				<svg class="ring" viewBox="0 0 100 100" aria-hidden="true">
					<circle cx="50" cy="50" r="49.6" />
					<path d="M50 -3v4M50 99v4M-3 50h4M99 50h4" />
				</svg>
			</div>
			<p class="cap">
				<span class="t">{topicOf(papers[active].topic).en}</span>
				<span class="r">{readings[papers[active].topic]}</span>
			</p>
		</div>
	</div>
	<ol class="list" bind:this={list}>
		{#each papers as p, i (p.title)}
			<li class:on={i === active}>
				<a
					href={p.doi ? `https://doi.org/${p.doi}` : `#${p.topic}`}
					onpointerenter={() => (pointed = i)}
					onpointerleave={() => (pointed = -1)}
					onfocus={() => (pointed = i)}
					onblur={() => (pointed = -1)}
				>
					<span class="y">{p.year}</span>
					<span class="title">{p.title}</span>
					<span class="meta"><span class="venue">{p.venue}</span><span class="tp">{short[p.topic]}</span></span>
				</a>
			</li>
		{/each}
	</ol>
</section>

<style>
	.papers {
		position: relative;
		display: grid;
		grid-template-columns: repeat(12, 1fr);
		column-gap: 16px;
		padding: 140px var(--gutter) 140px;
		background: var(--paper);
		color: var(--ink);
	}
	.side {
		grid-column: 1 / span 4;
	}
	.sticky {
		position: sticky;
		top: 110px;
	}
	.eyebrow {
		margin: 0 0 22px;
		font: 400 12px/1.4 var(--mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--ink-2);
	}
	.eyebrow span {
		color: var(--ink);
		margin-right: 10px;
	}
	h2 {
		margin: 0 0 40px;
		font: 300 40px/1.15 var(--sans);
		letter-spacing: -0.032em;
	}
	.win {
		position: relative;
		width: min(100%, 340px);
	}
	.ring {
		position: absolute;
		inset: -10px;
		width: calc(100% + 20px);
		height: calc(100% + 20px);
		overflow: visible;
		pointer-events: none;
	}
	.ring circle {
		fill: none;
		stroke: rgba(18, 19, 20, 0.35);
		stroke-width: 0.3;
		vector-effect: non-scaling-stroke;
	}
	.ring path {
		stroke: rgba(18, 19, 20, 0.6);
		vector-effect: non-scaling-stroke;
		stroke-width: 1;
	}
	.cap {
		display: grid;
		gap: 4px;
		margin: 28px 0 0;
		max-width: 340px;
	}
	.cap .t {
		font: 300 17px/1.35 var(--sans);
	}
	.cap .r {
		font: 400 11.5px/1.5 var(--mono);
		color: var(--ink-2);
	}
	.list {
		grid-column: 6 / -1;
		list-style: none;
		margin: 62px 0 0;
		padding: 0;
		border-top: 1px solid var(--ink-rule);
	}
	.list li {
		border-bottom: 1px solid var(--ink-rule);
	}
	.list a {
		display: grid;
		grid-template-columns: 72px 1fr;
		gap: 6px 0;
		padding: 22px 0 24px;
		color: var(--ink);
		text-decoration: none;
		transition: color 0.3s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.list li:not(.on) a {
		color: rgba(18, 19, 20, 0.66);
	}
	.list a:focus-visible {
		outline: 1px solid var(--ink);
		outline-offset: 4px;
	}
	.y {
		font: 400 12px/1.9 var(--mono);
	}
	.title {
		font: 300 21px/1.32 var(--sans);
		letter-spacing: -0.014em;
	}
	.on .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 4px;
		text-decoration-color: rgba(18, 19, 20, 0.4);
	}
	.meta {
		grid-column: 2;
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 4px 16px;
		font: 400 12px/1.5 var(--mono);
		color: var(--ink-2);
	}
	.tp {
		letter-spacing: 0.03em;
	}
	@media (max-width: 960px) {
		.papers {
			display: block;
			padding: 100px var(--gutter) 90px;
		}
		.sticky {
			position: static;
			display: grid;
			grid-template-columns: 1fr 120px;
			column-gap: 20px;
			align-items: end;
		}
		.eyebrow,
		h2 {
			grid-column: 1;
		}
		h2 {
			margin: 0;
			font-size: 30px;
		}
		.win {
			grid-column: 2;
			grid-row: 1 / span 2;
			width: 120px;
		}
		.cap {
			grid-column: 1 / -1;
			margin-top: 18px;
		}
		.list {
			margin-top: 28px;
		}
		.list a {
			grid-template-columns: 52px 1fr;
			padding: 16px 0 18px;
		}
		.title {
			font-size: 17px;
		}
		.meta {
			font-size: 11px;
		}
	}
</style>
