<script lang="ts">
	// Projects and software. The four open-source packages share one wide scene (a plant control
	// desk) split into four columns; the lens settles on the column you point at, or walks across
	// them as you scroll. Projects are not public yet: their rows are marked placeholder.
	import Stage from './Stage.svelte';
	import Overlay from './Overlay.svelte';
	import { photos } from './scenes.js';
	import { smooth } from './geom.js';
	import type { SceneConfig } from './types.js';
	import { software } from '#lib/content.js';

	let { reduced = false }: { reduced?: boolean } = $props();

	const hover = { i: -1 };
	let T = $state(-1);
	let active = $state(-1);

	const config: SceneConfig = {
		photo: photos.panel,
		mode: 'structure',
		focus: { u: 0.5, v: 0.45 },
		focusMobile: { u: 0.38, v: 0.5 },
		still: 0.2,
		plan: (t, ctx) => {
			const n = software.length;
			// scroll walks the lens across the columns; pointing at one holds it there
			const walk = Math.min(n - 1, Math.max(0, (t + 0.35) * 3.2));
			const i = hover.i >= 0 ? hover.i : walk;
			const f = (i + 0.5) / n;
			return [
				{
					u: ctx.mobile ? 0.38 + Math.sin(t * 2 + i) * 0.04 : f,
					v: ctx.mobile ? f : 0.42,
					r: ctx.mobile ? 74 : 132,
					open: smooth(-0.6, -0.25, t) * (1 - smooth(1.1, 1.4, t))
				}
			];
		}
	};

	const at = $derived(reduced ? 0 : Math.round(Math.min(software.length - 1, Math.max(0, (T + 0.35) * 3.2))));
	const lit = $derived(active >= 0 ? active : at);
</script>

<section id="projects" class="work" aria-labelledby="l1-work">
	<div class="head">
		<p class="eyebrow"><span>06</span> Projects &amp; software</p>
		<h2 id="l1-work">We publish the tools behind the readings, so others can run them.</h2>
	</div>

	<div id="software" class="strip">
		<Stage {config} {reduced} label={photos.panel.alt} bind:t={T}>
			{#snippet overlay(v)}<Overlay view={v} reticle={-1} />{/snippet}
		</Stage>
		<div class="shade" aria-hidden="true"></div>
		<p class="strip-k">Open-source software</p>
		<ul class="cols">
			{#each software as name, i (name)}
				<li class:lit={lit === i}>
					<a
						href="https://bet-lab.github.io/{name}/"
						onpointerenter={() => {
							hover.i = i;
							active = i;
						}}
						onpointerleave={() => {
							hover.i = -1;
							active = -1;
						}}
						onfocus={() => {
							hover.i = i;
							active = i;
						}}
						onblur={() => {
							hover.i = -1;
							active = -1;
						}}
					>
						<span class="n">{String(i + 1).padStart(2, '0')}</span>
						<span class="name">{name}</span>
						<span class="docs">Docs <span aria-hidden="true">→</span></span>
					</a>
				</li>
			{/each}
		</ul>
		<p class="credit">Temporary stock · D. Ponomarev, Pexels</p>
	</div>

	<div class="projects">
		<p class="k">Projects</p>
		<ol>
			{#each [1, 2, 3] as n (n)}
				<li>
					<span class="pn">P{n}</span>
					<span class="pt">Project title</span>
					<span class="pm">partner · years</span>
					<span class="ph">placeholder</span>
				</li>
			{/each}
		</ol>
	</div>
</section>

<style>
	.work {
		position: relative;
		background: var(--stage);
		color: var(--text);
		padding: 140px var(--gutter) 120px;
	}
	.eyebrow {
		margin: 0 0 22px;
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
		max-width: 760px;
		font: 300 40px/1.15 var(--sans);
		letter-spacing: -0.032em;
		text-wrap: balance;
	}
	.strip {
		position: relative;
		margin-top: 64px;
		height: min(62svh, 600px);
		overflow: hidden;
		scroll-margin-top: 96px;
	}
	.shade {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: linear-gradient(to top, rgba(9, 10, 11, 0.8) 0%, rgba(9, 10, 11, 0.2) 34%, rgba(9, 10, 11, 0) 50%);
	}
	.strip-k {
		position: absolute;
		left: 20px;
		top: 18px;
		margin: 0;
		font: 400 11.5px/1 var(--mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: rgba(236, 235, 230, 0.9);
		text-shadow: 0 1px 8px rgba(0, 0, 0, 0.6);
	}
	.cols {
		position: absolute;
		inset: 0;
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
	}
	.cols li {
		position: relative;
		border-left: 1px solid rgba(236, 235, 230, 0.22);
	}
	.cols li:first-child {
		border-left: 0;
	}
	.cols a {
		position: absolute;
		inset: 0;
		display: grid;
		align-content: end;
		grid-template-columns: 28px 1fr auto;
		align-items: baseline;
		padding: 0 20px 22px;
		color: var(--text);
		text-decoration: none;
	}
	.cols a:focus-visible {
		outline: 1px solid var(--text);
		outline-offset: -6px;
	}
	.n {
		font: 400 11.5px/1 var(--mono);
		color: rgba(236, 235, 230, 0.75);
	}
	.name {
		font: 300 22px/1.2 var(--sans);
		letter-spacing: -0.02em;
		overflow-wrap: anywhere;
	}
	.docs {
		font: 400 12px/1 var(--mono);
		color: rgba(236, 235, 230, 0.75);
		opacity: 0.6;
		transition: opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.lit .docs {
		opacity: 1;
	}
	.credit {
		position: absolute;
		right: 14px;
		top: 18px;
		margin: 0;
		font: 400 10px/1 var(--mono);
		color: rgba(236, 235, 230, 0.7);
	}
	.projects {
		display: grid;
		grid-template-columns: repeat(12, 1fr);
		column-gap: 16px;
		margin-top: 64px;
	}
	.projects .k {
		grid-column: 1 / span 3;
		margin: 0;
		padding-top: 14px;
		font: 400 12px/1.4 var(--mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.projects ol {
		grid-column: 4 / -1;
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--rule);
	}
	.projects li {
		display: grid;
		grid-template-columns: 56px 1fr 1fr auto;
		align-items: baseline;
		padding: 14px 0;
		border-bottom: 1px solid var(--rule);
	}
	.pn,
	.pm,
	.ph {
		font: 400 12px/1.4 var(--mono);
		color: var(--muted);
	}
	.pt {
		font: 300 19px/1.3 var(--sans);
		color: rgba(236, 235, 230, 0.62);
	}
	.ph {
		letter-spacing: 0.04em;
	}
	@media (max-width: 720px) {
		.work {
			padding: 100px var(--gutter) 80px;
		}
		h2 {
			font-size: 27px;
		}
		.strip {
			margin-top: 40px;
			height: 520px;
		}
		.cols {
			grid-template-columns: 1fr;
			grid-template-rows: repeat(4, 1fr);
		}
		.cols li {
			border-left: 0;
			border-top: 1px solid rgba(236, 235, 230, 0.22);
		}
		.cols li:first-child {
			border-top: 0;
		}
		.cols a {
			padding: 0 14px 12px;
			grid-template-columns: 24px 1fr auto;
		}
		.name {
			font-size: 18px;
		}
		.shade {
			background: linear-gradient(to right, rgba(9, 10, 11, 0.55), rgba(9, 10, 11, 0.1) 70%);
		}
		.projects {
			display: block;
			margin-top: 48px;
		}
		.projects .k {
			padding: 0 0 12px;
		}
		.projects li {
			grid-template-columns: 34px 1fr auto;
		}
		.pm {
			display: none;
		}
		.pt {
			font-size: 16px;
		}
	}
</style>
