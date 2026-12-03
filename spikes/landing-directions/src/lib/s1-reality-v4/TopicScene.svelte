<script lang="ts">
	// One research theme as a pinned scene: the photo stands as dots, then the dots leave for the
	// theme's figure and the clean lines draw in. Text sits on the other side (below on phones):
	// the scene caption gives way to what the figure shows. Reduced motion: not pinned, the
	// finished figure and the text, read in order.
	import { onMount } from 'svelte';
	import DotScene from './DotScene.svelte';
	import type { FigureBuilder } from './types.js';
	import type { Paper } from '#lib/content.js';

	let {
		id,
		index,
		title,
		line,
		figureLine,
		scene,
		credit,
		photo,
		builder,
		side,
		paper,
		reduced,
		seed
	}: {
		id: string;
		index: string;
		title: string;
		line: string;
		figureLine: string;
		scene: string;
		credit: string;
		photo: [string, string];
		builder: FigureBuilder;
		/** where the photo sits on desktop */
		side: 'left' | 'right';
		paper?: Paper;
		reduced: boolean;
		seed: number;
	} = $props();

	let section: HTMLElement;
	let progress = $state(0);
	let enter = $state(0);
	const figured = $derived(reduced || progress > 0.4);

	onMount(() => {
		let raf = 0;
		const read = () => {
			raf = 0;
			const r = section.getBoundingClientRect();
			const vh = window.innerHeight || 1;
			const span = Math.max(1, r.height - vh);
			progress = Math.min(1, Math.max(0, -r.top / span));
			enter = Math.min(1, Math.max(0, (vh - r.top) / vh));
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(read);
		};
		read();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
		};
	});
</script>

<section class="topic photo-{side}" class:reduced {id} aria-labelledby="{id}-title" bind:this={section}>
	<div class="stage">
		<DotScene {builder} {photo} still={photo[1]} alt={scene} {progress} {enter} {reduced} {seed} />
		<div class="copy">
			<p class="index"><span>({index})</span> Research</p>
			<h2 id="{id}-title">{title}</h2>
			<div class="lines">
				<p class="line" class:off={figured}>{line}</p>
				<p class="line fig" class:on={figured}>{figureLine}</p>
			</div>
			<p class="scene-cap" class:off={figured}>
				<span class="k">Scene</span>
				{scene}
			</p>
			{#if paper}
				<div class="paper">
					<p class="k">Recent paper</p>
					<p class="ptitle">
						{#if paper.doi}
							<a href="https://doi.org/{paper.doi}" rel="noopener" target="_blank">{paper.title}</a>
						{:else}
							{paper.title}
						{/if}
					</p>
					<p class="venue">{paper.venue} · {paper.year}</p>
				</div>
			{/if}
		</div>
		<p class="credit">{credit}</p>
	</div>
</section>

<style>
	.topic {
		position: relative;
		height: 290svh;
		background: var(--cream);
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.copy {
		position: absolute;
		top: 100px;
		bottom: 64px;
		width: min(400px, calc(40vw - 120px));
		display: flex;
		flex-direction: column;
		z-index: 2;
		pointer-events: none;
	}
	.copy a {
		pointer-events: auto;
	}
	.photo-right .copy {
		left: max(40px, 4vw);
	}
	.photo-left .copy {
		right: max(40px, 4vw);
	}
	.index {
		margin: 0 0 22px;
		font: 400 12px/1.4 var(--mono);
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.index span {
		color: var(--ochre-text);
		margin-right: 6px;
	}
	h2 {
		margin: 0 0 28px;
		font: 500 38px/1.04 var(--display);
		letter-spacing: -0.025em;
		color: var(--ink);
		text-wrap: balance;
	}
	.lines {
		display: grid;
	}
	.line {
		grid-area: 1 / 1;
		margin: 0;
		font: 400 18px/27px var(--display);
		color: #3b3933;
		max-width: 34ch;
		transition:
			opacity 0.6s var(--ease),
			transform 0.8s var(--ease),
			filter 0.6s var(--ease);
	}
	.line.off {
		opacity: 0;
		transform: translateY(-12px);
		filter: blur(4px);
	}
	.line.fig {
		opacity: 0;
		transform: translateY(14px);
		filter: blur(4px);
	}
	.line.fig.on {
		opacity: 1;
		transform: none;
		filter: none;
	}
	.scene-cap {
		margin: 20px 0 0;
		font: 400 12px/1.5 var(--mono);
		color: var(--muted);
		transition: opacity 0.5s var(--ease);
	}
	.scene-cap.off {
		opacity: 0;
	}
	.k {
		color: var(--ochre-text);
		margin-right: 6px;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	.paper {
		margin-top: auto;
		padding-top: 18px;
		border-top: 1px solid var(--rule);
		max-width: 36ch;
	}
	.paper .k {
		margin: 0 0 8px;
		font: 400 11px/1.4 var(--mono);
	}
	.ptitle {
		margin: 0 0 6px;
		font: 400 15px/22px var(--display);
		color: var(--ink);
	}
	.ptitle a {
		color: inherit;
		text-decoration: underline;
		text-decoration-color: var(--rule);
		text-underline-offset: 3px;
		transition: text-decoration-color 0.3s;
	}
	.ptitle a:hover {
		text-decoration-color: var(--ink);
	}
	.ptitle a:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 3px;
	}
	.venue {
		margin: 0;
		font: 400 12px/1.5 var(--mono);
		color: var(--muted);
	}
	.credit {
		position: absolute;
		bottom: 22px;
		margin: 0;
		font: 400 10.5px/1.3 var(--mono);
		color: var(--muted);
		z-index: 2;
	}
	.credit {
		right: max(40px, 4vw);
	}

	@media (max-width: 1100px) and (min-width: 760px) {
		h2 {
			font-size: 30px;
		}
		.line {
			font-size: 16px;
			line-height: 24px;
		}
	}

	/* phones: photo on top, text below */
	@media (max-width: 759px) {
		.topic {
			height: 270svh;
		}
		.copy {
			top: auto;
			bottom: 40px;
			left: 16px !important;
			right: 16px !important;
			width: auto;
			display: block;
		}
		.index {
			margin-bottom: 10px;
			font-size: 11px;
		}
		h2 {
			font-size: 24px;
			line-height: 1.08;
			margin-bottom: 12px;
		}
		.line {
			font-size: 15px;
			line-height: 22px;
		}
		.scene-cap {
			display: none;
		}
		.paper {
			display: none;
		}
		.credit {
			right: 16px;
			bottom: 14px;
			font-size: 9.5px;
		}
	}

	/* reduced motion: not pinned, everything in its final state */
	.reduced {
		height: auto;
	}
	.reduced .stage {
		position: relative;
		height: 100svh;
		min-height: 640px;
	}
	.reduced .line,
	.reduced .scene-cap {
		transition: none;
	}
	.reduced .scene-cap.off {
		opacity: 1;
	}
	@media (max-width: 759px) {
		.reduced .stage {
			min-height: 720px;
		}
	}
</style>
