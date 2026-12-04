<script lang="ts">
	// Reduced-motion version of the stage: no pinning, no playhead. The five materials are five
	// still plates read in order, each with its label and line; the doors close the last one.
	import { scenes, doors, media } from './scenes.js';
</script>

<div class="stills">
	{#each scenes as s, i (s.id)}
		<section class="still">
			<picture>
				<source media="(max-aspect-ratio: 62/100)" srcset={media.still('m', i)} />
				<img
					src={media.still('d', i)}
					alt={s.alt}
					width="2560"
					height="1448"
					loading={i === 0 ? 'eager' : 'lazy'}
					decoding="async"
				/>
			</picture>
			<div class="copy">
				<p class="label">
					<span class="dot" aria-hidden="true"></span>
					<span class="n">{s.n}</span>
					<span>{s.label}</span>
				</p>
				{#if i === 0}
					<h1 class="line lead">{s.line}</h1>
				{:else}
					<p class="line">{s.line}</p>
				{/if}
				{#if i === scenes.length - 1}
					<nav class="doors" aria-label="Where to go next">
						{#each doors as d (d.id)}
							<a class="door" href="#top">
								<span class="door-name">{d.name}</span>
								<span class="door-note">{d.note}</span>
							</a>
						{/each}
					</nav>
				{/if}
			</div>
		</section>
	{/each}
</div>

<style>
	.stills {
		display: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.stills {
			display: block;
		}
	}
	.still {
		position: relative;
		height: 100vh;
		height: 100svh;
		min-height: 560px;
		overflow: hidden;
		background: var(--paper);
	}
	picture,
	img {
		position: absolute;
		top: 0;
		left: 0;
		width: 113%;
		height: 100%;
		display: block;
	}
	img {
		width: 100%;
		object-fit: cover;
	}
	.copy {
		position: absolute;
		left: var(--pad);
		top: 50%;
		width: min(360px, 27vw);
		transform: translateY(-50%);
	}
	.label {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 18px;
		font: 500 11px/1 var(--mono);
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--ink-3);
	}
	.label .n {
		color: var(--ink);
	}
	.dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--amber);
	}
	.line {
		margin: 0;
		font: 400 clamp(24px, 2.15vw, 34px) / 1.16 var(--sans);
		letter-spacing: -0.018em;
		color: var(--ink-2);
		text-wrap: balance;
	}
	.line.lead {
		font-weight: 300;
		font-size: clamp(38px, 4vw, 62px);
		line-height: 1.02;
		letter-spacing: -0.03em;
		color: var(--ink);
	}
	.doors {
		margin-top: 30px;
		display: grid;
		border-bottom: 1px solid var(--line);
	}
	.door {
		display: grid;
		grid-template-columns: 1fr;
		align-items: baseline;
		column-gap: 16px;
		padding: 15px 0 16px;
		border-top: 1px solid var(--line);
		color: var(--ink);
		text-decoration: none;
	}
	.door-name {
		justify-self: start;
		font: 300 clamp(26px, 2.5vw, 38px) / 1.05 var(--sans);
		letter-spacing: -0.025em;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.16em;
		text-decoration-color: var(--line);
		transition:
			text-decoration-color 0.3s ease,
			transform 0.35s cubic-bezier(0.16, 0.84, 0.24, 1);
	}
	.door:hover .door-name,
	.door:focus-visible .door-name {
		text-decoration-color: var(--ink);
		transform: translateY(-2px);
	}
	.door-note {
		grid-column: 1;
		grid-row: 2;
		margin-top: 6px;
		font: 400 11px/1 var(--mono);
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--ink-3);
	}
	.door:focus-visible {
		outline: 1px solid var(--ink);
		outline-offset: 4px;
	}
	@media (max-aspect-ratio: 5/4), (max-width: 860px) {
		picture {
			width: 100%;
		}
		.copy {
			top: 70.5%;
			right: var(--pad);
			width: auto;
			max-width: 420px;
			transform: none;
		}
		.line {
			font-size: clamp(22px, 6.2vw, 28px);
		}
		.line.lead {
			font-size: clamp(34px, 9.4vw, 44px);
		}
		.doors {
			margin-top: 18px;
		}
		.door {
			padding: 11px 0 12px;
		}
		.door-name {
			font-size: 24px;
		}
	}
	@media (max-aspect-ratio: 62/100) {
		img {
			object-position: 50% 46%;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.door-name {
			transition: none;
		}
		.door:hover .door-name,
		.door:focus-visible .door-name {
			transform: none;
		}
	}
</style>
