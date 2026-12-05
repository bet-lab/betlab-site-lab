<script lang="ts">
	// White chapter that rises under the shrinking opening film (round-1 B narrative statement), then a
	// contact strip of the four scenes ahead: each a still of its footage with a small version of the
	// drawing it will carry, drawn in as the strip enters. A single hairline runs through the strip.
	import { lab, topics } from '#lib/content.js';
	import { clips } from './media.js';
	import { revealOnce } from './motion.js';

	let shown = $state(false);

	const reel = [
		{ id: 'network', clip: clips.pipes, anchor: '#network' },
		{ id: 'probabilistic', clip: clips.facade, anchor: '#probabilistic' },
		{ id: 'ml', clip: clips.roofs, anchor: '#ml' },
		{ id: 'exergy', clip: clips.steam, anchor: '#exergy' }
	] as const;
	const topicOf = (id: string) => topics.find((t) => t.id === id)!;
</script>

<section
	class="intro"
	id="research"
	data-tone="light"
	data-hg-host
	aria-labelledby="b3-research-label"
	{@attach revealOnce(() => (shown = true))}
	class:shown
>
	<div class="statement-row" data-hg>
		<div class="label-col">
			<p class="label" id="b3-research-label"><i aria-hidden="true"></i>Research</p>
			<p class="place">{lab.fullName}<br />{lab.school}<br />{lab.university}<br />{lab.city}</p>
		</div>
		<p class="statement" style:--d="0">
			Buildings, districts and the systems that heat, cool and power them produce data all the
			time. betlab reads that data with data science, Bayesian statistics and machine learning —
			and uses what the models learn to design, retrofit and run them better.
		</p>
	</div>

	<ol class="reel" data-hg>
		{#each reel as r, i (r.id)}
			<li style:--d={3 + i}>
				<a href={r.anchor}>
					<span class="still" style:background-image="url({r.clip.poster})">
						<svg viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">
							{#if r.id === 'network'}
								<path class="s" d="M36 100 L70 40 L78 24" pathLength="1" />
								<path class="s d2" d="M118 100 L86 46 L84 30" pathLength="1" />
								<path class="s d3 thin" d="M60 58 L90 58 M70 40 L86 44" pathLength="1" />
							{:else if r.id === 'probabilistic'}
								<path class="s" d="M8 70 C30 52 46 76 66 60 S96 52 106 58" pathLength="1" />
								<path class="s d2 thin" d="M106 14 V88" pathLength="1" />
								<path class="fan d3" d="M106 58 L152 30 L152 84 Z" />
								<path class="s d3" d="M106 58 C124 46 138 48 152 56" pathLength="1" />
							{:else if r.id === 'ml'}
								<path class="s thin" d="M14 14h40v22h-40Z M104 12h44v22h-44Z M12 62h36v22h-36Z" pathLength="1" />
								<path class="s d2" d="M54 30 L80 50 M104 30 L80 50 M48 66 L80 50" pathLength="1" />
								<path class="s d3 acc" d="M80 50 L112 70 M112 62h34v24h-34Z" pathLength="1" />
							{:else}
								<path class="band d1" d="M72 100 L88 100 C 92 70 98 50 92 6 L 88 6 C 92 50 84 70 72 100 Z" />
								<path class="s d2 thin" d="M84 76 C 104 74 120 70 150 70 M90 46 C 70 44 40 40 14 40" pathLength="1" />
							{/if}
						</svg>
					</span>
					<span class="cap">
						<span class="n">{String(i + 1).padStart(2, '0')}</span>
						<span class="t">{topicOf(r.id).en}</span>
					</span>
				</a>
			</li>
		{/each}
	</ol>
</section>

<style>
	.intro {
		max-width: 1400px;
		margin: 0 auto;
		box-sizing: border-box;
		padding: 104px 60px 128px;
		color: var(--b-ink);
		background: var(--b-canvas);
		scroll-margin-top: 0;
	}
	.statement-row {
		display: grid;
		grid-template-columns: 1fr 1fr;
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
		background: var(--b-ink);
	}
	.place {
		margin: 20px 0 0 15px;
		font: 400 12px/1.5 var(--b-mono);
		letter-spacing: 0.01em;
		text-transform: uppercase;
		color: var(--b-muted);
	}
	.statement {
		margin: 0;
		max-width: 660px;
		font: 300 32px/1.2 var(--b-sans);
	}

	.reel {
		position: relative;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 16px;
		margin: 96px 0 0;
		padding: 28px 0 0;
		list-style: none;
	}
	.reel::before {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		height: 1px;
		background: rgba(43, 40, 38, 0.3);
		transform-origin: 0 50%;
		transform: scaleX(0);
		transition: transform 1.2s cubic-bezier(0.6, 0, 0.2, 1) 0.2s;
	}
	.shown .reel::before {
		transform: none;
	}
	.reel li {
		position: relative;
	}
	/* A tick where each still hangs from the thread. */
	.reel li::before {
		content: '';
		position: absolute;
		left: 0;
		top: -28px;
		width: 1px;
		height: 12px;
		background: var(--b-ink);
	}
	.reel a {
		display: grid;
		gap: 14px;
		color: inherit;
		text-decoration: none;
	}
	.still {
		position: relative;
		display: block;
		aspect-ratio: 16 / 10;
		border-radius: 16px;
		overflow: hidden;
		background: var(--b-night) center / cover no-repeat;
		transition: transform 0.4s cubic-bezier(0.2, 0.7, 0.1, 1);
	}
	.still::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(0deg, rgba(8, 11, 11, 0.35), rgba(8, 11, 11, 0.05));
	}
	.reel a:hover .still {
		transform: scale(0.985);
	}
	.reel a:focus-visible {
		outline: 2px solid var(--b-ink);
		outline-offset: 4px;
		border-radius: 18px;
	}
	svg {
		position: absolute;
		inset: 0;
		z-index: 1;
		width: 100%;
		height: 100%;
	}
	.s {
		fill: none;
		stroke: #fff;
		stroke-width: 1.2;
		vector-effect: non-scaling-stroke;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 1s cubic-bezier(0.6, 0, 0.2, 1);
		transition-delay: calc(0.5s + var(--d) * 0.12s);
	}
	.s.thin {
		stroke-width: 1;
		stroke-opacity: 0.8;
	}
	.s.acc {
		stroke: var(--b-accent);
	}
	.d2 {
		transition-delay: calc(0.85s + var(--d) * 0.12s) !important;
	}
	.d3 {
		transition-delay: calc(1.15s + var(--d) * 0.12s) !important;
	}
	.fan,
	.band {
		opacity: 0;
		transition: opacity 0.8s ease;
		transition-delay: calc(1.1s + var(--d) * 0.12s);
	}
	.fan {
		fill: rgba(255, 255, 255, 0.22);
	}
	.band {
		fill: color-mix(in srgb, var(--b-accent) 70%, transparent);
		transition-delay: calc(0.5s + var(--d) * 0.12s);
	}
	.shown .s {
		stroke-dashoffset: 0;
	}
	.shown .fan,
	.shown .band {
		opacity: 1;
	}
	.cap {
		display: flex;
		gap: 14px;
		font: 400 12px/1.35 var(--b-mono);
		letter-spacing: 0.01em;
		text-transform: uppercase;
	}
	.n {
		color: var(--b-muted);
	}

	@media (prefers-reduced-motion: no-preference) {
		.statement,
		.reel li {
			opacity: 0;
			transform: translateY(18px);
			transition:
				opacity 0.8s ease,
				transform 0.9s cubic-bezier(0.2, 0.7, 0.1, 1);
			transition-delay: calc(var(--d, 0) * 70ms);
		}
		.shown .statement,
		.shown .reel li {
			opacity: 1;
			transform: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.s {
			stroke-dashoffset: 0;
			transition: none;
		}
		.fan,
		.band,
		.reel::before {
			opacity: 1;
			transform: none;
			transition: none;
		}
	}

	@media (max-width: 900px) {
		.intro {
			padding: 64px 16px 72px;
		}
		.statement-row {
			grid-template-columns: 1fr;
			gap: 28px;
		}
		.statement {
			font-size: 24px;
			line-height: 1.22;
		}
		.place {
			display: none;
		}
		.reel {
			grid-template-columns: 1fr 1fr;
			gap: 24px 12px;
			margin-top: 56px;
		}
		.reel li:nth-child(n + 3)::before {
			display: none;
		}
		.reel::before {
			display: none;
		}
	}
</style>
