<script lang="ts">
	// One member's page. It opens like an area's page: a scene, still moving, in the frame on the
	// right — the scene of the first area the member's papers are in, or the lab's own when there
	// are none — and the member's words on the left, over the list of all members. Then only what
	// the record holds for this member: the areas, the group leader's education and teaching, the
	// members they have written with, and their publications by year. Nothing stands in for what is
	// not there.
	import Band from '../Band.svelte';
	import Stage from '../Stage.svelte';
	import WorkRow from '../WorkRow.svelte';
	import { getSite } from '../context.js';
	import { e3, sceneLabel } from '../copy.js';
	import { sceneOf, type SceneId } from '../scenes.js';
	import { t } from '#lib/site/copy.js';
	import { leader } from '#lib/site/facts.js';
	import { areasOf, coauthorsOf, people, worksBy, type Person } from '#lib/site/people.js';
	import { topics } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';

	let { person }: { person: Person } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const isLeader = $derived(person.group === 'faculty');
	const areas = $derived(areasOf(person).map((id) => topics.find((x) => x.id === id)!));
	const scene: SceneId = $derived(areas.length ? sceneOf[areas[0].id] : 'open');
	const coauthors = $derived(coauthorsOf(person));
	const years = $derived.by(() => {
		const by: { year: number; items: Work[] }[] = [];
		for (const w of worksBy(person)) {
			const last = by.at(-1);
			if (last && last.year === w.year) last.items.push(w);
			else by.push({ year: w.year, items: [w] });
		}
		return by;
	});
</script>

<svelte:head>
	<title>{person.name} · betlab</title>
	<meta name="description" content="{person.name}, {person.role}{person.interest ? `. ${person.interest}` : ''}" />
</svelte:head>

<section class="opening">
	<div class="frame">
		{#key scene}
			<Stage id={scene} label={sceneLabel[scene][lang]} eager sizes="(max-aspect-ratio: 1/1) 100vw, 58vw" vt="e3-scene" class="fill" />
		{/key}
	</div>
	<div class="side">
		<div class="words" lang="en">
			<p class="role hg">{person.role}</p>
			<h1 class="hg">{person.name}</h1>
			{#if person.interest}<p class="about hg">{person.interest}</p>{/if}
			{#if isLeader}
				<p class="about hg">{leader.affiliation}</p>
			{/if}
			{#if person.email}
				<p class="mail hg"><a class="act" href="mailto:{person.email}">{person.email}</a></p>
			{/if}
		</div>
		<ol class="index" lang="en" aria-label={t.members[lang]}>
			{#each people as q (q.slug)}
				<li class="hg" class:on={q.slug === person.slug}>
					<a href={site.to(`people/${q.slug}/`)} aria-current={q.slug === person.slug ? 'page' : undefined}>
						<span>{q.name}</span>
					</a>
				</li>
			{/each}
		</ol>
	</div>
</section>

{#if areas.length}
	<section class="pad block areas">
		<h2 class="cap hg">{t.areas[lang]}</h2>
		<ul>
			{#each areas as x (x.id)}
				<li class="hg">
					<a href={site.to(`research/${x.slug}/`)}>
						<span class="name" lang="en">{x.name}</span>
						<span class="about">{x.about[lang]}</span>
						<Band id={sceneOf[x.id]} sizes="(max-width: 900px) 100vw, 50vw" class="strip" />
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if isLeader}
	<section class="pad block cols">
		<div class="hg">
			<h2 class="cap">{t.education[lang]}</h2>
			<dl class="ln" lang="en">
				{#each leader.education as [year, what] (year)}
					<div>
						<dt class="when">{year}</dt>
						<dd>{what}</dd>
					</div>
				{/each}
			</dl>
		</div>
		<div class="hg">
			<h2 class="cap">{t.teaching[lang]}</h2>
			<p class="sub">{t.undergraduate[lang]}</p>
			<ul lang="en">
				{#each leader.teaching.undergraduate as c (c)}
					<li>{c}</li>
				{/each}
			</ul>
			<p class="sub">{t.graduate[lang]}</p>
			<ul lang="en">
				{#each leader.teaching.graduate as c (c)}
					<li>{c}</li>
				{/each}
			</ul>
		</div>
	</section>
{/if}

{#if coauthors.length}
	<section class="pad block with">
		<h2 class="cap hg">{e3.writtenWith[lang]}</h2>
		<ul lang="en">
			{#each coauthors as q (q.slug)}
				<li class="hg">
					<a href={site.to(`people/${q.slug}/`)}>
						<span class="who">{q.name}</span>
						<span class="r">{q.role}</span>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if years.length}
	<section class="pad block papers">
		<h2 class="cap hg">{e3.papers[lang]}</h2>
		{#each years as group (group.year)}
			<section class="year">
				<h3 class="hg">{group.year}</h3>
				<ul class="ln">
					{#each group.items as w (w.title + w.venue)}
						<WorkRow work={w} />
					{/each}
				</ul>
			</section>
		{/each}
	</section>
{/if}

<div class="end"></div>

<style>
	/* ---------- the opening: an area page's frame ---------- */
	.opening {
		position: relative;
		height: 100svh;
		min-height: 600px;
		--ft: calc(var(--head) + 8px);
		--fr: var(--gut);
		--fb: 28px;
		--fl: 42vw;
	}
	.frame {
		position: absolute;
		top: var(--ft);
		right: var(--fr);
		bottom: var(--fb);
		left: var(--fl);
		border-radius: 4px;
		overflow: hidden;
	}
	.frame :global(.fill) {
		position: absolute;
		inset: 0;
	}
	.side {
		position: absolute;
		left: var(--gut);
		top: var(--ft);
		bottom: var(--fb);
		width: calc(var(--fl) - var(--gut) - 56px);
	}
	.words {
		padding-top: clamp(12px, 6svh, 64px);
		animation: rise 0.7s var(--ease) both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(14px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.words {
			animation: none;
		}
	}
	.role {
		font-size: 15px;
		line-height: 1.45;
		font-weight: 500;
		color: var(--ink-3);
		text-wrap: balance;
	}
	h1 {
		margin-top: 12px;
		font-size: var(--t-1);
		line-height: 1.06;
	}
	.words .about {
		margin-top: 16px;
		max-width: 24em;
		font-size: 18px;
		line-height: 1.45;
		text-wrap: balance;
	}
	.words .about + .about {
		margin-top: 6px;
	}
	.mail {
		margin-top: 14px;
	}
	.index {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
	}
	/* the lines go with the names, so they fade with them under the head line */
	.index li:first-child a {
		border-top: 1px solid var(--line);
	}
	.index a {
		position: relative;
		display: block;
		padding: 9px 0 10px;
		border-bottom: 1px solid var(--line);
		font-size: 14.5px;
		font-weight: 500;
		color: var(--ink-3);
		transition: color 0.3s var(--ease);
	}
	.index a:hover,
	.index .on a {
		color: var(--ink);
	}
	.index .on a::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -1px;
		height: 1px;
		background: var(--ink);
	}

	/* ---------- what follows ---------- */
	.block {
		margin-top: clamp(88px, 9vw, 136px);
	}

	.areas ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 clamp(28px, 4vw, 64px);
	}
	.areas a {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		grid-template-rows: auto 1fr;
		gap: 4px 24px;
		padding: 22px 0;
		border-bottom: 1px solid var(--line);
	}
	.areas .name {
		font-size: var(--t-3);
		line-height: 1.25;
		font-weight: 400;
		letter-spacing: -0.012em;
	}
	.areas .about {
		grid-column: 1;
		font-size: 14.5px;
		line-height: 1.5;
		color: var(--ink-3);
	}
	.areas :global(.strip) {
		grid-column: 2;
		grid-row: 1 / span 2;
		height: 112px;
	}
	.areas a:hover .name {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.areas a:hover :global(.strip .fg) {
		transform: translateY(-4%);
	}

	.cols {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 48px clamp(28px, 4vw, 64px);
	}
	dl > div {
		display: grid;
		grid-template-columns: 4.6em minmax(0, 1fr);
		gap: 14px;
		padding: 13px 0 14px;
	}
	dd {
		margin: 0;
		font-size: 15px;
		line-height: 1.5;
	}
	.sub {
		margin: 18px 0 6px;
		font-size: 14px;
		font-weight: 500;
		color: var(--ink-3);
	}
	.cols ul li {
		padding: 5px 0;
		font-size: 15px;
		line-height: 1.5;
	}

	.with ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
		gap: 0 clamp(28px, 4vw, 64px);
	}
	.with a {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 20px 0 22px;
		border-bottom: 1px solid var(--line);
	}
	.who {
		font-size: var(--t-3);
		line-height: 1.25;
		letter-spacing: -0.012em;
	}
	.r {
		font-size: 14.5px;
		line-height: 1.45;
		color: var(--ink-3);
	}
	.with a:hover .who {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}

	.year {
		display: grid;
		grid-template-columns: minmax(0, 0.28fr) minmax(0, 1.6fr);
		gap: clamp(20px, 3vw, 48px);
	}
	.year h3 {
		align-self: start;
		position: sticky;
		top: calc(var(--head) + 24px);
		padding-top: 20px;
		font-family: var(--mono);
		font-size: 15px;
		font-weight: 500;
		letter-spacing: 0;
		line-height: 1.4;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}
	.end {
		height: clamp(96px, 10vw, 160px);
	}

	@media (max-aspect-ratio: 1/1), (max-width: 900px) {
		.opening {
			height: auto;
			min-height: 0;
		}
		.frame {
			position: relative;
			inset: auto;
			margin: calc(var(--head) + 2px) var(--gut) 0;
			height: 58svh;
		}
		.side {
			position: static;
			width: auto;
			padding: 22px var(--gut) 0;
		}
		.words {
			padding-top: 0;
		}
		h1 {
			margin-top: 8px;
			font-size: 30px;
		}
		.words .about {
			margin-top: 10px;
			font-size: 16.5px;
		}
		/* on a narrow screen the list of members follows the words */
		.index {
			position: static;
			margin-top: 32px;
		}
		.areas ul,
		.cols {
			grid-template-columns: 1fr;
		}
		.block {
			margin-top: 72px;
		}
		.year {
			grid-template-columns: 1fr;
			gap: 0;
		}
		.year h3 {
			position: static;
			padding-top: 28px;
		}
	}
</style>
