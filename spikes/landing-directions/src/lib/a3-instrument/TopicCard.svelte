<script lang="ts">
	// One research chapter: a readout panel that holds still while the stage behind it draws the
	// chapter's instrument scene. Two screens of scroll; the panel alternates sides.
	import type { Paper } from '#lib/content.js';
	import type { Snapshot } from './stage.js';
	import Still from './Still.svelte';

	let {
		id,
		scene,
		index,
		title,
		line,
		rows,
		paper,
		side,
		reduced,
		snap
	}: {
		id: string;
		scene: number;
		index: string;
		title: string;
		line: string;
		rows: [string, string][];
		paper?: Paper;
		side: 'left' | 'right';
		reduced: boolean;
		snap?: Snapshot | null;
	} = $props();
</script>

<section {id} class="topic side-{side}" class:reduced data-scene={scene} aria-labelledby="{id}-title">
	<div class="card">
		<p class="eyebrow"><span class="num">{index}</span><span class="of">/ 04</span><span class="kind">Research</span></p>
		<h2 id="{id}-title">{title}</h2>
		<p class="line">{line}</p>
		<dl class="readout">
			{#each rows as [k, v] (k)}
				<div class="row"><dt>{k}</dt><dd>{v}</dd></div>
			{/each}
		</dl>
		<p class="ill">Values in the drawing are illustrative</p>
		{#if paper}
			<a class="paper" href={paper.doi ? `https://doi.org/${paper.doi}` : '#publications'}>
				<span class="pk">Recent paper</span>
				<span class="pt">{paper.title}</span>
				<span class="pv">{paper.venue} · {paper.year}</span>
			</a>
		{/if}
		{#if reduced}
			<Still {snap} alt="Line drawing for {title}" />
		{/if}
	</div>
</section>

<style>
	.topic {
		position: relative;
		height: 180svh;
		box-sizing: border-box;
		max-width: 1546px;
		margin: 0 auto;
		padding: 0 64px;
		display: flex;
		align-items: flex-start;
		pointer-events: none;
	}
	.side-right {
		justify-content: flex-end;
	}
	.card {
		position: sticky;
		top: calc(65px + 13svh);
		width: 392px;
		box-sizing: border-box;
		padding: 24px 24px 20px;
		background: rgba(5, 8, 11, 0.62);
		border: 1px solid var(--a-rule);
		border-radius: 7px;
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
		pointer-events: auto;
	}
	.eyebrow {
		display: flex;
		align-items: baseline;
		gap: 8px;
		margin: 0 0 18px;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		text-transform: uppercase;
	}
	.num {
		color: var(--a-heat);
	}
	.of {
		color: var(--a-muted);
	}
	.kind {
		margin-left: auto;
		color: var(--a-muted);
	}
	h2 {
		margin: 0;
		font: 400 28px/34px var(--a-sans);
		color: var(--a-text);
		text-wrap: balance;
	}
	.line {
		margin: 14px 0 0;
		font: 400 16px/24px var(--a-sans);
		color: var(--a-secondary);
	}
	.readout {
		margin: 20px 0 0;
		border-top: 1px solid var(--a-rule);
	}
	.row {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding: 7px 0;
		border-bottom: 1px solid var(--a-rule);
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
	}
	dt {
		color: var(--a-muted);
		text-transform: uppercase;
	}
	dd {
		margin: 0;
		color: var(--a-text);
		font-variant-numeric: tabular-nums;
	}
	.ill {
		margin: 8px 0 0;
		font: 400 11px/16px var(--a-mono);
		letter-spacing: 0.03em;
		color: var(--a-muted);
	}
	.paper {
		display: grid;
		gap: 4px;
		margin-top: 20px;
		padding-top: 14px;
		border-top: 1px solid var(--a-rule);
		text-decoration: none;
	}
	.pk {
		font: 400 11px/16px var(--a-mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--a-heat);
	}
	.pt {
		font: 400 14px/20px var(--a-sans);
		color: var(--a-text);
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.paper:hover .pt {
		text-decoration: underline;
		text-underline-offset: 3px;
		text-decoration-color: var(--a-muted);
	}
	.pv {
		font: 400 12px/18px var(--a-mono);
		color: var(--a-muted);
	}

	.reduced {
		height: auto;
		padding-top: 64px;
		padding-bottom: 64px;
		display: block;
	}
	.reduced .card {
		position: static;
		width: auto;
		max-width: 1100px;
		margin: 0 auto;
		background: none;
		border: 0;
		padding: 0;
		backdrop-filter: none;
		-webkit-backdrop-filter: none;
	}
	.reduced .card > :not(:global(figure)) {
		max-width: 560px;
	}

	@media (max-width: 719px) {
		.topic {
			padding: 0 16px;
			justify-content: center;
			height: 180svh;
		}
		.card {
			top: 50svh;
			width: 100%;
			max-width: 420px;
			padding: 16px 16px 14px;
			background: rgba(5, 8, 11, 0.78);
		}
		.eyebrow {
			margin-bottom: 10px;
		}
		h2 {
			font-size: 22px;
			line-height: 28px;
		}
		.line {
			margin-top: 8px;
			font-size: 15px;
			line-height: 22px;
		}
		.readout {
			margin-top: 12px;
		}
		.row {
			padding: 4px 0;
		}
		.row:nth-child(n + 3) {
			display: none;
		}
		.ill {
			display: none;
		}
		.paper {
			margin-top: 10px;
			padding-top: 10px;
		}
		.pt {
			font-size: 13px;
			line-height: 18px;
		}
		.reduced .row:nth-child(n + 3),
		.reduced .ill {
			display: flex;
		}
	}
</style>
