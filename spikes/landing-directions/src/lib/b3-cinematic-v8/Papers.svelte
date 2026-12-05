<script lang="ts">
	// Recent papers, filed under the four scenes they belong to: each column is headed by a still of
	// that theme's footage, a hairline draws under it, and the papers rise in after. Titles, venues,
	// years and DOIs are verbatim from content.ts.
	import { papers, topics } from '#lib/content.js';
	import { clips } from './media.js';
	import { revealOnce } from './motion.js';

	let shown = $state(false);
	const stills = {
		network: clips.pipes.poster,
		probabilistic: clips.facade.poster,
		ml: clips.roofs.poster,
		exergy: clips.steam.poster
	} as const;
	const cols = topics.map((t) => ({ ...t, papers: papers.filter((p) => p.topic === t.id) }));
</script>

<section
	class="papers"
	id="publications"
	data-tone="light"
	data-hg-host
	aria-labelledby="b3-pub-label"
	class:shown
	{@attach revealOnce(() => (shown = true))}
>
	<header class="head" data-hg>
		<p class="label" id="b3-pub-label"><i aria-hidden="true"></i>Recent papers</p>
		<p class="count">{papers.length} journal papers · {papers[papers.length - 1].year}–{papers[0].year}</p>
	</header>
	<div class="cols" data-hg>
		{#each cols as c, i (c.id)}
			<section class="col" style:--d={i} aria-label={c.en}>
				<span class="still" style:background-image="url({stills[c.id]})"></span>
				<h3><span class="n">{String(i + 1).padStart(2, '0')}</span>{c.en}</h3>
				<span class="rule" aria-hidden="true"></span>
				<ol>
					{#each c.papers as p, k (p.title)}
						<li style:--k={k}>
							<span class="venue">{p.venue} · {p.year}</span>
							{#if p.doi}
								<a href="https://doi.org/{p.doi}" target="_blank" rel="noopener noreferrer"
									>{p.title}<span class="sr-only"> (opens the DOI page in a new tab)</span></a
								>
							{:else}
								<span class="title">{p.title}</span>
							{/if}
						</li>
					{/each}
				</ol>
			</section>
		{/each}
	</div>
</section>

<style>
	.papers {
		max-width: 1400px;
		margin: 0 auto;
		box-sizing: border-box;
		padding: 128px 60px 120px;
		background: var(--b-canvas);
		color: var(--b-ink);
	}
	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}
	.label,
	.count {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font: 400 12px/1.3 var(--b-mono);
		letter-spacing: 0.01em;
		text-transform: uppercase;
	}
	.count {
		color: var(--b-muted);
	}
	.label i {
		width: 7px;
		height: 7px;
		background: var(--b-ink);
	}
	.cols {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 24px;
		margin-top: 48px;
	}
	.still {
		display: block;
		aspect-ratio: 16 / 9;
		border-radius: 12px;
		background: var(--b-night) center / cover no-repeat;
		filter: grayscale(0.35);
	}
	h3 {
		display: flex;
		gap: 12px;
		min-height: 2.7em;
		margin: 18px 0 0;
		font: 400 12px/1.35 var(--b-mono);
		letter-spacing: 0.01em;
		text-transform: uppercase;
	}
	.n {
		color: var(--b-muted);
	}
	.rule {
		display: block;
		height: 1px;
		margin-top: 14px;
		background: var(--b-ink);
		transform-origin: 0 50%;
		transform: scaleX(0);
		transition: transform 1s cubic-bezier(0.6, 0, 0.2, 1);
		transition-delay: calc(0.2s + var(--d) * 0.12s);
	}
	.shown .rule {
		transform: none;
	}
	ol {
		display: grid;
		gap: 22px;
		margin: 22px 0 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: grid;
		gap: 6px;
	}
	.venue {
		font: 400 11px/1.35 var(--b-mono);
		letter-spacing: 0.01em;
		text-transform: uppercase;
		color: var(--b-muted);
	}
	li a,
	.title {
		font: 400 15px/1.35 var(--b-sans);
		color: var(--b-ink);
		text-decoration: none;
	}
	li a {
		background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat;
		transition: background-size 0.35s ease;
	}
	li a:hover {
		background-size: 100% 1px;
	}
	li a:focus-visible {
		outline: 2px solid var(--b-ink);
		outline-offset: 3px;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@media (prefers-reduced-motion: no-preference) {
		.still,
		h3,
		li {
			opacity: 0;
			transform: translateY(16px);
			transition:
				opacity 0.8s ease,
				transform 0.9s cubic-bezier(0.2, 0.7, 0.1, 1);
		}
		.still,
		h3 {
			transition-delay: calc(var(--d) * 90ms);
		}
		li {
			transition-delay: calc(0.5s + var(--d) * 90ms + var(--k) * 80ms);
		}
		.shown .still,
		.shown h3,
		.shown li {
			opacity: 1;
			transform: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.rule {
			transform: none;
			transition: none;
		}
	}
	@media (max-width: 1100px) {
		.cols {
			grid-template-columns: 1fr 1fr;
			gap: 48px 24px;
		}
	}
	@media (max-width: 700px) {
		.papers {
			padding: 72px 16px 72px;
		}
		.head {
			flex-direction: column;
			gap: 8px;
		}
		.cols {
			grid-template-columns: 1fr;
			gap: 48px;
			margin-top: 32px;
		}
		.still {
			aspect-ratio: 16 / 7;
		}
		h3 {
			min-height: 0;
		}
	}
</style>
