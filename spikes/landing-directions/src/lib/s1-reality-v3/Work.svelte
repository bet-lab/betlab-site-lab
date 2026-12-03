<script lang="ts">
	// Projects and software. Every card is gathered from dots (DotCard): the projects are
	// placeholders until there is public material; the four software packages are the real ones
	// from content.ts, linking to their docs.
	import DotCard, { type Motif } from './DotCard.svelte';
	import { software } from '#lib/content.js';

	let { reduced }: { reduced: boolean } = $props();

	const projects: { title: string; topic: string; motif: Motif }[] = [
		{ title: 'A heat-pump network for a mixed-use block', topic: 'Renewable energy networks', motif: 'grid' },
		{ title: 'Forecasting a campus with honest error bars', topic: 'Probabilistic forecasting', motif: 'fan' },
		{ title: 'Controllers that learn from one building to the next', topic: 'ML forecasting and control', motif: 'loop' }
	];
</script>

<section class="work" id="projects" aria-labelledby="s1-projects">
	<div class="wrap">
		<header class="head">
			<p class="eyebrow"><span>(06)</span> Projects</p>
			<h2 id="s1-projects">Where the figures go to work.</h2>
			<p class="lede">Project pages are being written. The cards below hold their place.</p>
		</header>
		<ul class="projects">
			{#each projects as p, i (p.title)}
				<li>
					<DotCard motif={p.motif} seed={i + 3} delay={i * 140} {reduced} tone={i === 1 ? 'ochre' : 'ink'}>
						<div class="pbody">
							<p class="tag"><span class="ph">placeholder</span> {p.topic}</p>
							<h3>{p.title}</h3>
							<p class="more">Project page coming</p>
						</div>
					</DotCard>
				</li>
			{/each}
		</ul>

		<div class="sw-head" id="software">
			<p class="eyebrow"><span>(07)</span> Software</p>
			<p class="lede">Open-source tools from the lab, each with its own documentation.</p>
		</div>
		<ul class="software">
			{#each software as s, i (s)}
				<li>
					<DotCard motif={i === 0 ? 'cycle' : i === 1 ? 'wave' : i === 2 ? 'band' : 'rows'} seed={i + 11} delay={i * 120} {reduced} tone={i % 2 ? 'slate' : 'ink'}>
						<a class="sbody" href="https://bet-lab.github.io/{s}/" rel="noopener">
							<span class="sname">{s}</span>
							<span class="docs">Docs <span aria-hidden="true">↗</span></span>
						</a>
					</DotCard>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.work {
		background: var(--cream);
		padding: 168px 16px 24px;
		border-top: 1px solid var(--rule);
	}
	.wrap {
		max-width: 1296px;
		margin: 0 auto;
		padding: 0 max(0px, calc(4vw - 16px));
	}
	.head {
		display: grid;
		grid-template-columns: 1fr 1fr;
		column-gap: 48px;
		align-items: end;
		margin-bottom: 56px;
	}
	.eyebrow {
		grid-column: 1 / -1;
		margin: 0 0 22px;
		font: 400 12px/1.4 var(--mono);
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.eyebrow span {
		color: var(--ochre-text);
		margin-right: 6px;
	}
	h2 {
		margin: 0;
		font: 500 40px/1.05 var(--display);
		letter-spacing: -0.026em;
		color: var(--ink);
	}
	.lede {
		margin: 0;
		font: 400 16px/24px var(--display);
		color: #4a4740;
		max-width: 40ch;
	}
	.projects,
	.software {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 20px;
	}
	.projects {
		grid-template-columns: repeat(3, 1fr);
	}
	.projects li {
		min-height: 330px;
	}
	.pbody {
		display: flex;
		flex-direction: column;
		height: 100%;
		box-sizing: border-box;
		padding: 132px 24px 22px;
	}
	.tag {
		margin: 0 0 12px;
		font: 400 11.5px/1.4 var(--mono);
		color: var(--muted);
	}
	.ph {
		display: inline-block;
		padding: 2px 7px;
		margin-right: 6px;
		border: 1px solid var(--rule);
		border-radius: 999px;
		color: var(--ochre-text);
	}
	h3 {
		margin: 0;
		font: 500 22px/1.18 var(--display);
		letter-spacing: -0.015em;
		color: var(--ink);
		max-width: 20ch;
	}
	.more {
		margin: auto 0 0;
		font: 400 12px/1 var(--mono);
		color: var(--muted);
	}
	.sw-head {
		display: grid;
		grid-template-columns: 1fr 1fr;
		column-gap: 48px;
		margin: 120px 0 36px;
		padding-top: 28px;
		border-top: 1px solid var(--rule);
	}
	.sw-head .eyebrow {
		grid-column: 1;
		margin: 0;
	}
	.software {
		grid-template-columns: repeat(4, 1fr);
	}
	.software li {
		min-height: 232px;
	}
	.sbody {
		display: flex;
		flex-direction: column;
		height: 100%;
		box-sizing: border-box;
		padding: 126px 22px 20px;
		color: var(--ink);
		text-decoration: none;
		border-radius: 20px;
		transition: background-color 0.35s var(--ease);
	}
	.sbody:hover {
		background: rgba(20, 20, 18, 0.03);
	}
	.sbody:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 3px;
	}
	.sname {
		font: 500 20px/1.15 var(--display);
		letter-spacing: -0.012em;
		word-break: break-word;
	}
	.docs {
		margin-top: auto;
		font: 400 12px/1 var(--mono);
		color: var(--muted);
	}
	@media (max-width: 960px) {
		.projects {
			grid-template-columns: 1fr;
		}
		.projects li {
			min-height: 260px;
		}
		.software {
			grid-template-columns: repeat(2, 1fr);
		}
	}
	@media (max-width: 640px) {
		.work {
			padding: 104px 16px 88px;
		}
		.head,
		.sw-head {
			grid-template-columns: 1fr;
			row-gap: 14px;
		}
		h2 {
			font-size: 29px;
		}
		.software {
			gap: 12px;
		}
		.software li {
			min-height: 196px;
		}
		.sbody {
			padding: 104px 16px 16px;
		}
		.sname {
			font-size: 16px;
		}
	}
</style>
