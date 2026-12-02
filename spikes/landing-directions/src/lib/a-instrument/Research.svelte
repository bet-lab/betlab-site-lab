<script lang="ts">
	// First chapter under the fold: the four research themes as a numbered, ruled row, each with a
	// recent paper from the PI's record (title, venue and year verbatim from content.ts).
	import { topics, papers } from '#lib/content.js';

	const rows = topics.map((t, i) => ({
		...t,
		n: String(i + 1).padStart(2, '0'),
		paper: papers.find((p) => p.topic === t.id)
	}));
</script>

<section id="research" class="band" aria-labelledby="research-title">
	<div class="inner">
		<p class="eyebrow"><span class="mark" aria-hidden="true">+</span>Research</p>
		<h2 id="research-title">
			Four research themes, one question: how energy moves through buildings and the ground.
		</h2>
		<ol class="themes">
			{#each rows as row (row.id)}
				<li>
					<span class="num">{row.n}</span>
					<h3>{row.en}</h3>
					{#if row.paper}
						<p class="kicker">Recent paper</p>
						<p class="paper">
							{#if row.paper.doi}
								<a href="https://doi.org/{row.paper.doi}" rel="external">{row.paper.title}</a>
							{:else}
								{row.paper.title}
							{/if}
						</p>
						<p class="venue">{row.paper.venue} · {row.paper.year}</p>
					{/if}
				</li>
			{/each}
		</ol>
	</div>
</section>

<style>
	.band {
		background: var(--a-band);
		border-top: 1px solid var(--a-rule);
	}
	.inner {
		box-sizing: border-box;
		max-width: 1546px;
		margin: 0 auto;
		padding: 112px 64px 144px;
	}
	.eyebrow {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0 0 16px;
		font: 500 12px/20px var(--a-sans);
		letter-spacing: 0.03em;
		color: var(--a-heat);
	}
	.mark {
		display: inline-grid;
		place-items: center;
		width: 16px;
		height: 16px;
		font: 400 12px/1 var(--a-mono);
		background: rgba(255, 181, 71, 0.12);
		border-radius: 4px;
	}
	h2 {
		max-width: 19em;
		margin: 0;
		font: 400 37px/44px var(--a-sans);
		color: var(--a-text);
		text-wrap: balance;
	}
	.themes {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 20px;
		margin: 80px 0 0;
		padding: 0;
		list-style: none;
	}
	.themes li {
		padding: 0 16px;
		border-left: 1px solid var(--a-rule);
	}
	.num {
		display: block;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		color: var(--a-heat);
	}
	h3 {
		margin: 16px 0 0;
		min-height: 48px;
		font: 500 16px/24px var(--a-sans);
		color: var(--a-text);
	}
	.kicker {
		margin: 32px 0 6px;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		color: var(--a-muted);
		text-transform: uppercase;
	}
	.paper {
		margin: 0;
		font: 400 14px/22px var(--a-sans);
		color: var(--a-secondary);
	}
	.paper a {
		color: inherit;
		text-decoration: none;
		background-image: linear-gradient(rgba(154, 163, 169, 0.35), rgba(154, 163, 169, 0.35));
		background-size: 100% 1px;
		background-position: 0 100%;
		background-repeat: no-repeat;
		transition: color 0.15s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.paper a:hover {
		color: var(--a-text);
	}
	.venue {
		margin: 10px 0 0;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		color: var(--a-muted);
	}
	@media (max-width: 1079px) {
		.themes {
			grid-template-columns: repeat(2, 1fr);
			row-gap: 48px;
		}
	}
	@media (max-width: 719px) {
		.inner {
			padding: 72px 16px 96px;
		}
		h2 {
			font-size: 28px;
			line-height: 36px;
		}
		.themes {
			grid-template-columns: 1fr;
			row-gap: 40px;
			margin-top: 48px;
		}
		h3 {
			min-height: 0;
		}
		.kicker {
			margin-top: 16px;
		}
	}
</style>
