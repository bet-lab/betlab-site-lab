<script lang="ts">
	// Join: the round-1 B field footage (a borehole rig) in a rounded media card, one HUD label typing
	// onto the drill mast as the card arrives, and the invitation lower left. Then the closing index.
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import Clip from './Clip.svelte';
	import Leader from './Leader.svelte';
	import { clips } from './media.js';
	import { reducedQuery, revealOnce } from './motion.js';
	import { join } from '#lib/content.js';

	const clip = clips.rig;
	const t = new Tween(0, { duration: 2200, easing: cubicOut });
</script>

<section class="join" id="join" data-tone="dark" aria-labelledby="b3-join-title">
	<div class="card" {@attach revealOnce(
			() => t.set(1, matchMedia(reducedQuery).matches ? { duration: 0 } : undefined),
			'0px 0px -30% 0px'
		)}>
		<Clip {clip} fx={0.6}>
			<Leader
				x={0.594}
				y={0.3}
				dir="up-right"
				run={44}
				rise={48}
				name="Field rig · borehole"
				value="Measured, then modelled"
				t={t.current}
			/>
		</Clip>
		<div class="shade" aria-hidden="true"></div>
		<div class="copy">
			<p class="eyebrow"><i aria-hidden="true"></i>{join.en}</p>
			<h2 id="b3-join-title">Measure it, model it, make it better</h2>
			<p class="line">
				Students and researchers who want to work on buildings and their energy systems with data —
				we would like to hear from you.
			</p>
			<a class="button" href="#join">How to join <span class="soon">· details to come</span></a>
		</div>
		<span class="credit"
			><a href={clip.credit.page} target="_blank" rel="noopener noreferrer">Video: {clip.credit.author}</a>,
			<a href="https://creativecommons.org/licenses/by/3.0/" rel="license noopener" target="_blank">{clip.credit.license}</a> ↗</span
		>
	</div>
</section>

<style>
	.join {
		padding: 8px;
		background: var(--b-canvas);
	}
	.card {
		position: relative;
		height: 86vh;
		height: 86svh;
		min-height: 520px;
		border-radius: 48px;
		overflow: hidden;
		background: var(--b-night);
		color: #fff;
	}
	.shade {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(80% 70% at 0% 100%, rgba(8, 11, 11, 0.75) 0%, rgba(8, 11, 11, 0) 70%),
			linear-gradient(0deg, rgba(8, 11, 11, 0.5) 0%, rgba(8, 11, 11, 0) 40%);
		pointer-events: none;
	}
	.copy {
		position: absolute;
		left: 112px;
		bottom: 88px;
		max-width: 520px;
	}
	.eyebrow {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font: 400 12px/1.3 var(--b-mono);
		text-transform: uppercase;
	}
	.eyebrow i {
		width: 7px;
		height: 7px;
		background: #fff;
	}
	h2 {
		margin: 20px 0 0;
		font: 300 44px/1.04 var(--b-sans);
		text-wrap: balance;
	}
	.line {
		margin: 18px 0 0;
		max-width: 420px;
		font: 400 16px/1.45 var(--b-sans);
		color: rgba(255, 255, 255, 0.86);
	}
	.button {
		display: inline-flex;
		margin-top: 36px;
		padding: 17.5px 22.4px;
		border-radius: 16px;
		background: var(--b-glass);
		-webkit-backdrop-filter: blur(50px);
		backdrop-filter: blur(50px);
		color: #fff;
		font: 400 14px/1 var(--b-sans);
		text-decoration: none;
		transition:
			background-color 0.25s,
			color 0.25s;
	}
	.soon {
		margin-left: 0.4em;
		opacity: 0.7;
	}
	.button:hover {
		background: #fff;
		color: var(--b-night);
	}
	.button:focus-visible,
	.credit a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 3px;
	}
	.credit {
		position: absolute;
		right: 40px;
		bottom: 36px;
		font: 400 10.5px/1.3 var(--b-mono);
		letter-spacing: 0.02em;
		text-transform: uppercase;
		color: rgba(255, 255, 255, 0.8);
	}
	.credit a {
		color: inherit;
		text-underline-offset: 3px;
	}
	@media (max-width: 700px) {
		.card {
			border-radius: 28px;
			height: 80svh;
		}
		.copy {
			left: 18px;
			right: 18px;
			bottom: 64px;
		}
		h2 {
			font-size: 32px;
		}
		.line {
			font-size: 14.5px;
		}
		.credit {
			left: 18px;
			right: 18px;
			bottom: 20px;
			font-size: 9px;
		}
	}
</style>
