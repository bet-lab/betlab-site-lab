<script lang="ts">
	// 사업단 소개, drafted from the programme's plan: why it was set up (three facts and what follows from
	// them), its aim and the person it raises on the dusk ground, the three ways it teaches, the steps a
	// student takes with a picture of each, the loop it makes with the region, and the four teams.
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';
	import { REVEAL } from '#lib/gr-cnu/e1-drawn-v2/walk/copy.js';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { POSTS } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { ABOUT_D as A } from '#lib/gr-cnu/e1-drawn-v2/poc/about/intro.js';
	import { bind } from '#lib/gr-cnu/e1-drawn-v2/poc/about/copy.js';
	import { SITE, own, to, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const steps = A.steps.map((s) => ({ ...s, post: POSTS.find((p) => p.id === s.photo)! }));
	/** where each word of the loop sits on the ring: top, right, bottom, left, read clockwise */
	const SPOTS = ['t', 'r', 'b', 'l'] as const;
	/** a chevron at each quarter between two words, its tip on the ring and pointing clockwise */
	const TICKS = [-45, 45, 135, 225].map((deg) => {
		const a = (deg * Math.PI) / 180;
		const [cx, cy, r] = [50, 50, 45.8];
		const [px, py] = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
		const [tx, ty] = [-Math.sin(a), Math.cos(a)];
		const [nx, ny] = [Math.cos(a), Math.sin(a)];
		const arm = (k: number) => `${(px - 2.6 * tx + k * 1.9 * nx).toFixed(2)} ${(py - 2.6 * ty + k * 1.9 * ny).toFixed(2)}`;
		return `M${arm(1)} L${px.toFixed(2)} ${py.toFixed(2)} L${arm(-1)}`;
	});
</script>

<svelte:head>
	<title>사업단 소개 — {SITE.name}</title>
	<meta name="description" content={A.lead} />
</svelte:head>

<PageHead title={A.title} lead={A.lead} picture={{ src: walk('d/k0d.webp'), alt: REVEAL.alt, pos: '70% 50%' }} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="why-head">
	<h2 class="rule-head" id="why-head">{A.whyHead}</h2>
	<ol class="facts">
		{#each A.why as f (f.key)}
			<li>
				<span class="key">{f.key}</span>
				<p>{bind(f.line)}</p>
			</li>
		{/each}
	</ol>
	<p class="then"><Lines lines={A.whyThen} /></p>
</section>

<section class="vision" aria-labelledby="vision-head">
	<div class="in">
		<h2 class="dark-head" id="vision-head">{A.visionHead}</h2>
		<p class="motto"><Lines lines={REVEAL.title} /></p>
		<div class="person">
			<h3>{A.personHead}</h3>
			<p>{A.person}</p>
		</div>
	</div>
</section>

<section class="body" aria-labelledby="ways-head">
	<h2 class="rule-head" id="ways-head">{A.waysHead}</h2>
	<ol class="ways">
		{#each A.ways as w, i (w.key)}
			<li>
				<p class="big"><span class="n num" aria-hidden="true">{i + 1}</span>{w.key}</p>
				<h3>{w.head}</h3>
				<p>{bind(w.line)}</p>
			</li>
		{/each}
	</ol>
</section>

<section class="body" aria-labelledby="steps-head">
	<h2 class="rule-head" id="steps-head">{A.stepsHead}</h2>
	<ol class="steps">
		{#each steps as s, i (s.key)}
			<li>
				<figure><img src={own(s.post.photo)} alt={s.post.alt} loading="lazy" decoding="async" /></figure>
				<p class="key"><span class="num">{i + 1}</span> {s.key}</p>
				<h3>{s.head}</h3>
				<p>{bind(s.line)}</p>
			</li>
		{/each}
	</ol>
	<a class="more under" href={to(A.stepsMore.path)}>{A.stepsMore.label}</a>
</section>

<section class="body region" aria-labelledby="region-head">
	<div class="words">
		<h2 class="rule-head" id="region-head">{A.regionHead}</h2>
		<p class="title"><Lines lines={A.regionTitle} /></p>
		<p class="say">{A.regionLine}</p>
		<a class="more under" href={to(A.regionMore.path)}>{A.regionMore.label}</a>
	</div>
	<figure class="loop">
		<svg viewBox="0 0 100 100" aria-hidden="true">
			<path class="ring" d="M50 4.2 C 75.6 4, 96 24.6, 95.8 50.3 S 75.2 96.1, 49.6 95.8 S 4.1 75.4, 4.3 49.8 S 24.8 4.4, 50 4.2" />
			<path class="ring faint" d="M50.6 4.9 C 76 5.1, 95.3 25.4, 95.1 49.6 S 74.6 95.4, 50.2 95.1 S 4.8 74.8, 5 50.4 S 25.6 5, 50.6 4.9" />
			<!-- the way round: a small chevron on the ring between each two words, pointing on -->
			{#each TICKS as d (d)}<path class="tick" {d} />{/each}
			<circle cx="50" cy="4.2" r="1.5" /><circle cx="95.8" cy="50" r="1.5" /><circle cx="50" cy="95.8" r="1.5" /><circle cx="4.3" cy="50" r="1.5" />
		</svg>
		<ol>
			{#each A.loop as l, i (l.key)}
				<li class={SPOTS[i]}><b>{l.key}</b><span>{l.line}</span></li>
			{/each}
		</ol>
	</figure>
</section>

<section class="body" aria-labelledby="teams-head">
	<h2 class="rule-head" id="teams-head">{A.teamsHead}</h2>
	<p class="say lead">{A.teamsLead}</p>
	<ul class="teams">
		{#each A.teams as t (t.name)}
			<li>
				<h3>{t.name}</h3>
				<p>{t.line}</p>
			</li>
		{/each}
	</ul>
</section>

<style>
	.key,
	.n {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	h3 {
		font-size: 20px;
		font-weight: var(--fw-item);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	li p:not(.big, .key) {
		margin-top: 10px;
		color: var(--paper-ink-2);
	}

	/* why: three facts side by side, then what follows from them, large */
	.facts,
	.ways,
	.steps,
	.teams {
		list-style: none;
		margin: clamp(32px, 4vw, 48px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 48px);
	}
	.facts li {
		border-top: 1px solid var(--paper-ink-3);
		padding-top: 16px;
	}
	.facts li p {
		margin-top: 8px;
		font-size: 19px;
		line-height: 1.55;
		color: var(--paper-ink);
	}
	.then {
		margin-top: clamp(48px, 6vw, 80px);
		font-size: var(--fs-reveal);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}

	/* the aim on the dusk ground, as the landing ends on it, and the person it raises below */
	.vision {
		background: var(--ground);
		color: var(--ink);
	}
	.vision .in {
		box-sizing: border-box;
		max-width: var(--max);
		margin: 0 auto;
		padding: var(--gap-sec) var(--pad);
	}
	.dark-head {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		letter-spacing: 0;
		line-height: 1.5;
		padding-bottom: 12px;
		border-bottom: 1px solid var(--rule);
	}
	.motto {
		margin-top: clamp(32px, 4vw, 56px);
		font-size: var(--fs-hero);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.person {
		margin-top: clamp(48px, 6vw, 80px);
		padding-top: 20px;
		border-top: 1px solid var(--rule);
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
		gap: clamp(16px, 3vw, 48px);
		align-items: baseline;
	}
	.person h3 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		color: var(--glow);
	}
	.person p {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
		color: var(--ink);
		max-width: 26em;
	}

	/* the three ways, each word large over its line */
	.ways li {
		border-top: 1px solid var(--paper-ink);
		padding-top: 20px;
	}
	.big {
		display: flex;
		align-items: baseline;
		gap: 12px;
		font-size: var(--fs-reveal);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: 1.2;
	}
	.ways h3 {
		margin-top: 20px;
	}

	/* the steps: a picture of each, its name, what is done */
	.steps figure {
		margin: 0;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		background: var(--paper-rule);
	}
	.steps img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.steps .key {
		margin-top: 16px;
	}
	.steps h3 {
		margin-top: 6px;
	}

	/* the region: the words on the left, the loop on the right */
	.region {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		gap: clamp(32px, 5vw, 80px);
		align-items: center;
	}
	.region .title {
		margin-top: clamp(24px, 3vw, 40px);
		font-size: var(--fs-reveal);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.say {
		margin-top: 20px;
		color: var(--paper-ink-2);
		max-width: var(--measure);
	}
	.loop {
		position: relative;
		margin: 0 auto;
		width: min(100%, 480px);
		aspect-ratio: 1;
	}
	.loop svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		fill: none;
		stroke: var(--pencil);
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.ring {
		stroke-width: 0.45;
	}
	.ring.faint {
		stroke-width: 0.3;
		opacity: 0.45;
	}
	.tick {
		stroke-width: 0.5;
	}
	.loop circle {
		fill: var(--lamp-deep);
		stroke: none;
	}
	.loop ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.loop li {
		position: absolute;
		display: grid;
		gap: 4px;
		width: 9.5em;
		font-size: var(--fs-small);
	}
	.loop b {
		font-size: 20px;
		font-weight: var(--fw-item);
		letter-spacing: var(--ls-head);
	}
	.loop li span {
		color: var(--paper-ink-2);
		line-height: 1.5;
	}
	.loop .t {
		top: 10%;
		left: 50%;
		translate: -50% 0;
		text-align: center;
	}
	.loop .b {
		bottom: 10%;
		left: 50%;
		translate: -50% 0;
		text-align: center;
	}
	.loop .r {
		top: 50%;
		right: 9%;
		translate: 0 -50%;
		text-align: right;
	}
	.loop .l {
		top: 50%;
		left: 9%;
		translate: 0 -50%;
	}

	/* the teams: one line on how they work together, then the four */
	.say.lead {
		margin-top: clamp(24px, 3vw, 32px);
	}
	.teams {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
	.teams li {
		border-top: 1px solid var(--paper-ink-3);
		padding-top: 20px;
	}
	.teams h3 {
		font-size: 18px;
	}

	@media (max-width: 1100px) {
		.teams {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 860px) {
		.facts,
		.ways,
		.person,
		.region {
			grid-template-columns: minmax(0, 1fr);
		}
		/* one column under the section's own rule: the first item's rule would sit right under it */
		.facts li:first-child,
		.ways li:first-child {
			border-top: 0;
			padding-top: 0;
		}
		.steps {
			grid-template-columns: minmax(0, 1fr);
			gap: 40px;
		}
		.steps li {
			display: grid;
			grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
			column-gap: 20px;
			align-content: start;
		}
		.steps figure {
			grid-row: 1 / span 3;
		}
		.steps .key {
			margin-top: 0;
		}
	}
	@media (max-width: 560px) {
		.teams {
			grid-template-columns: minmax(0, 1fr);
		}
		.loop li {
			width: 8.4em;
		}
		.loop b {
			font-size: 18px;
		}
	}
</style>
