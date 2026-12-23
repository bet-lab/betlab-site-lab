<script lang="ts">
	// A member's profile, across the page. At its head a band as wide as the page: the picture; the name, the
	// position and a short introduction; and beside them what the record says of the person — for a
	// student the research interest, the research areas of their papers and the members they have
	// written with; for the faculty the affiliation and the email (where they studied and worked is said in
	// the introduction, not listed), and under the band the research areas the lab works in, side by side.
	// Then the publications as one wide list: each paper is a row across the page, its title on the left and
	// who wrote it and where it appeared on the right, so the page is used and no line grows long. What the
	// record does not have is not given a place. The foot leads to the members before and after.
	import { t } from '#lib/site/copy.js';
	import Mail from '#lib/site/Mail.svelte';
	import { areasOf, coauthorsOf, worksBy, type Person } from '#lib/site/people.js';
	import { topics, topicsOf } from '#lib/site/topics.js';
	import { linkOf } from '#lib/site/works.js';
	import { picName } from '#lib/people-kit/back.js';
	import { bioOf, bioPieces } from '#lib/people-kit/bios.js';
	import { say } from '#lib/people-kit/copy.js';
	import { isFaculty, standingOf } from '#lib/people-kit/faculty.js';
	import { byKind, keyOf } from '#lib/people-kit/papers.js';
	import { groupName } from '#lib/people-kit/roster.js';
	import Tied from '#lib/people-kit/Tied.svelte';
	import { authorNames, keepUnits, venueUnits } from '#lib/people-kit/words.js';
	import { getSite } from '../context.js';
	import { thinned } from '../motion.js';
	import AreaSign from './AreaSign.svelte';
	import { frame } from './frame/frame.js';
	import { HERE as here, PREFIX as prefix } from './here.js';
	import Neighbours from './Neighbours.svelte';
	import { photoOf } from './photos.js';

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
	/** what stands beside the introduction in the band */
	const aside = $derived(
		faculty ? Boolean(standing.affiliation || p.email) : Boolean(p.interest || areas.length || coauthors.length)
	);
	const areaName = (id: string) => topics.find((x) => x.id === id)?.name ?? '';
	/** where a paper appeared, in units; a society's name too long to stay whole on a line runs on from its 'Journal of' */
	const venueOf = (venue: string) => {
		const [of, name, ...rest] = venueUnits(venue);
		return /^Journal of(?: the)?$/.test(of.text) && name && !name.keep ? [{ text: `${of.text} ${name.text}`, keep: false }, ...rest] : venueUnits(venue);
	};
</script>

<svelte:head>
	<title>{p.name} · People · betlab</title>
</svelte:head>

<div class="profile" {@attach thinned}>
	<div class="wrap top">
		<a class="link" href={site.to(here)}>{say.back[lang]}</a>
	</div>

	<article class="wrap body" data-page>
		<header class={['band', { lone: !aside }]}>
			<div
				class="pic"
				data-pic
				data-frame="head"
				style:view-transition-name={picName(prefix, p.slug)}
				{@attach frame}
			>
				{#if ph}<img {...ph} sizes="(max-width: 346px) 86px, (max-width: 500px) 24.6vw, (max-width: 937px) 123px, (max-width: 1100px) 13.2vw, (max-width: 1154px) 123px, (max-width: 1692px) 10.7vw, 181px" alt="" decoding="async" />{/if}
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
								<dd lang="en"><Mail class="link" /></dd>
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
											<li><a href={site.to(`research/${a.slug}/`)}><AreaSign area={a.id} /><span class="lname">{a.name}</span></a></li>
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
													<span class="mini" data-frame="with" {@attach frame}>{#if qph}<img {...qph} sizes="25px" alt="" loading="lazy" decoding="async" />{/if}</span>
													<span class="lname">{q.name}</span>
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
								<AreaSign area={a.id} />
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
										{@const href = linkOf(w)}
										<li class="row" lang="en">
											<span class="signs" role={ids.length ? 'img' : undefined} aria-label={ids.length ? ids.map(areaName).join(', ') : undefined}>
												{#each ids as id (id)}<AreaSign area={id} />{/each}
											</span>
											{#if href}
												<a class="title" {href} rel="external">{keepUnits(w.title)}</a>
											{:else}
												<span class="title">{keepUnits(w.title)}</span>
											{/if}
											<div class="meta">
												<p class="by">
													{#each authorNames(w.authors) as a, i (i)}{i ? ' ' : ''}<span class="nw">{a}</span>{/each}
												</p>
												<p class="in">
													{#each venueOf(w.venue) as v, i (i)}{i ? ' ' : ''}<span class={['unit', { nw: v.keep }]}>{v.text}</span>{/each}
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
</div>

<!-- The members before and after stand beside the page's block, not in it. Chromium lists a picture with several sizes
     under the document it is put in, to choose its size again when the window changes; the foot's pictures are laid
     out apart and then put into this block while the block still belongs to the templates' own document, and a page
     of one element goes into the window without leaving that document's list, so every profile once seen stayed in
     memory. With the foot beside the block, both leave the list on their way into the window. -->
<Neighbours person={p} {here} />

<style>
	/* a word wider than its column (a very long name, an address) breaks rather than runs out */
	.body {
		overflow-wrap: break-word;
		padding-bottom: clamp(64px, 8vw, 120px);
	}
	.top {
		padding-top: calc(var(--head) + clamp(28px, 4vw, 52px));
		font-size: 15.5px;
	}
	/* a link the keyboard reaches going back up the page stops below the head line and its fade (4 + 28px), with
	   room for its ring, rather than at the window's top edge where both would hide it; so does a section's heading
	   opened by its address (`#pg-pubs`) */
	.profile :global(a),
	.h-sec[id] {
		scroll-margin-top: calc(var(--head) + 40px);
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
	/* the picture's frame (#lib/people-kit/frame/frame.css draws it, as it does the small ones beside the
	   members written with) */
	.pic {
		grid-area: pic;
		align-self: start;
		aspect-ratio: 4 / 5;
	}
	.who {
		grid-area: who;
	}
	.label {
		font-size: 14.5px;
		line-height: 1.3;
		font-weight: 480;
		color: var(--ink-2);
	}
	.who h1 {
		margin-top: 10px;
		font-size: clamp(32px, 3.1vw, 46px);
		line-height: 1.06;
		font-weight: 470;
		font-stretch: 88%;
		letter-spacing: -0.018em;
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
	}

	.facts {
		grid-area: facts;
		align-self: start;
		border-top: 1px solid var(--line);
	}
	.facts > div {
		display: grid;
		grid-template-columns: minmax(7.5em, 0.42fr) minmax(0, 1fr);
		gap: 6px 20px;
		padding: 16px 0;
		border-bottom: 1px solid var(--line);
	}
	.facts dt {
		padding-top: 2px;
		font-size: 14px;
		line-height: 1.4;
		font-weight: 480;
		color: var(--ink-2);
	}
	.facts dd {
		font-size: 16.5px;
		line-height: 1.5;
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
	}
	/* a name that leads on: the film's faint line under it, taking the accent */
	.lname,
	.aname {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		text-decoration-color: color-mix(in oklch, currentColor 26%, transparent);
		transition: text-decoration-color 0.18s var(--ease);
	}
	.marks :global(.sign) {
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
	}

	/* ---- the faculty: the lab's research areas side by side under the band ---- */
	.h-sec {
		font-size: clamp(22px, 2.1vw, 29px);
		line-height: 1.2;
		font-weight: 470;
		font-stretch: 90%;
		letter-spacing: -0.012em;
		text-wrap: balance;
	}
	.lab-areas {
		margin-top: clamp(56px, 6vw, 96px);
	}
	.lab-areas ul {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
		gap: 0 clamp(20px, 2.2vw, 40px);
		margin-top: 22px;
		border-top: 1px solid var(--line);
	}
	.lab-areas a {
		display: grid;
		gap: 8px;
		padding: 20px 0 4px;
	}
	.lab-areas :global(.sign) {
		width: 36px;
		height: 24px;
	}
	.aname {
		margin-top: 6px;
		font-size: clamp(17px, 1.25vw, 20px);
		line-height: 1.25;
		font-weight: 470;
		font-stretch: 90%;
		text-wrap: balance;
	}
	.about {
		font-size: 14.5px;
		line-height: 1.5;
		color: var(--ink-2);
		text-wrap: pretty;
	}

	/* ---- publications: one list across the page ---- */
	.pubs {
		/* the year's column, in px: an em would be read at the size of each element that uses it — the kind's heading
		   (14.5px) and the list (17px) — and the heading would not start where the titles do */
		--yr: 78px;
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
		font-size: 14.5px;
		line-height: 1.3;
		font-weight: 480;
		color: var(--ink-2);
	}
	.yeargroup {
		display: grid;
		grid-template-columns: var(--yr) minmax(0, 1fr);
		gap: 0 var(--gap);
		border-top: 1px solid var(--line);
	}
	.yr {
		padding-top: 20px;
		font-family: var(--mono);
		font-size: 15px;
		line-height: 1.5;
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
		border-top: 1px solid var(--line);
	}
	.signs {
		display: grid;
		align-content: start;
		gap: 8px;
		padding-top: 3px;
	}
	.signs :global(.sign) {
		width: 33px;
		height: 22px;
	}
	.title {
		display: block;
		max-width: 34em;
		font-size: clamp(17px, 1.05vw, 19px);
		line-height: 1.4;
		font-weight: 470;
		letter-spacing: -0.004em;
		text-wrap: balance;
	}
	/* a title that opens says so when its row is pointed at, as in the other lists of papers (see WorkRow) */
	a.title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		text-decoration-color: transparent;
		transition:
			color 0.18s var(--ease),
			text-decoration-color 0.18s var(--ease);
	}
	.row a.title:active {
		color: var(--accent);
		text-decoration-color: var(--accent);
	}
	.meta {
		max-width: 38em;
		padding-top: 2px;
		font-size: clamp(14.5px, 0.85vw, 16px);
		line-height: 1.5;
	}
	.by {
		color: var(--ink-2);
		text-wrap: balance;
	}
	.in {
		margin-top: 6px;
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
	/* an engine without container queries (older than the build's targets, which all have them — see the note's
	   "older engines") takes the same two steps by the window's width:
	   the list is the window less 1/24 of it on each side, or 20px each side below 900px — the widths where it is 1040 and 620px */
	@supports not (container-type: inline-size) {
		@media (max-width: 1134.5px) {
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
		@media (max-width: 659.98px) {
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
	}

	.marks a:focus-visible .lname,
	.with a:focus-visible .lname,
	.lab-areas a:focus-visible .aname {
		text-decoration-color: var(--accent);
	}
	@media (hover: hover) {
		.row:hover a.title {
			text-decoration-color: color-mix(in oklch, var(--ink) 58%, transparent);
		}
		.row a.title:hover {
			color: var(--accent);
		}
		.row a.title:hover,
		.marks a:hover .lname,
		.with a:hover .lname,
		.lab-areas a:hover .aname {
			text-decoration-color: var(--accent);
		}
	}
	/* (reached by the keyboard a title keeps its line, wherever on the row the pointer lies) */
	.row a.title:focus-visible {
		text-decoration-color: var(--accent);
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
		.lname,
		.aname,
		a.title {
			transition: none;
		}
	}
</style>
