<script lang="ts">
	// 사업단 소개: a low head, then one building cut through in pencil — the drawing the two majors read
	// together. Six marks on it, each a part of one major's line, and the list of them under it; then the
	// aim and the two other things the programme does, and the four teams.
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';
	import { REVEAL } from '#lib/gr-cnu/e1-drawn-v2/walk/copy.js';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import HeadRow from '#lib/gr-cnu/e1-drawn-v2/poc/about/HeadRow.svelte';
	import SectionDrawing from '#lib/gr-cnu/e1-drawn-v2/poc/about/SectionDrawing.svelte';
	import { READINGS, bind } from '#lib/gr-cnu/e1-drawn-v2/poc/about/copy.js';
	import { INTRO } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const [one, ...rest] = INTRO.does;
</script>

<svelte:head>
	<title>사업단 소개 — {SITE.name}</title>
	<meta name="description" content={INTRO.lead} />
</svelte:head>

<HeadRow title={INTRO.title} lead={INTRO.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="read-head">
	<div class="intro">
		<h2 class="sec-title" id="read-head">{one.head}</h2>
		<p><span class="s">{bind(one.line)}</span> <span class="s">{INTRO.majorsLead}</span></p>
	</div>
	<figure>
		<SectionDrawing readings={READINGS} />
		<figcaption class="sr">세 층 건물의 단면을 연필로 그린 그림. 벽 바깥을 감싼 단열과 그 안에 앉힌 창, 옥상의 태양광 그늘막과 정원, 가운데 층의 환기 장치와 공기 흐름, 골목의 히트펌프, 옆의 골목과 나무와 이웃집이 함께 그려져 있다.</figcaption>
	</figure>
	<ol class="readings">
		{#each READINGS as r, i (r.part)}
			<li>
				<span class="n num">{i + 1}</span>
				<div>
					<h3>{r.part}</h3>
					<p class="line">{r.line}</p>
					<p class="major">{r.major}</p>
				</div>
			</li>
		{/each}
	</ol>
</section>

<section class="body" aria-labelledby="aim-head">
	<h2 class="rule-head" id="aim-head">{INTRO.aimHead}</h2>
	<div class="aim">
		<p class="motto"><Lines lines={REVEAL.title} /></p>
		<ul class="does">
			{#each rest as d (d.head)}
				<li>
					<h3>{d.head}</h3>
					<p>{bind(d.line)}</p>
				</li>
			{/each}
		</ul>
	</div>
</section>

<section class="body" aria-labelledby="teams-head">
	<h2 class="rule-head" id="teams-head">{INTRO.teamsHead}</h2>
	<p class="teams-lead">{INTRO.teamsLead}</p>
	<ul class="teams">
		{#each INTRO.teams as t (t.name)}
			<li>
				<h3>{t.name}</h3>
				<p>{t.line}</p>
			</li>
		{/each}
	</ul>
</section>

<style>
	.intro {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: clamp(16px, 4vw, 64px);
		align-items: baseline;
		margin-bottom: clamp(24px, 3vw, 40px);
	}
	.intro p {
		color: var(--paper-ink-2);
	}
	.s {
		display: block;
	}
	figure {
		margin: 0;
	}
	.readings {
		list-style: none;
		margin: clamp(28px, 3vw, 40px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0 clamp(24px, 3vw, 48px);
	}
	.readings li {
		display: grid;
		grid-template-columns: 1.6em minmax(0, 1fr);
		align-items: baseline;
		padding: 16px 0 18px;
		border-top: 1px solid var(--paper-rule);
	}
	.n {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--lamp-deep);
	}
	.readings h3 {
		font-size: 17px;
		font-weight: var(--fw-item);
		letter-spacing: 0;
	}
	.line {
		margin-top: 2px;
	}
	.major {
		margin-top: 6px;
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.aim {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: clamp(24px, 4vw, 64px);
		margin-top: clamp(28px, 3.4vw, 44px);
	}
	.motto {
		font-size: var(--fs-reveal);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.does {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 48px);
		align-self: end;
	}
	.does li,
	.teams li {
		border-top: 1px solid var(--paper-ink-3);
		padding-top: 18px;
	}
	.does h3 {
		font-size: 20px;
	}
	.does p,
	.teams p,
	.teams-lead {
		margin-top: 8px;
		color: var(--paper-ink-2);
	}
	.teams-lead {
		margin-top: 20px;
		max-width: var(--measure);
	}
	.teams {
		list-style: none;
		margin: clamp(28px, 3vw, 40px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(20px, 3vw, 48px);
	}
	.teams h3 {
		font-size: 18px;
	}
	@media (max-width: 1100px) {
		.readings {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.teams {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 860px) {
		.intro,
		.aim {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 560px) {
		.readings,
		.does,
		.teams {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
