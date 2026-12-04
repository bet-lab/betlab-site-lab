<script lang="ts">
	// Software. Every card is gathered from dots (DotCard); the four software packages are the real
	// ones from content.ts, linking to their docs. The project cards (invented titles, placeholders)
	// were taken off the screen until there is public project material; `#projects` anchors this section.
	import DotCard from './DotCard.svelte';
	import { software } from '#lib/content.js';

	let { reduced }: { reduced: boolean } = $props();

</script>

<section class="work" id="projects" aria-labelledby="s1-projects">
	<div class="wrap">
		<header class="head" id="software">
			<p class="eyebrow"><span>(06)</span> Software</p>
			<h2 id="s1-projects">Where the figures go to work.</h2>
			<p class="lede">Open-source tools from the lab, each with its own documentation.</p>
		</header>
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
	.software {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 20px;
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
		.software {
			grid-template-columns: repeat(2, 1fr);
		}
	}
	@media (max-width: 640px) {
		.work {
			padding: 104px 16px 88px;
		}
		.head {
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
