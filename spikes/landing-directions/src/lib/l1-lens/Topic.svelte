<script lang="ts">
	// One research theme: a pinned photo scene with its own reading. The text column states the
	// theme in two lines (the second arrives halfway through the pin), names the reading and
	// links the theme's most recent paper.
	import type { Snippet } from 'svelte';
	import Stage from './Stage.svelte';
	import { smooth } from './geom.js';
	import type { SceneConfig, View } from './types.js';
	import type { Paper } from '#lib/content.js';

	let {
		id,
		index,
		title,
		lines,
		reading,
		credit,
		paper,
		side,
		config,
		overlay,
		reduced = false,
		alt,
		scrim = 'side'
	}: {
		id: string;
		index: string;
		title: string;
		lines: [string, string];
		reading: { name: string; how: string };
		credit: string;
		paper?: Paper;
		side: 'left' | 'right';
		config: SceneConfig;
		overlay: Snippet<[View]>;
		reduced?: boolean;
		alt: string;
		/** side: a gradient under the text column; ends: top and bottom only, the middle stays clear */
		scrim?: 'side' | 'ends';
	} = $props();

	let T = $state(-1);
	const textIn = $derived(reduced ? 1 : smooth(-0.62, -0.12, T));
	const textOut = $derived(reduced ? 0 : smooth(0.72, 1.0, T));
	const first = $derived(reduced ? 1 : 1 - smooth(0.3, 0.38, T));
	const second = $derived(reduced ? 1 : smooth(0.39, 0.48, T));
</script>

<section {id} class="topic {side} scrim-{scrim}" class:reduced aria-labelledby="{id}-title">
	<div class="pin">
		<Stage {config} {reduced} label={alt} {overlay} bind:t={T} />
		<div class="scrim" aria-hidden="true"></div>
		<div class="copy" style:opacity={textIn * (1 - textOut)} style:translate="0 {(1 - textIn) * 18 - textOut * 18}px">
			<p class="eyebrow"><span>{index}</span> Research</p>
			<h2 id="{id}-title">{title}</h2>
			<div class="lines">
				<p class="line" style:opacity={first} style:translate="0 {(first - 1) * 10}px" aria-hidden={!reduced && second > 0.5}>
					{lines[0]}
				</p>
				<p class="line" style:opacity={second} style:translate="0 {(1 - second) * 10}px">{lines[1]}</p>
			</div>
			<dl class="reading">
				<dt>Reading</dt>
				<dd><span class="name">{reading.name}</span> {reading.how}</dd>
			</dl>
			{#if paper}
				<a class="paper" href={paper.doi ? `https://doi.org/${paper.doi}` : '#publications'}>
					<span class="k">Recent paper · {paper.year}</span>
					<span class="t">{paper.title}</span>
					<span class="v">{paper.venue}</span>
				</a>
			{/if}
		</div>
		<p class="credit">{credit}</p>
	</div>
</section>

<style>
	.topic {
		position: relative;
		height: 165svh;
		background: var(--stage);
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.scrim {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.left .scrim {
		background: linear-gradient(to right, rgba(9, 10, 11, 0.9) 0%, rgba(9, 10, 11, 0.78) 28%, rgba(9, 10, 11, 0) 48%);
	}
	.right .scrim {
		background: linear-gradient(to left, rgba(9, 10, 11, 0.9) 0%, rgba(9, 10, 11, 0.78) 28%, rgba(9, 10, 11, 0) 48%);
	}
	.scrim-ends .scrim {
		background:
			linear-gradient(to bottom, rgba(9, 10, 11, 0.82) 0%, rgba(9, 10, 11, 0.5) 30%, rgba(9, 10, 11, 0) 42%),
			linear-gradient(to top, rgba(9, 10, 11, 0.9) 0%, rgba(9, 10, 11, 0.6) 18%, rgba(9, 10, 11, 0) 30%);
	}
	.copy {
		position: absolute;
		top: 0;
		bottom: 0;
		width: min(400px, 30vw);
		display: flex;
		flex-direction: column;
		padding: 124px 0 56px;
		color: var(--text);
		pointer-events: none;
	}
	.copy a {
		pointer-events: auto;
	}
	.left .copy {
		left: var(--gutter);
	}
	.right .copy {
		right: var(--gutter);
	}
	.eyebrow {
		margin: 0 0 20px;
		font: 400 12px/1.4 var(--mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.eyebrow span {
		color: var(--text);
		margin-right: 10px;
	}
	h2 {
		margin: 0;
		font: 300 34px/1.18 var(--sans);
		letter-spacing: -0.028em;
		text-wrap: balance;
	}
	.lines {
		display: grid;
		margin-top: 24px;
	}
	.line {
		grid-area: 1 / 1;
		margin: 0;
		font: 300 18px/1.5 var(--sans);
		letter-spacing: -0.01em;
		color: var(--text-2);
	}
	.reading {
		margin: auto 0 0;
		padding-top: 16px;
		border-top: 1px solid var(--rule);
		display: grid;
		grid-template-columns: 76px 1fr;
		gap: 0 12px;
		font: 400 12px/1.55 var(--mono);
		color: var(--muted);
	}
	.reading dt {
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.reading dd {
		margin: 0;
	}
	.reading .name {
		color: var(--text);
	}
	.paper {
		display: grid;
		gap: 4px;
		margin-top: 20px;
		color: var(--text);
		text-decoration: none;
	}
	.paper .k {
		font: 400 11.5px/1.4 var(--mono);
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.paper .t {
		font: 300 16px/1.4 var(--sans);
		text-decoration: underline;
		text-decoration-color: rgba(236, 235, 230, 0.35);
		text-underline-offset: 3px;
	}
	.paper:hover .t {
		text-decoration-color: currentColor;
	}
	.paper .v {
		font: 400 12px/1.4 var(--mono);
		color: var(--muted);
	}
	.paper:focus-visible {
		outline: 1px solid var(--text);
		outline-offset: 6px;
	}
	.credit {
		position: absolute;
		bottom: 12px;
		margin: 0;
		font: 400 10.5px/1.2 var(--mono);
		color: rgba(236, 235, 230, 0.7);
		text-shadow: 0 1px 6px rgba(0, 0, 0, 0.6);
	}
	.left .credit {
		right: var(--gutter);
	}
	.right .credit {
		left: calc(var(--gutter) + 200px);
	}

	@media (max-width: 720px) {
		.left .scrim,
		.right .scrim {
			background: linear-gradient(
				to top,
				rgba(9, 10, 11, 0.94) 0%,
				rgba(9, 10, 11, 0.86) 34%,
				rgba(9, 10, 11, 0.3) 52%,
				rgba(9, 10, 11, 0) 62%
			);
		}
		.copy {
			top: auto;
			left: var(--gutter) !important;
			right: var(--gutter) !important;
			width: auto;
			padding: 0 0 40px;
		}
		h2 {
			font-size: 25px;
		}
		.lines {
			margin-top: 12px;
		}
		.line {
			font-size: 15.5px;
		}
		.reading {
			margin-top: 18px;
			padding-top: 12px;
			grid-template-columns: 64px 1fr;
			font-size: 11px;
		}
		.paper {
			margin-top: 12px;
		}
		.paper .v {
			display: none;
		}
		.paper .t {
			font-size: 14px;
			display: -webkit-box;
			-webkit-line-clamp: 2;
			line-clamp: 2;
			-webkit-box-orient: vertical;
			overflow: hidden;
		}
		.credit,
		.left .credit,
		.right .credit {
			top: 66px;
			bottom: auto;
			right: var(--gutter);
			left: auto;
			font-size: 9.5px;
		}
	}

	.topic.reduced {
		height: auto;
	}
	.topic.reduced .pin {
		position: relative;
	}
	.topic.reduced .line {
		grid-area: auto;
		margin-bottom: 10px;
	}
</style>
