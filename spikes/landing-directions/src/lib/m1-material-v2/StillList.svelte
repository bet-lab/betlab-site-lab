<script lang="ts">
	// Reduced-motion version of the stage: no pinning, no playhead. The five materials are five
	// still plates read in order, each with its label and line; the doors close the last one.
	// The picture is placed by the same rules as on the moving stage (layout.ts, Stage.svelte).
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
		/* --u, --v: 1% of this plate's width and height. The 16:9 picture covers a box 113% wide
		   (so the object sits right of centre); in a wide window it slides up (--hang) rather than
		   lose the floor shadow. */
		container-type: size;
		--u: 1vw;
		--v: 1vh;
		--pw: calc(var(--u) * 113);
		--ph: calc(var(--v) * 100);
		--ih: max(calc(var(--pw) / 1.7704), var(--ph));
		--hang: min(calc((var(--ih) - var(--ph)) / 2), calc(var(--ih) * 0.105));
	}
	@supports (width: 1cqw) {
		.still {
			--u: 1cqw;
			--v: 1cqh;
		}
	}
	picture {
		display: contents;
	}
	img {
		position: absolute;
		left: calc((var(--pw) - var(--ih) * 1.7704) / 2);
		top: calc(var(--ph) + var(--hang) - var(--ih));
		width: calc(var(--ih) * 1.7704);
		height: var(--ih);
		max-width: none;
		display: block;
		object-fit: fill;
	}
	.copy {
		position: absolute;
		left: var(--pad);
		top: calc(var(--ph) + var(--hang) - var(--ih) * 0.4954);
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
		.still {
			--pw: calc(var(--u) * 100);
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
	/* Phone held sideways: the copy goes back to a column on the left so the doors fit. */
	@media (max-width: 860px) and (min-aspect-ratio: 5/4) and (max-height: 520px) {
		.copy {
			top: 54%;
			right: auto;
			width: min(214px, 25.5vw);
			transform: translateY(-50%);
		}
		.label {
			margin-bottom: 10px;
		}
		.line {
			font-size: 20px;
		}
		.line.lead {
			font-size: clamp(28px, 4.4vw, 36px);
		}
		.doors {
			margin-top: 12px;
		}
		.door {
			padding: 8px 0 9px;
		}
		.door-name {
			font-size: 21px;
		}
	}
	/* Phone, held upright: the portrait plate, the object under the header and the copy hung from
	   the datum line, as on the moving stage. */
	@media (max-aspect-ratio: 62/100) {
		.still {
			--oh: clamp(200px, calc(var(--v) * 100 - 416px), 378px);
			--ox: max(14px, calc((var(--u) * 100 - var(--oh) * 440 / 378) / 2));
		}
		img {
			left: calc(var(--ox) - var(--oh) * 104 / 378);
			top: calc(96px - var(--oh) * 176 / 378);
			width: calc(var(--oh) * 645 / 378);
			height: calc(var(--oh) * 1080 / 378);
		}
		.copy {
			top: calc(var(--v) * 100 - 260px);
			max-width: none;
			padding-top: 19px;
			border-top: 1px solid var(--line);
		}
		.label {
			margin-bottom: 13px;
			/* The floor under the copy is a shade darker on this plate. */
			color: rgba(20, 23, 28, 0.74);
		}
		.line.lead {
			font-size: clamp(34px, 10.3vw, 44px);
		}
		.doors {
			margin-top: 15px;
		}
		.door {
			padding: 10px 0 11px;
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
