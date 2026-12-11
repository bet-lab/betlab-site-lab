<script lang="ts">
	// I, a profile set like a page of a journal. At its head a small picture with the name and the
	// position, and beside them the introduction in large type, read first. Under them one line of
	// what the record says, in columns across the page — for a student the research interest, the
	// research areas of their papers and the members they have written with; for the faculty the
	// affiliation, the email, the degrees and the research areas the lab works in. Then the
	// publications, year by year, newest first: each year's papers side by side in as many columns as
	// the width holds at a comfortable measure (two on a laptop, three on a wide screen).
	// What the record does not have is not given a place.
	import { t } from '#lib/site/copy.js';
	import { areasOf, coauthorsOf, worksBy, type Person } from '#lib/site/people.js';
	import { topics, topicsOf } from '#lib/site/topics.js';
	import AreaMark from '../AreaMark.svelte';
	import { getSite } from '../context.js';
	import { picName } from '../people-kit/back.js';
	import { bioOf, bioPieces } from '../people-kit/bios.js';
	import { say } from '../people-kit/copy.js';
	import Education from '../people-kit/Education.svelte';
	import { isFaculty, standingOf } from '../people-kit/faculty.js';
	import Neighbours from '../people-kit/Neighbours.svelte';
	import { byKind, keyOf } from '../people-kit/papers.js';
	import { photoOf } from '../people-kit/photos.js';
	import { groupName } from '../people-kit/roster.js';
	import { authorNames, keepUnits, venueUnits } from '../people-kit/words.js';
	import Tied from '../people-kit/Tied.svelte';
	import { HERE, PREFIX } from './here.js';

	let { person }: { person: Person } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const p = $derived(person);
	const ph = $derived(photoOf(p));
	const faculty = $derived(isFaculty(p));
	const standing = $derived(standingOf(p));
	const bio = $derived(bioOf(p));
	const areas = $derived(areasOf(p).map((id) => topics.find((x) => x.id === id)!));
	const works = $derived(worksBy(p));
	const parts = $derived(byKind(works));
	const coauthors = $derived(faculty ? [] : coauthorsOf(p));
	const strip = $derived(
		faculty
			? Boolean(standing.affiliation || p.email || standing.education?.length || areas.length)
			: Boolean(p.interest || areas.length || coauthors.length)
	);
	const areaName = (id: string) => topics.find((x) => x.id === id)?.name ?? '';
</script>

<svelte:head>
	<title>{p.name} · People · betlab</title>
</svelte:head>

<div class="wrap top">
	<a class="link" href={site.to(HERE)}>{say.back[lang]}</a>
</div>

<article class="wrap page" data-page>
	<header class={['head', { lone: !bio }]}>
		<div class="pic" data-pic style:view-transition-name={picName(PREFIX, p.slug)}>
			{#if ph}<img {...ph} sizes="(max-width: 933px) 112px, (max-width: 1100px) 12vw, (max-width: 1244px) 112px, (max-width: 1644px) 9vw, 148px" alt={p.name} decoding="async" />{/if}
		</div>
		<div class="who">
			<p class="label">{groupName(p.group, lang)}</p>
			<h1 lang="en">{p.name}</h1>
			<p class="role" lang="en">{p.role}</p>
		</div>
		{#if bio}
			<p class="bio" lang={lang}>{#each bioPieces(bio[lang]) as b, i (i)}{#if b.keep}<span class="nw">{b.text}</span>{:else}{b.text}{/if}{/each}</p>
		{/if}
	</header>

	{#if strip}
		<dl class="strip">
			{#if faculty}
				{#if standing.affiliation}
					<div>
						<dt>{say.affiliation[lang]}</dt>
						<dd lang="en">
							{#each standing.affiliation.split(', ') as part, i (part)}{i ? ', ' : ''}<span class="unit">{part}</span>{/each}
						</dd>
					</div>
					{#if p.email}
						<div class="mail">
							<dt>{t.email[lang]}</dt>
							<dd lang="en"><a class="link" href="mailto:{p.email}">{p.email}</a></dd>
						</div>
					{/if}
				{:else if p.email}
					<div>
						<dt>{t.email[lang]}</dt>
						<dd lang="en"><a class="link" href="mailto:{p.email}">{p.email}</a></dd>
					</div>
				{/if}
				{#if standing.education?.length}
					<div class="span">
						<dt>{t.education[lang]}</dt>
						<dd class="edu"><Education items={standing.education} /></dd>
					</div>
				{/if}
			{:else if p.interest}
				<div>
					<dt>{t.interest[lang]}</dt>
					<dd lang="en"><Tied text={p.interest} /></dd>
				</div>
			{/if}
			{#if areas.length}
				<div class={{ span: faculty }}>
					<dt>{t.areas[lang]}</dt>
					<dd>
						<ul class="marks" lang="en">
							{#each areas as a (a.id)}
								<li><a href={site.to(`research/${a.slug}/`)}><AreaMark area={a.id} />{a.name}</a></li>
							{/each}
						</ul>
					</dd>
				</div>
			{/if}
			{#if coauthors.length}
				<div>
					<dt>{say.writtenWith[lang]}</dt>
					<dd>
						<ul class="with" lang="en">
							{#each coauthors as q (q.slug)}
								{@const qph = photoOf(q)}
								<li>
									<a href={site.to(`${HERE}${q.slug}/`)}>
										<span class="mini">{#if qph}<img {...qph} sizes="32px" alt="" loading="lazy" decoding="async" />{/if}</span>
										{q.name}
									</a>
								</li>
							{/each}
						</ul>
					</dd>
				</div>
			{/if}
		</dl>
	{/if}

	{#if parts.length}
		<section class="pubs" data-pubs aria-labelledby="pi-pubs">
			<h2 class="h-sec" id="pi-pubs">{say.publications[lang]}</h2>
			{#each parts as k (k.id)}
				<section class="kind">
					<h3>{t.pubKinds[k.id][lang]}</h3>
					{#each k.years as y (y.year)}
						<div class="yeargroup">
							<p class="yr">{y.year}</p>
							<ul class="grid">
								{#each y.items as w (keyOf(w))}
									{@const ids = topicsOf(w)}
									<li class="paper" lang="en">
										<span class="signs" role={ids.length ? 'img' : undefined} aria-label={ids.length ? ids.map(areaName).join(', ') : undefined}>
											{#each ids as id (id)}<AreaMark area={id} />{/each}
										</span>
										<div class="what">
											{#if w.doi}
												<a class="title" href="https://doi.org/{w.doi}" rel="external">{keepUnits(w.title)}</a>
											{:else}
												<span class="title">{keepUnits(w.title)}</span>
											{/if}
											<p class="by">
												{#each authorNames(w.authors) as a, j (j)}{j ? ' ' : ''}<span class="nw">{a}</span>{/each}
											</p>
											<p class="in">
												{#each venueUnits(w.venue) as v, j (j)}{j ? ' ' : ''}<span class={['unit', { nw: v.keep }]}>{v.text}</span>{/each}
											</p>
										</div>
									</li>
								{/each}
							</ul>
						</div>
					{/each}
				</section>
			{/each}
		</section>
	{/if}
</article>

<Neighbours person={p} here={HERE} />

<style>
	.page {
		overflow-wrap: break-word;
		padding-bottom: clamp(64px, 8vw, 120px);
	}
	.top {
		padding-top: calc(var(--head) + clamp(28px, 4vw, 52px));
		font-size: 15.5px;
	}

	/* ---- the head: picture and name on the left, the introduction large on the right ---- */
	.head {
		display: grid;
		grid-template-columns: clamp(112px, 9vw, 148px) minmax(0, 0.8fr) minmax(0, 1.45fr);
		align-items: start;
		gap: 0 clamp(28px, 3.4vw, 64px);
		margin-top: clamp(24px, 3vw, 40px);
	}
	.head.lone {
		grid-template-columns: clamp(112px, 9vw, 148px) minmax(0, 1fr);
	}
	.pic {
		position: relative;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		background:
			linear-gradient(180deg, rgb(235 230 220 / 0.05), rgb(235 230 220 / 0) 72%),
			#0e1722;
		box-shadow: inset 0 0 0 1px rgb(235 230 220 / 0.07);
	}
	.pic img,
	.mini img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 32%;
	}
	.who h1 {
		margin-top: 10px;
		font-family: var(--display);
		font-size: clamp(32px, 3vw, 46px);
		line-height: 1.06;
		font-weight: 360;
		letter-spacing: -0.024em;
		text-wrap: balance;
	}
	.role {
		margin-top: 12px;
		font-size: 18px;
		line-height: 1.4;
		text-wrap: balance;
	}
	/* the introduction, read first: larger and lighter than the text of the page */
	.bio {
		max-width: 40em;
		padding-top: 4px;
		font-family: var(--display);
		font-size: clamp(19px, 1.5vw, 24px);
		line-height: 1.5;
		font-weight: 340;
		letter-spacing: -0.008em;
		color: var(--ink);
		text-wrap: pretty;
	}
	.bio:lang(ko) {
		max-width: 34em;
		font-size: clamp(17px, 1.2vw, 19px);
		line-height: 1.75;
		font-weight: 400;
		letter-spacing: -0.01em;
	}

	/* ---- the record in one line of columns ---- */
	.strip {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
		gap: 0 clamp(24px, 3vw, 56px);
		margin-top: clamp(48px, 5vw, 72px);
		border-top: 1px solid var(--rule-2);
	}
	.strip > div {
		padding-top: 18px;
	}
	/* the faculty's degrees and areas take more room than a name or an address */
	@media (min-width: 1101px) {
		.strip:has(.span) {
			grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.1fr) minmax(0, 1.1fr);
		}
	}
	.strip dt {
		margin-bottom: 10px;
		font-size: 14px;
		line-height: 1.4;
		font-weight: 520;
		letter-spacing: 0.01em;
		color: var(--ink-3);
	}
	.strip dd {
		font-size: 16.5px;
		line-height: 1.5;
	}
	/* the faculty's email is a cell of its own (a term of its own), set under the affiliation */
	@media (min-width: 901px) {
		/* the second row takes what the degrees and areas need beyond the first, so the email sits
		   right under the affiliation */
		.strip:has(.mail) {
			grid-template-rows: auto 1fr;
		}
		.strip:has(.mail) > :first-child {
			grid-area: 1 / 1;
		}
		.strip:has(.mail) > .mail {
			grid-area: 2 / 1;
		}
		.strip:has(.mail) > .span {
			grid-row: 1 / span 2;
		}
	}
	.strip .edu {
		font-size: 15.5px;
	}
	.strip .edu :global(dl div) {
		padding: 0 0 12px;
	}
	.unit {
		display: inline-block;
		max-width: 100%;
		text-wrap: balance;
	}
	.nw {
		white-space: nowrap;
	}
	.marks {
		display: grid;
		gap: 10px;
	}
	.marks a,
	.with a {
		display: inline-flex;
		align-items: center;
		gap: 12px;
		transition: color 0.2s;
	}
	.marks :global(.mark) {
		width: 30px;
		height: 20px;
	}
	.with {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 24px;
	}
	.mini {
		flex: none;
		display: block;
		width: 32px;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		background:
			linear-gradient(180deg, rgb(235 230 220 / 0.05), rgb(235 230 220 / 0) 72%),
			#0e1722;
		box-shadow: inset 0 0 0 1px rgb(235 230 220 / 0.08);
	}

	/* ---- publications in columns ---- */
	.pubs {
		margin-top: clamp(64px, 7vw, 112px);
	}
	.kind {
		margin-top: 30px;
	}
	.kind + .kind {
		margin-top: 56px;
	}
	h3 {
		padding-bottom: 12px;
		font-size: 14px;
		line-height: 1.3;
		font-weight: 520;
		letter-spacing: 0.01em;
		color: var(--ink-3);
	}
	/* each year's papers side by side, as many to a row as the width holds at about seventy letters a
	   line (two on a laptop, three on a wide screen), read across and then down, newest first */
	.yeargroup {
		padding-top: 20px;
		border-top: 1px solid var(--rule-2);
	}
	.yr {
		font-family: var(--display);
		font-size: 17px;
		line-height: 1.3;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 30em), 1fr));
		align-items: start;
		gap: 0 clamp(40px, 4.4vw, 88px);
	}
	.paper {
		display: grid;
		grid-template-columns: 33px minmax(0, 1fr);
		gap: 0 18px;
		padding: 16px 0 20px;
	}
	.signs {
		display: grid;
		align-content: start;
		gap: 8px;
		padding-top: 3px;
	}
	.signs :global(.mark) {
		width: 33px;
		height: 22px;
	}
	.title {
		display: block;
		font-size: 17.5px;
		line-height: 1.4;
		font-weight: 480;
		letter-spacing: -0.006em;
		text-wrap: balance;
	}
	a.title {
		text-decoration: underline;
		text-decoration-color: var(--rule);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	.by,
	.in {
		max-width: 36em;
		font-size: 14.5px;
		line-height: 1.5;
	}
	.by {
		margin-top: 6px;
		color: var(--ink-3);
		text-wrap: balance;
	}
	.in {
		margin-top: 6px;
		color: var(--ink-2);
	}

	@media (hover: hover) {
		.marks a:hover,
		.with a:hover,
		a.title:hover {
			color: var(--amber);
		}
		a.title:hover {
			text-decoration-color: var(--amber);
		}
	}

	/* ---- narrower windows ---- */
	@media (max-width: 1100px) {
		.head,
		.head.lone {
			grid-template-columns: clamp(112px, 12vw, 132px) minmax(0, 1fr);
			grid-template-areas:
				'pic who'
				'bio bio';
		}
		.pic {
			grid-area: pic;
		}
		.who {
			grid-area: who;
			align-self: end;
		}
		.bio {
			grid-area: bio;
			margin-top: 32px;
		}
	}
	@media (max-width: 900px) {
		.head,
		.head.lone {
			grid-template-columns: 112px minmax(0, 1fr);
			gap: 0 20px;
		}
		.who h1 {
			font-size: clamp(26px, 6.8vw, 32px);
		}
		.role {
			font-size: 16.5px;
		}
		.bio {
			margin-top: 26px;
			font-size: 19px;
		}
		.bio:lang(ko) {
			font-size: 16.5px;
		}
		.strip > div {
			padding-bottom: 8px;
		}
		.paper {
			grid-template-columns: 1fr;
			gap: 10px;
		}
		.signs {
			grid-auto-flow: column;
			justify-content: start;
			gap: 10px;
			padding-top: 0;
		}
		.signs:empty {
			display: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.marks a,
		.with a,
		a.title {
			transition: none;
		}
	}
</style>
