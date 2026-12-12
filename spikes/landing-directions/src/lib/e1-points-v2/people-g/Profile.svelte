<script lang="ts">
	// G, a profile across the page. At its head a band as wide as the page: the picture; the name, the
	// position and a short introduction; and beside them what the record says of the person — for a
	// student the research interest, the research areas of their papers and the members they have
	// written with; for the faculty the affiliation, the email and the degrees, and under the band the
	// research areas the lab works in, side by side. Then the publications as one wide list: each
	// paper is a row across the page, its title on the left and who wrote it and where it appeared on
	// the right, so the page is used and no line grows long. What the record does not have is not
	// given a place. The foot leads to the members before and after.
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

	// the site's own People pages open this profile under their address (`here`) and pictures' prefix
	let { person, here = HERE, prefix = PREFIX }: { person: Person; here?: string; prefix?: string } = $props();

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
	/** what stands beside the introduction in the band */
	const aside = $derived(
		faculty ? Boolean(standing.affiliation || p.email || standing.education?.length) : Boolean(p.interest || areas.length || coauthors.length)
	);
	const areaName = (id: string) => topics.find((x) => x.id === id)?.name ?? '';
</script>

<svelte:head>
	<title>{p.name} · People · betlab</title>
</svelte:head>

<div class="wrap top">
	<a class="link" href={site.to(here)}>{say.back[lang]}</a>
</div>

<article class="wrap page" data-page>
	<header class={['band', { lone: !aside }]}>
		<div class="pic" data-pic style:view-transition-name={picName(prefix, p.slug)}>
			{#if ph}<img {...ph} sizes="(max-width: 346px) 104px, (max-width: 500px) 30vw, (max-width: 937px) 150px, (max-width: 1100px) 16vw, (max-width: 1154px) 150px, (max-width: 1692px) 13vw, 220px" alt={p.name} decoding="async" />{/if}
		</div>
		<div class="who">
			<p class="label">{groupName(p.group, lang)}</p>
			<h1 lang="en">{p.name}</h1>
			<p class="role" lang="en">{p.role}</p>
		</div>
		{#if bio}
			<p class="bio" lang={lang}>{#each bioPieces(bio[lang]) as b, i (i)}{#if b.keep}<span class="nw">{b.text}</span>{:else}{b.text}{/if}{/each}</p>
		{/if}
		{#if aside}
			<dl class="facts">
				{#if faculty}
					{#if standing.affiliation}
						<div>
							<dt>{say.affiliation[lang]}</dt>
							<dd lang="en">
								{#each standing.affiliation.split(', ') as part, i (part)}{i ? ', ' : ''}<span class="unit">{part}</span>{/each}
							</dd>
						</div>
					{/if}
					{#if p.email}
						<div>
							<dt>{t.email[lang]}</dt>
							<dd lang="en"><a class="link" href="mailto:{p.email}">{p.email}</a></dd>
						</div>
					{/if}
					{#if standing.education?.length}
						<div>
							<dt>{t.education[lang]}</dt>
							<dd class="edu"><Education items={standing.education} /></dd>
						</div>
					{/if}
				{:else}
					{#if p.interest}
						<div>
							<dt>{t.interest[lang]}</dt>
							<dd lang="en"><Tied text={p.interest} /></dd>
						</div>
					{/if}
					{#if areas.length}
						<div>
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
											<a href={site.to(`${here}${q.slug}/`)}>
												<span class="mini">{#if qph}<img {...qph} sizes="32px" alt="" loading="lazy" decoding="async" />{/if}</span>
												{q.name}
											</a>
										</li>
									{/each}
								</ul>
							</dd>
						</div>
					{/if}
				{/if}
			</dl>
		{/if}
	</header>

	{#if faculty && areas.length}
		<section class="lab-areas" aria-labelledby="pg-areas">
			<h2 class="h-sec" id="pg-areas">{t.areas[lang]}</h2>
			<ul>
				{#each areas as a (a.id)}
					<li>
						<a href={site.to(`research/${a.slug}/`)}>
							<AreaMark area={a.id} />
							<span class="aname" lang="en"><Tied text={a.name} min={10} /></span>
							<span class="about"><Tied text={a.about[lang]} /></span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if parts.length}
		<section class="pubs" data-pubs aria-labelledby="pg-pubs">
			<h2 class="h-sec" id="pg-pubs">{say.publications[lang]}</h2>
			{#each parts as k (k.id)}
				<section class="kind">
					<h3>{t.pubKinds[k.id][lang]}</h3>
					{#each k.years as y (y.year)}
						<div class="yeargroup">
							<p class="yr">{y.year}</p>
							<ul>
								{#each y.items as w (keyOf(w))}
									{@const ids = topicsOf(w)}
									<li class="row" lang="en">
										<span class="signs" role={ids.length ? 'img' : undefined} aria-label={ids.length ? ids.map(areaName).join(', ') : undefined}>
											{#each ids as id (id)}<AreaMark area={id} />{/each}
										</span>
										{#if w.doi}
											<a class="title" href="https://doi.org/{w.doi}" rel="external">{keepUnits(w.title)}</a>
										{:else}
											<span class="title">{keepUnits(w.title)}</span>
										{/if}
										<div class="meta">
											<p class="by">
												{#each authorNames(w.authors) as a, i (i)}{i ? ' ' : ''}<span class="nw">{a}</span>{/each}
											</p>
											<p class="in">
												{#each venueUnits(w.venue) as v, i (i)}{i ? ' ' : ''}<span class={['unit', { nw: v.keep }]}>{v.text}</span>{/each}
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

<Neighbours person={p} {here} />

<style>
	/* a word wider than its column (a very long name, an address) breaks rather than runs out */
	.page {
		overflow-wrap: break-word;
		padding-bottom: clamp(64px, 8vw, 120px);
	}
	.top {
		padding-top: calc(var(--head) + clamp(28px, 4vw, 52px));
		font-size: 15.5px;
	}

	/* ---- the band: picture, who, introduction, and what the record says, across the page ---- */
	.band {
		display: grid;
		grid-template-columns: clamp(150px, 13vw, 220px) minmax(0, 1.2fr) minmax(0, 1fr);
		grid-template-areas:
			'pic who facts'
			'pic bio facts';
		grid-template-rows: auto 1fr;
		gap: 0 clamp(32px, 3.6vw, 72px);
		margin-top: clamp(24px, 3vw, 40px);
	}
	.band.lone {
		grid-template-columns: clamp(150px, 13vw, 220px) minmax(0, 1fr);
		grid-template-areas:
			'pic who'
			'pic bio';
	}
	.pic {
		grid-area: pic;
		align-self: start;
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
	.who {
		grid-area: who;
	}
	.who h1 {
		margin-top: 10px;
		font-family: var(--display);
		font-size: clamp(32px, 3.1vw, 46px);
		line-height: 1.06;
		font-weight: 360;
		letter-spacing: -0.024em;
		text-wrap: balance;
	}
	.role {
		margin-top: 12px;
		font-size: 19px;
		line-height: 1.4;
		text-wrap: balance;
	}
	.bio {
		grid-area: bio;
		max-width: 62ch;
		margin-top: 26px;
		font-size: 17.5px;
		line-height: 1.62;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.bio:lang(ko) {
		max-width: 36em;
		font-size: 16.5px;
		line-height: 1.78;
		font-weight: 400;
	}

	.facts {
		grid-area: facts;
		align-self: start;
		border-top: 1px solid var(--rule-2);
	}
	.facts > div {
		display: grid;
		grid-template-columns: minmax(7.5em, 0.42fr) minmax(0, 1fr);
		gap: 6px 20px;
		padding: 16px 0;
		border-bottom: 1px solid var(--rule-2);
	}
	.facts dt {
		padding-top: 2px;
		font-size: 14px;
		line-height: 1.4;
		font-weight: 520;
		letter-spacing: 0.01em;
		color: var(--ink-3);
	}
	.facts dd {
		font-size: 16.5px;
		line-height: 1.5;
	}
	.facts .edu {
		font-size: 15.5px;
	}
	.facts .edu :global(dl div) {
		padding: 0 0 12px;
	}
	.facts .edu :global(dl div:last-child) {
		padding-bottom: 0;
	}
	/* a part of the address stays on one line where it fits */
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

	/* ---- the faculty: the lab's research areas side by side under the band ---- */
	.lab-areas {
		margin-top: clamp(56px, 6vw, 96px);
	}
	.lab-areas ul {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
		gap: 0 clamp(20px, 2.2vw, 40px);
		margin-top: 22px;
		border-top: 1px solid var(--rule-2);
	}
	.lab-areas a {
		display: grid;
		gap: 8px;
		padding: 20px 0 4px;
	}
	.lab-areas :global(.mark) {
		width: 36px;
		height: 24px;
	}
	.aname {
		margin-top: 6px;
		font-family: var(--display);
		font-size: clamp(17px, 1.25vw, 20px);
		line-height: 1.25;
		letter-spacing: -0.01em;
		text-wrap: balance;
		transition: color 0.2s;
	}
	.about {
		font-size: 14.5px;
		line-height: 1.5;
		color: var(--ink-3);
		text-wrap: pretty;
	}

	/* ---- publications: one list across the page ---- */
	.pubs {
		--yr: 4.6em;
		--gap: clamp(20px, 2.4vw, 48px);
		container: pubs / inline-size;
		margin-top: clamp(64px, 7vw, 112px);
	}
	.kind {
		margin-top: 34px;
	}
	.kind + .kind {
		margin-top: 56px;
	}
	h3 {
		padding-left: calc(var(--yr) + var(--gap) + 33px + var(--gap));
		margin-bottom: 12px;
		font-size: 14px;
		line-height: 1.3;
		font-weight: 520;
		letter-spacing: 0.01em;
		color: var(--ink-3);
	}
	.yeargroup {
		display: grid;
		grid-template-columns: var(--yr) minmax(0, 1fr);
		gap: 0 var(--gap);
		border-top: 1px solid var(--rule-2);
	}
	.yr {
		padding-top: 19px;
		font-family: var(--display);
		font-size: 17px;
		line-height: 1.3;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}
	/* a paper: its signs, its title, and who wrote it and where it appeared beside the title */
	.row {
		display: grid;
		grid-template-columns: 33px minmax(0, 1.12fr) minmax(0, 1fr);
		gap: 6px var(--gap);
		padding: 18px 0 20px;
	}
	.row + .row {
		border-top: 1px dotted var(--rule-2);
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
		max-width: 34em;
		font-size: clamp(17px, 1.05vw, 20px);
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
	.meta {
		max-width: 38em;
		padding-top: 2px;
		font-size: clamp(14.5px, 0.85vw, 16px);
		line-height: 1.5;
	}
	.by {
		color: var(--ink-3);
		text-wrap: balance;
	}
	.in {
		margin-top: 6px;
		color: var(--ink-2);
	}
	/* where the list is too narrow for two text columns, who and where go under the title */
	@container pubs (width < 1040px) {
		.row {
			grid-template-columns: 33px minmax(0, 1fr);
		}
		.meta {
			grid-column: 2;
		}
		h3 {
			padding-left: calc(var(--yr) + var(--gap) + 33px + var(--gap));
		}
	}
	@container pubs (width < 620px) {
		.yeargroup {
			grid-template-columns: 1fr;
		}
		.yr {
			padding-top: 16px;
		}
		.row {
			grid-template-columns: 1fr;
			padding-top: 12px;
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
		.meta {
			grid-column: 1;
		}
		h3 {
			padding-left: 0;
		}
	}

	@media (hover: hover) {
		.marks a:hover,
		.with a:hover,
		.lab-areas a:hover .aname,
		a.title:hover {
			color: var(--amber);
		}
		a.title:hover {
			text-decoration-color: var(--amber);
		}
	}

	/* ---- narrower windows ---- */
	@media (max-width: 1100px) {
		.band,
		.band.lone {
			grid-template-columns: clamp(150px, 16vw, 200px) minmax(0, 1fr);
			grid-template-areas:
				'pic who'
				'pic bio'
				'pic facts';
			grid-template-rows: auto auto 1fr;
		}
		.facts {
			margin-top: 32px;
		}
	}
	@media (max-width: 900px) {
		/* the picture beside the name, the introduction and the record under both */
		.band,
		.band.lone {
			grid-template-columns: clamp(104px, 30vw, 150px) minmax(0, 1fr);
			grid-template-areas:
				'pic who'
				'bio bio'
				'facts facts';
			grid-template-rows: auto;
			gap: 0 20px;
		}
		.who {
			align-self: end;
		}
		.who h1 {
			font-size: clamp(26px, 6.8vw, 32px);
		}
		.role {
			font-size: 16.5px;
		}
		.bio {
			margin-top: 24px;
			font-size: 16.5px;
		}
		.bio:lang(ko) {
			font-size: 16px;
		}
		.facts > div {
			grid-template-columns: 1fr;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.marks a,
		.with a,
		.aname,
		a.title {
			transition: none;
		}
	}
</style>
