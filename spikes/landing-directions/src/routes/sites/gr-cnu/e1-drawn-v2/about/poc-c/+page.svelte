<script lang="ts">
	// 사업단 소개: the four teams that run the programme are four sheets of tracing paper laid over one
	// another on the dusk window, not boxes in a chart; where they overlap the paper thickens, and the
	// aim is the sheet taped on top of them all. Below, on the paper, what the programme does and the
	// two majors it joins, each on its own sheet.
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';
	import { REVEAL } from '#lib/gr-cnu/e1-drawn-v2/walk/copy.js';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import Pencil from '#lib/gr-cnu/e1-drawn-v2/poc/about/Pencil.svelte';
	import { bind } from '#lib/gr-cnu/e1-drawn-v2/poc/about/copy.js';
	import { INTRO } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	/** where each team's sheet lies on the window, and which corner of it shows its words */
	const SPOTS = ['nw', 'ne', 'sw', 'se'] as const;
</script>

<svelte:head>
	<title>사업단 소개 — {SITE.name}</title>
	<meta name="description" content={INTRO.lead} />
</svelte:head>

<div class="head">
	<div class="frame">
		<div class="words">
			<p class="crumb">소개</p>
			<h1>사업단 소개</h1>
			<Pencil />
			<p class="lead">{INTRO.lead}</p>
			<div class="key">
				<h2 id="teams-head">{INTRO.teamsHead}</h2>
				<p>{INTRO.teamsLead}</p>
			</div>
		</div>
		<div class="desk">
			<img src={walk('d/k0cd.webp')} alt={REVEAL.alt} decoding="async" fetchpriority="high" />
			<div class="layers">
				<ul class="teams" aria-labelledby="teams-head">
					{#each INTRO.teams as t, i (t.name)}
						<li class="pa-trace team {SPOTS[i]}">
							<div class="t">
								<h3>{t.name}</h3>
								<p>{t.line}</p>
							</div>
						</li>
					{/each}
				</ul>
				<div class="pa-trace pa-tape aim">
					<p class="aim-head">{INTRO.aimHead}</p>
					<p class="motto"><Lines lines={REVEAL.title} /></p>
				</div>
			</div>
		</div>
	</div>
</div>

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="does-head">
	<h2 class="rule-head" id="does-head">하는 일</h2>
	<ol class="does">
		{#each INTRO.does as d, i (d.head)}
			<li class="sheet">
				<span class="n num">{i + 1}</span>
				<h3>{d.head}</h3>
				<p>{bind(d.line)}</p>
			</li>
		{/each}
	</ol>
</section>

<section class="body" aria-labelledby="majors-head">
	<h2 class="rule-head" id="majors-head">{INTRO.majorsHead}</h2>
	<div class="sheet majors">
		<p class="say">{INTRO.majorsLead}</p>
		<ul>
			{#each INTRO.majors as m (m.name)}
				<li>
					<h3>{m.name}</h3>
					<p>{m.line}</p>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.head {
		background: var(--ground);
		color: var(--ink);
		overflow: hidden;
	}
	.frame {
		box-sizing: border-box;
		max-width: var(--max);
		margin-inline: auto;
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 7fr);
		gap: clamp(32px, 4.4vw, 72px);
		padding: calc(var(--head-h) + clamp(40px, 4.4vw, 64px)) var(--pad) clamp(48px, 5vw, 72px);
		align-items: end;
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
		max-width: 26em;
	}
	.key {
		margin-top: clamp(40px, 6vw, 88px);
		padding-top: 14px;
		border-top: 1px solid var(--rule);
	}
	.key h2 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		letter-spacing: 0;
	}
	.key p {
		margin-top: 6px;
		color: var(--ink-2);
		font-size: var(--fs-small);
	}

	/* the window, and the sheets laid on it */
	.desk {
		position: relative;
		min-height: clamp(520px, 44vw, 640px);
		background: var(--ground-2);
	}
	.desk img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 50%;
		filter: saturate(0.85) brightness(0.8);
	}
	.layers {
		position: absolute;
		inset: 7% 6%;
	}
	.teams {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.team {
		position: absolute;
		width: 55%;
		height: 50%;
		display: flex;
		background: rgb(239 236 229 / 0.62);
		-webkit-backdrop-filter: blur(1.5px);
		backdrop-filter: blur(1.5px);
	}
	.nw {
		left: 0;
		top: 0;
		align-items: flex-start;
	}
	.ne {
		left: 45%;
		top: 4%;
		justify-content: flex-end;
		align-items: flex-start;
	}
	.sw {
		left: 3%;
		top: 49%;
		align-items: flex-end;
	}
	.se {
		left: 43%;
		top: 52%;
		height: 48%;
		justify-content: flex-end;
		align-items: flex-end;
	}
	.t {
		width: 62%;
		padding: clamp(14px, 1.6vw, 22px);
		box-sizing: border-box;
	}
	.team h3 {
		font-size: 17px;
		font-weight: var(--fw-item);
		letter-spacing: 0;
	}
	.team p {
		margin-top: 4px;
		font-size: var(--fs-small);
		line-height: 1.55;
		color: var(--paper-ink-2);
	}
	.aim {
		position: absolute;
		left: 23%;
		top: 30%;
		width: 54%;
		height: 41%;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: clamp(18px, 2.4vw, 36px);
		background: rgb(239 236 229 / 0.92);
	}
	.aim-head {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
	}
	.motto {
		margin-top: 10px;
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}

	/* the paper below: each part on its own sheet */
	.does {
		list-style: none;
		margin: clamp(28px, 3vw, 40px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(16px, 2vw, 28px);
	}
	.sheet {
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		padding: clamp(22px, 2.6vw, 36px);
	}
	.n {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.does h3 {
		margin-top: 10px;
		font-size: 20px;
	}
	.does p,
	.majors li p {
		margin-top: 8px;
		color: var(--paper-ink-2);
	}
	.majors {
		margin-top: clamp(28px, 3vw, 40px);
	}
	.say {
		font-size: 20px;
		letter-spacing: var(--ls-head);
		line-height: 1.55;
	}
	.majors ul {
		list-style: none;
		margin: clamp(24px, 3vw, 36px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.majors li {
		padding: 18px clamp(20px, 3vw, 44px) 4px 0;
		border-top: 1px solid var(--paper-ink-3);
	}
	.majors li + li {
		padding-left: clamp(20px, 3vw, 44px);
		border-left: 1px solid var(--paper-rule);
	}
	.majors h3 {
		font-size: var(--fs-head);
	}

	@media (max-width: 1100px) {
		.t {
			width: 74%;
		}
	}
	@media (max-width: 960px) {
		.frame {
			grid-template-columns: minmax(0, 1fr);
		}
		.key {
			margin-top: 28px;
		}
	}
	/* on a narrow screen the sheets lie one on the next down the window, each a little off the last */
	@media (max-width: 720px) {
		.desk {
			min-height: 0;
			margin-inline: calc(-1 * var(--pad));
			padding: 28px var(--pad) 32px;
		}
		.layers {
			position: relative;
			inset: auto;
			display: flex;
			flex-direction: column;
		}
		.aim {
			position: relative;
			order: -1;
			left: auto;
			top: auto;
			width: 94%;
			height: auto;
			z-index: 1;
		}
		.team {
			position: relative;
			left: auto;
			top: auto;
			width: 88%;
			height: auto;
			margin-top: -12px;
		}
		.teams li:nth-child(even) {
			margin-left: 12%;
		}
		.t {
			width: 100%;
			padding-top: 26px;
		}
		.does,
		.majors ul {
			grid-template-columns: minmax(0, 1fr);
		}
		.majors li + li {
			padding-left: 0;
			border-left: 0;
		}
	}
</style>
