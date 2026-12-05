<script lang="ts">
	// Software on night: a row of four readouts, each with a small line glyph that draws itself;
	// names and doc links are real. The project stills (three placeholder frames) were taken off the
	// screen until there is public project material; `#projects` anchors this section.
	import { software } from '#lib/content.js';
	import { revealOnce } from './motion.js';

	let shownS = $state(false);

	// Abstract glyphs (24×24), one per package — decoration, not a description of what it does.
	const glyphs: Record<(typeof software)[number], string> = {
		TMHP: 'M4 16 C4 8 20 8 20 16 M4 16 C4 20 20 20 20 16 M12 4 V8',
		DeepTimeSeries: 'M2 16 L6 12 L9 14 L13 7 L16 10 L22 5',
		'enex-analysis-engine': 'M2 8 H12 C16 8 17 12 22 12 M2 16 H12 C15 16 16 13 22 13',
		'reference-validator': 'M3 7 H13 M3 12 H13 M3 17 H13 M16 12 L18 14 L22 9'
	};
</script>

<section class="work" id="projects" data-tone="dark" data-hg-host aria-labelledby="b3-software-label">
	<div class="sw-head" id="software" data-hg>
		<p class="label" id="b3-software-label"><i aria-hidden="true"></i>Software</p>
		<p class="lede">Open-source tools from the lab, documented on GitHub Pages.</p>
	</div>
	<ul class="software" data-hg class:shown={shownS} {@attach revealOnce(() => (shownS = true))}>
		{#each software as name, i (name)}
			<li style:--d={i}>
				<a href="https://bet-lab.github.io/{name}/" target="_blank" rel="noopener noreferrer">
					<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true">
						<path d={glyphs[name]} pathLength="1" />
					</svg>
					<span class="name">{name}</span>
					<span class="docs">Docs ↗</span>
					<span class="sr-only">(opens in a new tab)</span>
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	.work {
		background: var(--b-night);
		color: #fff;
		padding: 128px 120px 136px;
	}
	.sw-head {
		display: grid;
		grid-template-columns: 1fr 1fr;
		align-items: start;
	}
	.label {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 6px 0 0;
		font: 400 12px/1.3 var(--b-mono);
		letter-spacing: 0.01em;
		text-transform: uppercase;
	}
	.label i {
		width: 7px;
		height: 7px;
		background: #fff;
	}
	.lede {
		margin: 0;
		max-width: 560px;
		font: 300 28px/1.2 var(--b-sans);
		color: rgba(255, 255, 255, 0.92);
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.docs {
		color: rgba(255, 255, 255, 0.6);
	}

	.software {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		margin-top: 48px;
		border-top: 1px solid rgba(255, 255, 255, 0.18);
	}
	.software li + li {
		border-left: 1px solid rgba(255, 255, 255, 0.18);
	}
	.software a {
		display: grid;
		grid-template-rows: auto 1fr auto;
		gap: 40px;
		min-height: 200px;
		padding: 24px 24px 22px;
		color: inherit;
		text-decoration: none;
		transition: background-color 0.25s;
	}
	.software a:hover {
		background: rgba(255, 255, 255, 0.05);
	}
	.software a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: -4px;
	}
	.glyph {
		width: 40px;
		height: 40px;
		overflow: visible;
	}
	.glyph path {
		fill: none;
		stroke: #fff;
		stroke-width: 1;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 1.2s cubic-bezier(0.6, 0, 0.2, 1);
		transition-delay: calc(0.2s + var(--d) * 0.15s);
	}
	.shown .glyph path {
		stroke-dashoffset: 0;
	}
	.name {
		align-self: end;
		font: 300 24px/1.1 var(--b-sans);
		word-break: break-word;
	}
	.docs {
		font: 400 12px/1.3 var(--b-mono);
		text-transform: uppercase;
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
		.software li {
			opacity: 0;
			transform: translateY(18px);
			transition:
				opacity 0.8s ease,
				transform 0.9s cubic-bezier(0.2, 0.7, 0.1, 1);
			transition-delay: calc(var(--d) * 90ms);
		}
		.shown li {
			opacity: 1;
			transform: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.glyph path {
			stroke-dashoffset: 0;
			transition: none;
		}
	}

	@media (max-width: 1100px) {
		.work {
			padding: 96px 48px;
		}
	}
	@media (max-width: 900px) {
		.work {
			padding: 72px 16px 80px;
		}
		.sw-head {
			grid-template-columns: 1fr;
			gap: 20px;
		}
		.lede {
			font-size: 22px;
		}
		.software {
			grid-template-columns: 1fr 1fr;
			margin-top: 32px;
		}
		.software li:nth-child(3) {
			border-left: 0;
		}
		.software li:nth-child(n + 3) {
			border-top: 1px solid rgba(255, 255, 255, 0.18);
		}
		.software a {
			min-height: 150px;
			gap: 24px;
			padding: 18px 14px;
		}
		.name {
			font-size: 18px;
		}
	}
</style>
