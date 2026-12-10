<script lang="ts">
	// The building, drawn. Every group of the model is a <g> that the pose moves; the camera is one
	// transform around them all. The sheet is a square of 1000, so a place on it is a percentage of
	// the box, and the words that name the parts are plain HTML laid over the drawing.
	import { pr } from './kit.js';
	import { model } from './model.js';
	import { FOCUS, TAGS, type Pose } from './pose.js';

	let { pose, still = false }: { pose: Pose; still?: boolean } = $props();

	const n = (v: number) => Math.round(v * 100) / 100;
	const camera = $derived(`translate(500 500) scale(${n(pose.cam[2])}) translate(${n(-pose.cam[0])} ${n(-pose.cam[1])})`);
	const back = $derived(pose.focus < 0 ? null : FOCUS[pose.focus]);

	const place = (at: [number, number, number], on: string) => {
		const o = pose.off[on];
		const p = pr([at[0] + o[0], at[1] + o[1], at[2] + o[2]]);
		return [50 + ((p[0] - pose.cam[0]) * pose.cam[2]) / 10, 50 + ((p[1] - pose.cam[1]) * pose.cam[2]) / 10];
	};
</script>

<div class="sheet" class:still>
	<svg viewBox="0 0 1000 1000" role="img" aria-labelledby="sx-drawing-title">
		<title id="sx-drawing-title">낡은 삼층 건물의 등각 분해도. 벽에는 기밀층과 외단열과 외장 마감이, 창에는 세 겹 유리의 새 창이, 옥상에는 단열과 태양광 패널이, 천장 속에는 환기장치가 놓인다.</title>
		<g transform={camera}>
			{#each model as g (g.id)}
				{@const o = pr(pose.off[g.id])}
				{@const a = pose.op[g.id]}
				<g transform="translate({n(o[0])} {n(o[1])})" opacity={a < 1 ? n(a) : undefined} visibility={a <= 0 ? 'hidden' : undefined} class:back={back !== null && !back.includes(g.id)}>
					<g id="sx-{g.id}" class="m-{g.mat}">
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
		{#each TAGS as tag (tag.text)}
			{@const p = place(tag.at, tag.on)}
			<span class="tag {tag.side} {tag.narrow ? `n${tag.narrow}` : ''}" class:on={pose.rest && pose.step === tag.step} style:left="{n(p[0])}%" style:top="{n(p[1])}%">{tag.text}</span>
		{/each}
	</div>
</div>

<style>
	.sheet {
		position: relative;
		width: 100%;
		aspect-ratio: 1;
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}

	/* a material is three tones: its top, its front, its end */
	.m-old {
		--a: #fafbfb;
		--b: #e3e7e9;
		--c: #ccd3d7;
	}
	.m-ins {
		--a: #f9de82;
		--b: #f0be2c;
		--c: #d8a51c;
	}
	.m-mem {
		--a: #ffffff;
		--b: #f6f7f8;
		--c: #e4e8ea;
	}
	.m-fin {
		--a: #dfe3e6;
		--b: #c6cdd1;
		--c: #a9b2b8;
	}
	.m-win {
		--a: #6a7279;
		--b: #40474d;
		--c: #2c3237;
	}
	.m-eq {
		--a: #e6eaec;
		--b: #c5cdd2;
		--c: #a7b1b8;
	}

	path {
		vector-effect: non-scaling-stroke;
		stroke: var(--sx-ink);
		stroke-linejoin: round;
		stroke-linecap: round;
		fill-rule: evenodd;
		transition:
			fill 0.3s linear,
			stroke 0.3s linear;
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
		fill: var(--sx-ink);
	}
	.g {
		fill: #b9ccd3;
	}
	.i {
		fill: #2b3136;
	}
	.y {
		fill: var(--sx-heat);
	}
	.p {
		fill: #27303a;
	}
	.s {
		fill: #dfe3e6;
	}
	.n {
		fill: none;
	}

	.x {
		stroke: none;
	}
	.f {
		stroke: #aab2b8;
		stroke-width: 0.5px;
	}
	.j {
		stroke: var(--sx-heat-ink);
		stroke-width: 0.6px;
	}
	.w {
		stroke: #7d8a97;
		stroke-width: 0.6px;
	}
	.m {
		stroke: var(--sx-soft);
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
		stroke-width: 1.7px;
	}

	.measure {
		font-family: 'IBM Plex Mono', ui-monospace, monospace;
		font-size: 5px;
		text-anchor: middle;
		fill: var(--sx-soft);
	}

	/* what a step sets back: the paper's own tone, and pale lines */
	.back > g {
		--a: var(--sx-paper);
		--b: var(--sx-paper);
		--c: var(--sx-paper);
	}
	.back path {
		stroke: #cdd2d6;
	}
	.back :is(.f, .j, .w, .h) {
		stroke: transparent;
	}
	.back :is(.k, .g, .i, .y, .p, .s) {
		fill: var(--sx-paper);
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
		font-weight: 500;
		line-height: 1.35;
		white-space: nowrap;
		color: var(--sx-ink);
		background: var(--sx-paper);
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

	@media (max-width: 899px) {
		.tag {
			padding: 0 5px 1px;
		}
		.tag.nl {
			transform: translate(calc(-100% - 6px), -50%);
		}
		.tag.nr {
			transform: translate(6px, -50%);
		}
	}

	.still path,
	.still .tag {
		transition: none;
	}
	@media (prefers-reduced-motion: reduce) {
		path,
		.tag {
			transition: none;
		}
	}
</style>
