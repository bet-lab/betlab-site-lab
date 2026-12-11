<script lang="ts">
	// H, a profile in two columns: the person on the left and their record on the right. The left
	// column holds the picture, the name, the position, a short introduction and how to reach or
	// place them (for a student the research interest and the members they have written with; for the
	// faculty the affiliation and the email), and on a window tall enough it stays in view while the
	// record moves. The right column, the wider one, holds the record: the research areas (for the
	// faculty with what each area is about, then the degrees) and the publications, each with its
	// year beside it; where the column is wide, who wrote a paper and where it appeared stand beside
	// its title. A member with no record is shown as the left column alone, laid across.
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
	const education = $derived(faculty ? (standing.education ?? []) : []);
	/** the right column has something to hold */
	const record = $derived(areas.length > 0 || parts.length > 0 || education.length > 0);
	const areaName = (id: string) => topics.find((x) => x.id === id)?.name ?? '';
</script>

<svelte:head>
	<title>{p.name} · People · betlab</title>
</svelte:head>

<div class="wrap top">
	<a class="link" href={site.to(HERE)}>{say.back[lang]}</a>
</div>

<article class={['wrap page', { alone: !record }]} data-page>
	<div class="person">
		<div class="pic" data-pic style:view-transition-name={picName(PREFIX, p.slug)}>
			{#if ph}<img {...ph} sizes="(max-width: 346px) 104px, (max-width: 500px) 30vw, (max-width: 900px) 150px, 176px" alt={p.name} decoding="async" />{/if}
		</div>
		<header class="who">
			<p class="label">{groupName(p.group, lang)}</p>
			<h1 lang="en">{p.name}</h1>
			<p class="role" lang="en">{p.role}</p>
		</header>
		<div class="more">
			{#if bio}
				<p class="bio" lang={lang}>{#each bioPieces(bio[lang]) as b, i (i)}{#if b.keep}<span class="nw">{b.text}</span>{:else}{b.text}{/if}{/each}</p>
			{/if}
			{#if faculty ? standing.affiliation || p.email : p.interest || coauthors.length}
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
					{:else}
						{#if p.interest}
							<div>
								<dt>{t.interest[lang]}</dt>
								<dd lang="en"><Tied text={p.interest} /></dd>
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
					{/if}
				</dl>
			{/if}
		</div>
	</div>

	{#if record}
		<div class="record">
			{#if areas.length}
				<section class="block" aria-labelledby="ph-areas">
					<h2 class="sub" id="ph-areas">{t.areas[lang]}</h2>
					<ul class={['areas', { wide: faculty }]}>
						{#each areas as a (a.id)}
							<li>
								<a href={site.to(`research/${a.slug}/`)}>
									<AreaMark area={a.id} />
									<span class="aname" lang="en"><Tied text={a.name} min={10} /></span>
									{#if faculty}<span class="about"><Tied text={a.about[lang]} /></span>{/if}
								</a>
							</li>
						{/each}
					</ul>
				</section>
			{/if}
			{#if education.length}
				<section class="block" aria-labelledby="ph-edu">
					<h2 class="sub" id="ph-edu">{t.education[lang]}</h2>
					<div class="edu"><Education items={education} /></div>
				</section>
			{/if}
			{#if parts.length}
				<section class="block pubs" data-pubs aria-labelledby="ph-pubs">
					<h2 class="h-sec" id="ph-pubs">{say.publications[lang]}</h2>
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
		</div>
	{/if}
</article>

<Neighbours person={p} here={HERE} />

<style>
	.page {
		overflow-wrap: break-word;
		display: grid;
		grid-template-columns: clamp(300px, 25vw, 430px) minmax(0, 1fr);
		gap: 0 clamp(48px, 6vw, 128px);
		margin-top: clamp(24px, 3vw, 40px);
		padding-bottom: clamp(64px, 8vw, 120px);
	}
	.top {
		padding-top: calc(var(--head) + clamp(28px, 4vw, 52px));
		font-size: 15.5px;
	}

	/* ---- the person ---- */
	.person {
		align-self: start;
	}
	/* on a window tall enough the person stays in view while the record moves */
	@media (min-width: 1101px) and (min-height: 840px) {
		.person {
			position: sticky;
			top: calc(var(--head) + 28px);
		}
	}
	.pic {
		position: relative;
		width: 176px;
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
		margin-top: 28px;
	}
	.who h1 {
		margin-top: 10px;
		font-family: var(--display);
		font-size: clamp(32px, 2.9vw, 44px);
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
	.bio {
		margin-top: 22px;
		font-size: 16.5px;
		line-height: 1.62;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.bio:lang(ko) {
		font-size: 16px;
		line-height: 1.78;
		font-weight: 400;
	}
	.facts {
		margin-top: 24px;
		border-top: 1px solid var(--rule-2);
	}
	.facts > div {
		display: grid;
		gap: 6px;
		padding: 14px 0;
		border-bottom: 1px solid var(--rule-2);
	}
	.facts dt {
		font-size: 14px;
		line-height: 1.4;
		font-weight: 520;
		letter-spacing: 0.01em;
		color: var(--ink-3);
	}
	.facts dd {
		font-size: 16px;
		line-height: 1.5;
	}
	.unit {
		display: inline-block;
		max-width: 100%;
		text-wrap: balance;
	}
	.nw {
		white-space: nowrap;
	}
	.with {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 22px;
	}
	.with a {
		display: inline-flex;
		align-items: center;
		gap: 12px;
		transition: color 0.2s;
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

	/* ---- no record: the person laid across, the picture beside the rest ---- */
	.page.alone {
		grid-template-columns: minmax(0, 1fr);
	}
	.alone .person {
		position: static;
		display: grid;
		grid-template-columns: 176px minmax(0, 62ch);
		grid-template-areas:
			'pic who'
			'pic more';
		grid-template-rows: auto 1fr;
		gap: 0 clamp(40px, 5vw, 96px);
	}
	.alone .pic {
		grid-area: pic;
	}
	.alone .who {
		grid-area: who;
		margin-top: 0;
	}
	.alone .more {
		grid-area: more;
	}

	/* ---- the record ---- */
	.record {
		min-width: 0;
		padding-top: 4px;
	}
	.block + .block {
		margin-top: clamp(48px, 5vw, 72px);
	}
	.sub {
		margin-bottom: 14px;
		font-size: 14px;
		line-height: 1.3;
		font-weight: 520;
		letter-spacing: 0.01em;
		color: var(--ink-3);
	}
	.areas {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 32px;
	}
	.areas a {
		display: inline-flex;
		align-items: center;
		gap: 12px;
		font-size: 17px;
	}
	.areas :global(.mark) {
		width: 30px;
		height: 20px;
	}
	/* the faculty: every area with what it is about, side by side */
	.areas.wide {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr));
		gap: 0 clamp(20px, 2.4vw, 40px);
		border-top: 1px solid var(--rule-2);
	}
	.areas.wide a {
		display: grid;
		align-items: start;
		gap: 6px;
		padding: 18px 0 6px;
	}
	.areas.wide :global(.mark) {
		width: 36px;
		height: 24px;
		margin-bottom: 4px;
	}
	.aname {
		font-family: var(--display);
		font-size: 18px;
		line-height: 1.25;
		letter-spacing: -0.01em;
		text-wrap: balance;
		transition: color 0.2s;
	}
	.areas:not(.wide) .aname {
		font-family: var(--body);
		font-size: 17px;
		letter-spacing: 0;
	}
	.about {
		font-size: 14.5px;
		line-height: 1.5;
		color: var(--ink-3);
		text-wrap: pretty;
	}
	.edu {
		max-width: 46em;
		font-size: 16.5px;
		border-top: 1px solid var(--rule-2);
	}

	/* ---- publications, each with its year beside it ---- */
	.pubs {
		--yr: 4.4em;
		--gap: clamp(20px, 2vw, 40px);
		container: pubs / inline-size;
	}
	.pubs > :global(h2) {
		margin-bottom: 8px;
	}
	.kind {
		margin-top: 28px;
	}
	.kind + .kind {
		margin-top: 52px;
	}
	h3 {
		padding-left: calc(var(--yr) + var(--gap) + 33px + var(--gap));
		margin-bottom: 10px;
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
	.row {
		display: grid;
		grid-template-columns: 33px minmax(0, 1fr);
		gap: 8px var(--gap);
		padding: 18px 0 20px;
	}
	.row + .row {
		border-top: 1px dotted var(--rule-2);
	}
	.signs {
		grid-row: span 2;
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
		max-width: 33em;
		font-size: 18px;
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
		max-width: 36em;
		font-size: 14.5px;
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
	/* a wide column: who and where beside the title */
	@container pubs (width >= 1000px) {
		.row {
			grid-template-columns: 33px minmax(0, 1.15fr) minmax(0, 1fr);
		}
		.signs {
			grid-row: auto;
		}
		.title {
			font-size: clamp(18px, 1.05vw, 20px);
		}
		.meta {
			max-width: 38em;
			padding-top: 2px;
			font-size: clamp(14.5px, 0.85vw, 16px);
		}
	}
	@container pubs (width < 560px) {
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
			grid-row: auto;
			grid-auto-flow: column;
			justify-content: start;
			gap: 10px;
			padding-top: 0;
		}
		.signs:empty {
			display: none;
		}
		h3 {
			padding-left: 0;
		}
	}

	@media (hover: hover) {
		.with a:hover,
		.areas a:hover .aname,
		a.title:hover {
			color: var(--amber);
		}
		a.title:hover {
			text-decoration-color: var(--amber);
		}
	}

	/* ---- narrower windows: the person above the record ---- */
	@media (max-width: 1100px) {
		.page,
		.page.alone {
			grid-template-columns: minmax(0, 1fr);
		}
		.person,
		.alone .person {
			display: grid;
			grid-template-columns: clamp(104px, 22vw, 176px) minmax(0, 1fr);
			grid-template-areas:
				'pic who'
				'more more';
			gap: 0 clamp(20px, 4vw, 48px);
		}
		.pic {
			grid-area: pic;
			width: 100%;
		}
		.who {
			grid-area: who;
			align-self: end;
			margin-top: 0;
		}
		.more {
			grid-area: more;
			max-width: 62ch;
		}
		.record {
			margin-top: clamp(56px, 7vw, 80px);
		}
	}
	@media (min-width: 901px) and (max-width: 1100px) {
		.person,
		.alone .person {
			grid-template-areas:
				'pic who'
				'pic more';
			grid-template-rows: auto 1fr;
		}
		.who {
			align-self: start;
		}
	}
	@media (max-width: 900px) {
		.person,
		.alone .person {
			grid-template-columns: clamp(104px, 30vw, 150px) minmax(0, 1fr);
			gap: 0 20px;
		}
		.who h1 {
			font-size: clamp(26px, 6.8vw, 32px);
		}
		.role {
			font-size: 16.5px;
		}
		.bio {
			margin-top: 24px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.with a,
		.aname,
		a.title {
			transition: none;
		}
	}
</style>
