<script lang="ts">
	// The building of the first study, drawn again in the pencil of this site: a sheet of tracing
	// paper, faces shaded in the paper's own greys, and one colour, the lamp's, for what keeps the heat
	// in (the insulation, the window's thermal break and spacer, the core of the heat recovery). A
	// step keeps its own parts and sets the rest back to bare lines. The names of the parts are plain
	// words laid over the drawing at the places they name.
	import { pr } from '../../../section/kit.js';
	import { model } from '../../../section/model.js';
	import type { Pose, Tag } from './section.js';

	let {
		pose,
		keep,
		tags,
		label
	}: {
		pose: Pose;
		/** the groups that stay in view; null keeps all */
		keep: string[] | null;
		tags: Tag[];
		/** what the drawing shows now, for a screen reader */
		label: string;
	} = $props();

	const n = (v: number) => Math.round(v * 100) / 100;
	const camera = $derived(`translate(500 500) scale(${n(pose.cam[2])}) translate(${n(-pose.cam[0])} ${n(-pose.cam[1])})`);

	const place = (at: [number, number, number], on: string) => {
		const o = pose.off[on];
		const p = pr([at[0] + o[0], at[1] + o[1], at[2] + o[2]]);
		return [50 + ((p[0] - pose.cam[0]) * pose.cam[2]) / 10, 50 + ((p[1] - pose.cam[1]) * pose.cam[2]) / 10];
	};
</script>

<div class="drawing">
	<svg viewBox="0 0 1000 1000" role="img" aria-label={label}>
		<g transform={camera}>
			{#each model as g (g.id)}
				{@const o = pr(pose.off[g.id])}
				{@const a = pose.op[g.id]}
				<g
					transform="translate({n(o[0])} {n(o[1])})"
					opacity={a < 1 ? n(Math.max(0, a)) : undefined}
					visibility={a <= 0.01 ? 'hidden' : undefined}
					class:back={keep !== null && !keep.includes(g.id)}
				>
					<g class="m-{g.mat}">
						{#each g.shapes as s, i (i)}
							<path d={s.d} class={s.c} />
						{/each}
						{#if g.texts}
							{#each g.texts as t, i (i)}
								<text transform={t.m} class="measure">{t.t}</text>
							{/each}
						{/if}
					</g>
				</g>
			{/each}
		</g>
	</svg>
	<div class="tags" aria-hidden="true">
		{#each tags as tag (tag.text)}
			{@const p = place(tag.at, tag.on)}
			<span class="tag {tag.side} {tag.narrow ? `n${tag.narrow}` : ''}" class:on={pose.rest} style:left="{n(p[0])}%" style:top="{n(p[1])}%">{tag.text}</span>
		{/each}
	</div>
</div>

<style>
	.drawing {
		/* the tracing paper the building is drawn on, and the pencil */
		--sheet: #f6f4ef;
		--pencil: #2b3037;
		--pencil-soft: #7d7669;
		position: relative;
		width: 100%;
		aspect-ratio: 1;
		overflow: hidden;
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* a material is three tones of the paper: its top, its front, its end */
	.m-old {
		--a: #faf8f4;
		--b: #e8e3d9;
		--c: #d6d0c4;
	}
	/* what keeps the heat in: the lamp */
	.m-ins {
		--a: #f4d5b4;
		--b: #e8b583;
		--c: #d69a66;
	}
	.m-mem {
		--a: #fdfcfa;
		--b: #f3f0ea;
		--c: #e4dfd5;
	}
	.m-fin {
		--a: #e2ddd2;
		--b: #cbc4b7;
		--c: #b3ab9d;
	}
	.m-win {
		--a: #6c6f73;
		--b: #474a4f;
		--c: #33363b;
	}
	.m-eq {
		--a: #ebe7df;
		--b: #cfc8bb;
		--c: #b3ab9d;
	}

	path {
		vector-effect: non-scaling-stroke;
		stroke: var(--pencil);
		stroke-linejoin: round;
		stroke-linecap: round;
		fill-rule: evenodd;
		transition:
			fill 0.35s linear,
			stroke 0.35s linear;
	}
	.a {
		fill: var(--a);
	}
	.b {
		fill: var(--b);
	}
	.c {
		fill: var(--c);
	}
	.k {
		fill: var(--pencil);
	}
	.g {
		fill: #ccd0cd;
	}
	.i {
		fill: #34383d;
	}
	.y {
		fill: var(--glow);
	}
	.p {
		fill: #2e333a;
	}
	.s {
		fill: #e2ddd2;
	}
	.n {
		fill: none;
	}

	.x {
		stroke: none;
	}
	.f {
		stroke: #b7b0a3;
		stroke-width: 0.5px;
	}
	.j {
		stroke: var(--lamp-deep);
		stroke-width: 0.6px;
	}
	.w {
		stroke: #8f8a82;
		stroke-width: 0.6px;
	}
	.m {
		stroke: var(--pencil-soft);
		stroke-width: 0.7px;
	}
	.h {
		stroke-width: 0.7px;
	}
	.d {
		stroke-width: 0.9px;
	}
	.e {
		stroke-width: 1.1px;
	}
	.o {
		stroke-width: 1.6px;
	}

	.measure {
		font-family: var(--font);
		font-variant-numeric: tabular-nums;
		font-size: 5px;
		text-anchor: middle;
		fill: var(--pencil-soft);
	}

	/* what a step sets back: the sheet's own tone and pale pencil */
	.back > g {
		--a: var(--sheet);
		--b: var(--sheet);
		--c: var(--sheet);
	}
	.back path {
		stroke: #d3cdc1;
	}
	.back :is(.f, .j, .w, .h) {
		stroke: transparent;
	}
	.back :is(.k, .g, .i, .y, .p, .s) {
		fill: var(--sheet);
	}
	.back .x {
		stroke: none;
	}

	.tags {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.tag {
		position: absolute;
		padding: 1px 6px 2px;
		font-size: 13px;
		font-weight: var(--fw-ui);
		line-height: 1.35;
		white-space: nowrap;
		color: var(--paper-ink);
		background: var(--sheet);
		opacity: 0;
		transition: opacity 0.25s linear;
	}
	.tag.on {
		opacity: 1;
	}
	.tag.t {
		transform: translate(-50%, calc(-100% - 8px));
	}
	.tag.b {
		transform: translate(-50%, 8px);
	}
	.tag.l {
		transform: translate(calc(-100% - 10px), -50%);
	}
	.tag.r {
		transform: translate(10px, -50%);
	}
	@media (max-width: 860px) {
		.tag {
			padding: 0 5px 1px;
			font-size: 12px;
		}
		.tag.nl {
			transform: translate(calc(-100% - 6px), -50%);
		}
		.tag.nr {
			transform: translate(6px, -50%);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		path,
		.tag {
			transition: none;
		}
	}
</style>
