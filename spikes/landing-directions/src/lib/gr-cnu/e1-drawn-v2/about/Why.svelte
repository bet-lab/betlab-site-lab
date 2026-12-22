<script lang="ts">
	// Why the programme was set up, over the hill the old building stands on. How many of the region's homes are
	// that old is laid on the hill itself: the whole width of the picture is every home there is, and a strip of
	// tracing paper with the figure on it runs over as much of the picture as the share, to where the pencil stops.
	import { PRIVATE } from './facts.js';
	import Lines from '../walk/Lines.svelte';
	import Plate from './Plate.svelte';
	import { WHY, mine } from './copy.js';
	import { drawn } from './drawn.js';

	const stats = PRIVATE?.stats;
</script>

<section class="why" aria-labelledby="about-why">
	<div class="say">
		<h2 id="about-why"><span class="key">{WHY.head}</span><Lines lines={WHY.title} /></h2>
		<p>{#each WHY.body as s (s)}<span>{s} </span>{/each}</p>
	</div>
	<div class="stage">
		<Plate fx={0.5} fy={0.62} cut={490}>
			<img class="whole" src={mine('hill-d')} alt={WHY.alt} width="2560" height="1440" loading="lazy" decoding="async" />
			<img class="cut" src={mine('hill-p')} alt={WHY.alt} width="1080" height="1350" loading="lazy" decoding="async" />
		</Plate>
		<div class="shade"></div>
		{#if stats}
			<figure use:drawn={0.4}>
				<figcaption>{stats.label}</figcaption>
				<dl>
					{#each stats.items as s, i (s.region)}
						<div class="bar" style:--v={s.value} style:--i={i}>
							<dt>{s.region}</dt>
							<dd>{s.value}<span class="unit">%</span></dd>
							<i class="half" aria-hidden="true"></i>
						</div>
					{/each}
				</dl>
				<p class="scale" aria-hidden="true"><span class="mid">{WHY.half}</span><span class="end">{WHY.all}</span></p>
				<p class="source">{stats.note} · {stats.source}</p>
			</figure>
		{/if}
	</div>
</section>

<style>
	.why {
		position: relative;
		display: grid;
		background: var(--ground);
		color: var(--ink);
		--side: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		/* the strips give way on a low screen, so the words above them keep their room */
		--row: clamp(54px, 16.5svh - 64px, 88px);
		--figure: clamp(42px, 13.4svh - 52px, 72px);
	}
	.why > * {
		grid-area: 1 / 1;
	}
	.stage {
		position: relative;
		height: calc(100svh - var(--head-h));
		min-height: max(740px, 100vw / 2.1);
	}
	.shade {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background:
			linear-gradient(180deg, var(--ground), rgb(11 20 32 / 0) 16%),
			linear-gradient(0deg, var(--ground), rgb(11 20 32 / 0.56) 11%, rgb(11 20 32 / 0) 24%),
			radial-gradient(62% 74% at 2% 20%, rgb(7 12 19 / 0.88), rgb(7 12 19 / 0.68) 42%, rgb(7 12 19 / 0) 76%);
	}
	.say {
		position: relative;
		z-index: 1;
		align-self: start;
		width: clamp(340px, 38vw, 548px);
		padding: clamp(40px, 6.4svh, 72px) 0 0 var(--side);
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
	}
	.key {
		display: block;
		margin-bottom: 14px;
		font-size: var(--fs-body);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		line-height: 1.5;
		color: rgb(238 240 242 / 0.86);
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
	}
	.say p {
		margin-top: 18px;
		max-width: 30.5em;
		color: rgb(238 240 242 / 0.92);
	}
	.say p span {
		display: block;
	}

	/* the strips: as wide a part of the picture as the share they stand for */
	figure {
		position: absolute;
		inset: auto 0 clamp(40px, 6.4svh, 64px);
		margin: 0;
		color: var(--ink);
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.5), 0 1px 14px rgb(5 9 14 / 0.7);
	}
	figcaption {
		padding: 0 var(--side) 14px;
		font-size: var(--fs-body);
		font-weight: var(--fw-item);
		line-height: 1.5;
	}
	dl {
		margin: 0;
		display: grid;
		gap: 8px;
	}
	.bar {
		position: relative;
		isolation: isolate;
		box-sizing: border-box;
		width: calc(var(--v) * 1%);
		height: var(--row);
		display: grid;
		grid-template-columns: 5.6em auto;
		justify-content: start;
		align-items: center;
		column-gap: 12px;
		padding: 0 0 0 var(--side);
		font-size: clamp(15px, 1.25vw, 18px);
		color: var(--pencil);
		text-shadow: none;
		background: linear-gradient(90deg, rgb(240 237 230 / 0.84), rgb(240 237 230 / 0.72));
		border-block: 1px solid rgb(255 255 255 / 0.55);
	}
	/* where the pencil stops, a little past both edges of the paper */
	.bar::after {
		content: '';
		position: absolute;
		right: 0;
		top: -6px;
		bottom: -6px;
		width: 2px;
		background: #20252b;
	}
	/* the tape that holds the end of the strip, over the pencil's line */
	.bar::before {
		content: '';
		position: absolute;
		z-index: 1;
		right: -22px;
		top: calc(50% - 7px);
		width: 50px;
		height: 14px;
		background: rgb(214 201 166 / 0.88);
		transform: rotate(-4deg);
	}
	dt {
		font-weight: var(--fw-item);
		white-space: nowrap;
	}
	dd {
		margin: 0;
		font-size: var(--figure);
		font-weight: var(--fw-scene);
		letter-spacing: -0.035em;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.unit {
		margin-left: 0.06em;
		font-size: 0.5em;
		letter-spacing: 0;
	}
	/* half of all the homes: the same line across every strip */
	.half {
		position: absolute;
		left: calc(100% * 50 / var(--v));
		inset-block: -5px;
		border-left: 1.5px dashed rgb(32 37 43 / 0.7);
	}
	.scale {
		position: relative;
		height: 34px;
		margin-top: 12px;
		border-top: 1px solid rgb(236 229 214 / 0.72);
		font-size: var(--fs-small);
		line-height: 1.4;
	}
	.scale span {
		position: absolute;
		top: 9px;
	}
	.mid {
		left: 50%;
		transform: translateX(-50%);
	}
	/* every home there is ends at the edge of the screen, however wide it is, and so does its word */
	.end {
		right: var(--pad);
	}
	.mid::before,
	.end::before {
		content: '';
		position: absolute;
		top: -14px;
		height: 9px;
		border-left: 1px solid rgb(236 229 214 / 0.9);
	}
	.mid::before {
		left: 50%;
	}
	.end::before {
		right: calc(-1 * var(--pad));
	}
	.source {
		padding: 0 var(--side);
		font-size: 13px;
		color: rgb(238 240 242 / 0.82);
	}

	/* the first time it is seen, each strip is laid from the left to where its pencil stops */
	:global(.about-wait) .bar {
		clip-path: inset(-8px 100% -8px 0);
	}
	:global(.about-wait) .half {
		opacity: 0;
	}
	:global(.about-in) .bar {
		clip-path: inset(-8px -30px -8px 0);
		transition: clip-path 1700ms cubic-bezier(0.3, 0.1, 0.2, 1) calc(var(--i) * 220ms);
	}
	:global(.about-in) .half {
		opacity: 1;
		transition: opacity 600ms ease 1900ms;
	}

	/* a screen nearer a square: the hill with its strips, then the words */
	@media (max-aspect-ratio: 3/2) {
		.why {
			padding-top: 56px;
			--row: clamp(48px, 7.4vw, 66px);
			--figure: clamp(34px, 6vw, 52px);
		}
		.stage {
			height: auto;
			min-height: 0;
			aspect-ratio: 16 / 10;
		}
		.shade {
			background:
				linear-gradient(180deg, var(--ground), rgb(11 20 32 / 0) 14%),
				linear-gradient(0deg, rgb(7 12 19 / 0.74), rgb(7 12 19 / 0.34) 40%, rgb(7 12 19 / 0) 70%);
		}
		.say {
			grid-area: 2 / 1;
			width: auto;
			padding: 28px var(--side) 0;
			text-shadow: none;
		}
		.say p {
			max-width: 40em;
			color: var(--ink-2);
		}
		.key {
			color: var(--ink-3);
		}
		figure {
			bottom: 22px;
		}
		dl {
			gap: 6px;
		}
	}
	@media (max-width: 720px) and (orientation: portrait) {
		/* the smallest strip is half the screen wide, and its figure stands whole inside it and clear of the half
		   line: on the narrowest screens the names' column gives way first, then the figure (2.63em wide) */
		.why {
			--name: clamp(63px, 18.7vw, 72.8px);
			--figure: clamp(22px, min(8.3vw, (50vw - var(--pad) - var(--name) - 15px) / 2.63), 42px);
		}
		.stage {
			aspect-ratio: 4 / 5;
		}
		figcaption {
			padding-bottom: 10px;
			font-size: var(--fs-small);
		}
		.bar {
			grid-template-columns: var(--name) auto;
			column-gap: 8px;
			font-size: 14px;
		}
		.bar::before {
			right: -15px;
			width: 23px;
			height: 10px;
			top: calc(50% - 5px);
		}
	}
</style>
