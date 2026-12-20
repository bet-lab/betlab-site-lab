<script lang="ts">
	// 함께하는 기관: one picture, large — a public building's wall being wrapped in insulation, a new
	// window set into it, the neighbourhood behind — with the four kinds of place looped in pencil on
	// the part of the work each one does, and listed, numbered, beside it on the dusk ground. The ways
	// follow on the paper.
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import Pencil from '#lib/gr-cnu/e1-drawn-v2/poc/about/Pencil.svelte';
	import { SITE_MARKS, bind, sentences } from '#lib/gr-cnu/e1-drawn-v2/poc/about/copy.js';
	import { STORIES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { PARTNERS } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const story = STORIES.find((s) => s.photo.name === 'n/n2.webp')!;
	const W = 1200;
	const H = 800;

	/** a loop drawn by hand around a part of the picture: an ellipse that does not quite close */
	function loop([cx, cy, rx, ry, turn]: [number, number, number, number, number]) {
		const pts: string[] = [];
		const n = 72;
		const t = (turn * Math.PI) / 180;
		for (let i = 0; i <= n + 6; i++) {
			const a = (i / n) * Math.PI * 2 - 2.2;
			// the hand wavers slowly, and runs a little wide as it passes where it began
			const wob = 1 + 0.025 * Math.sin((i / n) * Math.PI * 6 + 1) + (i > n ? ((i - n) / 6) * 0.07 : 0);
			const x = Math.cos(a) * rx * wob;
			const y = Math.sin(a) * ry * wob;
			pts.push(`${(cx + x * Math.cos(t) - y * Math.sin(t)).toFixed(1)} ${(cy + x * Math.sin(t) + y * Math.cos(t)).toFixed(1)}`);
		}
		return `M${pts.join(' L')}`;
	}
</script>

<svelte:head>
	<title>함께하는 기관 — {SITE.name}</title>
	<meta name="description" content={PARTNERS.lead} />
</svelte:head>

<div class="head">
	<div class="frame">
		<div class="words">
			<p class="crumb">소개</p>
			<h1>함께하는 기관</h1>
			<Pencil />
			<p class="lead">{#each sentences(PARTNERS.lead) as s, i (i)}<span class="s">{s}</span>{' '}{/each}</p>
			<h2 class="key-head" id="kinds-head">{PARTNERS.kindsHead}</h2>
			<ol class="kinds" aria-labelledby="kinds-head">
				{#each PARTNERS.kinds as k, i (k.name)}
					<li>
						<span class="n num">{i + 1}</span>
						<div>
							<h3>{bind(k.name)}</h3>
							<p>{k.line}</p>
						</div>
					</li>
				{/each}
			</ol>
		</div>
		<figure class="site">
			<img src={walk(story.photo.name)} alt={story.alt} decoding="async" fetchpriority="high" />
			<svg viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false">
				{#each SITE_MARKS as m (m.kind)}
					<path d={loop(m.loop)} />
				{/each}
			</svg>
			{#each SITE_MARKS as m, i (m.kind)}
				<span class="tag num" style:left="{(m.tag[0] / W) * 100}%" style:top="{(m.tag[1] / H) * 100}%" aria-hidden="true">{i + 1}</span>
			{/each}
		</figure>
	</div>
</div>

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="ways-head">
	<h2 class="rule-head" id="ways-head">{PARTNERS.waysHead}</h2>
	<ol class="ways">
		{#each PARTNERS.ways as w (w.name)}
			<li>
				<h3>{w.name}</h3>
				<p>{w.line}</p>
			</li>
		{/each}
	</ol>
</section>

<style>
	.head {
		background: var(--ground);
		color: var(--ink);
	}
	.frame {
		box-sizing: border-box;
		max-width: var(--max);
		margin-inline: auto;
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 7fr);
		gap: clamp(32px, 4vw, 64px);
		align-items: end;
		padding: calc(var(--head-h) + clamp(40px, 4.4vw, 64px)) var(--pad) clamp(48px, 5vw, 72px);
	}
	.words {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
	}
	.crumb {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		margin-bottom: 12px;
	}
	h1 {
		font-size: var(--fs-hero);
	}
	.words :global(.pa-pencil) {
		margin: 20px 0 24px;
	}
	.lead {
		color: var(--ink-2);
	}
	.s {
		display: block;
	}
	.key-head {
		align-self: stretch;
		margin-top: clamp(32px, 4vw, 56px);
		padding-bottom: 10px;
		border-bottom: 1px solid var(--rule);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		letter-spacing: 0;
	}
	.kinds {
		align-self: stretch;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.kinds li {
		display: grid;
		grid-template-columns: 1.8em minmax(0, 1fr);
		align-items: baseline;
		padding: 12px 0;
		border-bottom: 1px solid var(--rule);
	}
	.n {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--glow);
	}
	.kinds h3 {
		font-size: 17px;
		font-weight: var(--fw-item);
		letter-spacing: 0;
	}
	.kinds p {
		margin-top: 2px;
		font-size: var(--fs-small);
		color: var(--ink-2);
	}

	/* the picture at its own shape, so the loops stay on what they mark at every width */
	.site {
		position: relative;
		margin: 0;
		aspect-ratio: 3 / 2;
		background: var(--ground-2);
		overflow: hidden;
	}
	.site img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		filter: saturate(0.9);
	}
	.site svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.site path {
		fill: none;
		stroke: #f1ebdf;
		stroke-opacity: 0.92;
		stroke-width: 1.8;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
	}
	.tag {
		position: absolute;
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		margin: -12px 0 0 -12px;
		background: rgb(239 236 229 / 0.94);
		color: var(--lamp-deep);
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		line-height: 1;
	}

	.ways {
		list-style: none;
		margin: clamp(28px, 3vw, 40px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 clamp(24px, 4vw, 64px);
	}
	.ways li {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
		gap: 6px 24px;
		align-items: baseline;
		padding: 22px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.ways h3 {
		font-size: var(--fs-head);
	}
	.ways p {
		color: var(--paper-ink-2);
	}
	@media (max-width: 1100px) {
		.ways {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 960px) {
		.frame {
			grid-template-columns: minmax(0, 1fr);
		}
		.site {
			order: -1;
			margin: 0 calc(-1 * var(--pad));
		}
		.frame {
			padding-top: var(--head-h);
		}
		.words {
			padding-top: 8px;
		}
	}
	@media (max-width: 720px) {
		.s {
			display: inline;
		}
		.ways li {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
