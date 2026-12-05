<script lang="ts">
	// Lower-right story card on the film (T1 announcement card): the newest real paper.
	// Title, venue, year and DOI come verbatim from content.ts.
	import { papers } from '#lib/content.js';

	const paper = papers.find((p) => p.venue === 'Applied Energy' && p.year === 2026)!;
	const href = `https://doi.org/${paper.doi}`;
</script>

<a class="card" {href} target="_blank" rel="noopener noreferrer">
	<span class="copy">
		<span class="eyebrow"><i aria-hidden="true"></i>New paper · {paper.venue} {paper.year}</span>
		<span class="title">{paper.title}</span>
		<span class="sr-only">(opens the DOI page in a new tab)</span>
	</span>
	<span class="thumb" aria-hidden="true">
		<!-- Grayscale study: two buildings' load traces; the source is masked into blocks
		     (anonymized) and its shape carries over to the target. Abstract, no values. -->
		<svg viewBox="0 0 100 100">
			<defs>
				<linearGradient id="b3-thumb-bg" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0" stop-color="#3a3b3d" />
					<stop offset="1" stop-color="#121315" />
				</linearGradient>
			</defs>
			<rect width="100" height="100" fill="url(#b3-thumb-bg)" />
			<g stroke="rgba(255,255,255,.12)" stroke-width=".5">
				{#each [20, 35, 50, 65, 80] as y (y)}
					<line x1="8" x2="92" y1={y} y2={y} />
				{/each}
			</g>
			<g fill="rgba(255,255,255,.55)">
				{#each [10, 17, 24, 31, 38, 45] as x, i (x)}
					<rect {x} y={34 - [6, 12, 4, 14, 9, 5][i]} width="5" height={[6, 12, 4, 14, 9, 5][i] + 4} />
				{/each}
			</g>
			<path
				d="M50 40 C 58 40, 60 22, 68 24 S 78 46, 84 38 S 90 26, 92 28"
				fill="none"
				stroke="#fff"
				stroke-width="1.3"
			/>
			<path
				d="M8 78 C 18 78, 22 60, 32 62 S 44 84, 54 76 S 70 58, 80 64 S 90 74, 92 72"
				fill="none"
				stroke="rgba(255,255,255,.7)"
				stroke-width="1"
				stroke-dasharray="2 2"
			/>
		</svg>
	</span>
	<span class="arrow" aria-hidden="true">↗</span>
</a>

<style>
	.card {
		position: relative;
		display: flex;
		align-items: center;
		gap: 24px;
		width: 420px;
		box-sizing: border-box;
		padding: 8px 8px 8px 18px;
		border-radius: 16px;
		background: var(--b-glass);
		-webkit-backdrop-filter: blur(25px);
		backdrop-filter: blur(25px);
		color: #fff;
		text-decoration: none;
		transition: transform 0.25s;
	}
	.card:hover {
		transform: scale(0.99);
	}
	.card:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 3px;
	}
	.copy {
		display: grid;
		gap: 8px;
		flex: 1;
		min-width: 0;
	}
	.eyebrow {
		display: flex;
		align-items: center;
		gap: 8px;
		font: 400 12px/1.3 var(--b-mono);
		letter-spacing: 0.01em;
		text-transform: uppercase;
	}
	.eyebrow i {
		width: 7px;
		height: 7px;
		background: #fff;
	}
	.title {
		font: 400 14px/1.3 var(--b-sans);
		letter-spacing: 0.01em;
	}
	.thumb {
		flex: none;
		width: 100px;
		height: 100px;
		border-radius: 10px;
		overflow: hidden;
	}
	.thumb svg {
		display: block;
		width: 100%;
		height: 100%;
	}
	.arrow {
		position: absolute;
		top: 12px;
		right: 16px;
		font: 400 14px/1 var(--b-sans);
		text-shadow: 0 0 6px rgba(0, 0, 0, 0.5);
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@media (max-width: 700px) {
		.card {
			width: 100%;
			gap: 16px;
			padding: 8px 8px 8px 14px;
		}
		.thumb {
			width: 76px;
			height: 76px;
		}
		.title {
			font-size: 13px;
		}
	}
</style>
