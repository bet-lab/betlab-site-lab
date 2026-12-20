<script lang="ts">
	// The course's four steps along one pencil line, each with a small drawing of its own made in the
	// same hand as the landing's: a wall with heat crossing it, a plan being measured, the wall again
	// with a new layer and a window set into it, a line falling on a chart. The drawings are made when
	// the row comes into view; with less motion they stand drawn.
	import { CURRICULUM } from './content.js';

	/** One drawing per step, in a 120 × 80 box: pencil paths. */
	const GLYPHS: string[][] = [
		// a wall in section; heat crossing it, wavering
		['M44 8 V72', 'M60 8 V72', 'M8 40 C 20 32, 28 48, 40 40 S 62 32, 68 40 S 92 48, 112 40', 'M104 34 L112 40 L104 46'],
		// a plan; a dimension line with its ticks above it
		['M22 24 H98 V70 H22 Z', 'M22 46 H62 V70', 'M22 12 H98', 'M22 8 V16', 'M98 8 V16', 'M74 70 V58'],
		// the same wall, a new layer outside it, a window seated in the layer
		['M40 8 V72', 'M54 8 V72', 'M70 8 V72', 'M54 28 H70', 'M54 48 H70', 'M58 28 V48', 'M66 28 V48'],
		// a chart's axes; the line before, high, and after, low
		['M16 10 V70 H110', 'M24 28 C 44 26, 60 30, 104 26', 'M24 56 C 44 52, 60 58, 104 52']
	];

	let row = $state<HTMLOListElement>();
	let drawn = $state(false);

	$effect(() => {
		if (!row) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			drawn = true;
			return;
		}
		const io = new IntersectionObserver(
			(es) => {
				if (es.some((e) => e.isIntersecting)) {
					drawn = true;
					io.disconnect();
				}
			},
			{ threshold: 0.15 }
		);
		io.observe(row);
		return () => io.disconnect();
	});
</script>

<ol class="flow" class:drawn bind:this={row}>
	{#each CURRICULUM.flow as f, i (f.name)}
		<li style:--i={i}>
			<svg viewBox="0 0 120 80" aria-hidden="true">
				{#each GLYPHS[i] as d, j (j)}<path {d} pathLength="1" style:--j={j} class:soft={i === 2 && j === 2} />{/each}
			</svg>
			<span class="n num">{i + 1}</span>
			<h3>{f.name}</h3>
			<p>{f.line}</p>
		</li>
	{/each}
</ol>

<style>
	.flow {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		position: relative;
	}
	/* the one line the four steps stand on */
	.flow::before {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 120px;
		height: 1px;
		background: var(--paper-ink-3);
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 1400ms cubic-bezier(0.4, 0.1, 0.2, 1);
	}
	.drawn::before {
		transform: none;
	}
	li {
		position: relative;
		padding-right: clamp(16px, 2.4vw, 40px);
		display: flex;
		flex-direction: column;
	}
	svg {
		width: 120px;
		height: 80px;
		margin-bottom: 26px;
		overflow: visible;
	}
	path {
		fill: none;
		stroke: var(--pencil);
		stroke-width: 1.4;
		stroke-linecap: round;
		stroke-linejoin: round;
		vector-effect: non-scaling-stroke;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 700ms cubic-bezier(0.4, 0.1, 0.2, 1);
		transition-delay: calc(var(--i) * 320ms + var(--j) * 140ms);
	}
	/* the new layer: the lamp's colour, the one thing the course adds to the wall */
	path.soft {
		stroke: var(--lamp-deep);
	}
	.drawn path {
		stroke-dashoffset: 0;
	}
	/* the step's mark on the line */
	li::before {
		content: '';
		position: absolute;
		left: 0;
		top: 116px;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--paper);
		border: 1px solid var(--paper-ink);
		box-sizing: border-box;
	}
	.n {
		margin-top: 34px;
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	h3 {
		margin-top: 6px;
		font-size: 22px;
	}
	p {
		margin-top: 10px;
		color: var(--paper-ink-2);
		max-width: 16em;
	}
	@media (prefers-reduced-motion: reduce) {
		.flow::before,
		path {
			transition: none;
		}
	}
	@media (max-width: 860px) {
		.flow {
			grid-template-columns: minmax(0, 1fr);
			gap: 40px;
			padding-left: 28px;
		}
		.flow::before {
			top: 0;
			bottom: 0;
			left: 4px;
			right: auto;
			width: 1px;
			height: auto;
			transform: scaleY(0);
			transform-origin: top;
		}
		.drawn::before {
			transform: none;
		}
		li::before {
			left: -28px;
			top: 4px;
		}
		svg {
			width: 96px;
			height: 64px;
			margin-bottom: 4px;
		}
		.n {
			margin-top: 0;
		}
		p {
			max-width: 28em;
		}
	}
</style>
