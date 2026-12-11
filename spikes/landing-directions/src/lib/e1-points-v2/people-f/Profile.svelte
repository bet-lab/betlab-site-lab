<script lang="ts">
	// F, a profile: the picture from the wall, larger, with the name, the position and what the person
	// works on set beside its foot like a caption; then the record in full width (the members they have
	// written with, the group leader's education and teaching, the publications whose author lists
	// carry the person's name). What the record does not have is not shown. The page ends on the wall
	// again, as one row of small pictures of everyone that slides sideways, this person's marked: the
	// way to any other member.
	import { t } from '#lib/site/copy.js';
	import { leader } from '#lib/site/facts.js';
	import { areasOf, coauthorsOf, people, worksBy, type Person } from '#lib/site/people.js';
	import { topics } from '#lib/site/topics.js';
	import AreaMark from '../AreaMark.svelte';
	import { getSite } from '../context.js';
	import { picName } from '../people-kit/back.js';
	import { say } from '../people-kit/copy.js';
	import Education from '../people-kit/Education.svelte';
	import Papers from '../people-kit/Papers.svelte';
	import { photoOf } from '../people-kit/photos.js';
	import { groupName } from '../people-kit/roster.js';
	import Teaching from '../people-kit/Teaching.svelte';
	import { HERE, PREFIX } from './here.js';

	let { person }: { person: Person } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const p = $derived(person);
	const ph = $derived(photoOf(p));
	const lead = $derived(p.name === leader.name);
	const areas = $derived(areasOf(p).map((id) => topics.find((x) => x.id === id)!));
	const works = $derived(worksBy(p));
	const coauthors = $derived(coauthorsOf(p));

	// the row of everyone opens with this person's picture in view (only the row moves, not the page)
	function centreHere(strip: HTMLElement) {
		const here = strip.querySelector<HTMLElement>('[aria-current="page"]');
		if (!here) return;
		const s = strip.getBoundingClientRect();
		const h = here.getBoundingClientRect();
		// the member's place inside the row, whatever the row's own position on the page
		const at = h.left - s.left + strip.scrollLeft;
		strip.scrollLeft = Math.max(0, at - (strip.clientWidth - h.width) / 2);
	}
</script>

<svelte:head>
	<title>{p.name} · People · betlab</title>
</svelte:head>

<div class="wrap top">
	<a class="link" href={site.to(HERE)}>{say.back[lang]}</a>
</div>

<header class="wrap who">
	<div class="pic" data-pic style:view-transition-name={picName(PREFIX, p.slug)}>
		{#if ph}<img {...ph} sizes="(max-width: 346px) 104px, (max-width: 500px) 30vw, (max-width: 900px) 150px, (max-width: 1058px) 180px, (max-width: 1458px) 17vw, 248px" alt={p.name} decoding="async" />{/if}
	</div>
	<div class="caption">
		<p class="label">{groupName(p.group, lang)}</p>
		<h1 lang="en">{p.name}</h1>
		<p class="role" lang="en">{p.role}</p>
	</div>
	{#if lead || p.email}
		<div class="reach">
			{#if lead}
				<p class="at" lang="en">
					{#each leader.affiliation.split(', ') as part, i (part)}{i ? ', ' : ''}<span class="unit">{part}</span>{/each}
				</p>
			{/if}
			{#if p.email}
				<p class="mail" lang="en"><a class="link" href="mailto:{p.email}">{p.email}</a></p>
			{/if}
		</div>
	{/if}
	{#if p.interest || areas.length}
		<div class="works-on">
			{#if p.interest}
				<p class="interest"><span class="label">{t.interest[lang]}</span><span lang="en">{p.interest}</span></p>
			{/if}
			{#if areas.length}
				<ul class="areas" aria-label={t.areas[lang]}>
					{#each areas as a (a.id)}
						<li><a href={site.to(`research/${a.slug}/`)} lang="en"><AreaMark area={a.id} />{a.name}</a></li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}
</header>

{#if coauthors.length || lead || works.length}
	<div class="wrap record">
		{#if coauthors.length}
			<section class="block">
				<h2 class="h-sec">{say.writtenWith[lang]}</h2>
				<ul class="with" lang="en">
					{#each coauthors as q (q.slug)}
						{@const qph = photoOf(q)}
						<li>
							<a href={site.to(`${HERE}${q.slug}/`)}>
								<span class="mini">{#if qph}<img {...qph} sizes="88px" alt="" loading="lazy" decoding="async" />{/if}</span>
								<span class="qname">{q.name}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		{#if lead}
			<div class="pair">
				<section class="block">
					<h2 class="h-sec">{t.education[lang]}</h2>
					<Education />
				</section>
				<section class="block">
					<h2 class="h-sec">{t.teaching[lang]}</h2>
					<Teaching {lang} />
				</section>
			</div>
		{/if}
		{#if works.length}
			<section class="block">
				<h2 class="h-sec">{say.publications[lang]}</h2>
				<Papers {works} {lang} />
			</section>
		{/if}
	</div>
{/if}

{#if people.length > 1}
	<nav class="wrap everyone" aria-labelledby="pf-everyone">
		<p class="label" id="pf-everyone">{t.members[lang]}</p>
		<ul class="strip" {@attach centreHere}>
			{#each people as q (q.slug)}
				{@const qph = photoOf(q)}
				<li>
					<a href={site.to(`${HERE}${q.slug}/`)} aria-current={q.slug === p.slug ? 'page' : undefined}>
						<span class="mini">{#if qph}<img {...qph} sizes="88px" alt="" loading="lazy" decoding="async" />{/if}</span>
						<span class="sname" lang="en">{q.name}</span>
					</a>
				</li>
			{/each}
		</ul>
	</nav>
{/if}

<style>
	/* a word wider than its column (a very long name, an address) breaks rather than runs out */
	.who,
	.record,
	.everyone {
		overflow-wrap: break-word;
	}
	.top {
		padding-top: calc(var(--head) + clamp(28px, 4vw, 52px));
		font-size: 15.5px;
	}

	/* the picture, and beside its foot who this is */
	.who {
		display: grid;
		grid-template-columns: clamp(180px, 17vw, 248px) minmax(0, 1fr);
		grid-template-areas:
			'pic .'
			'pic cap'
			'pic reach'
			'pic on';
		grid-template-rows: 1fr auto auto auto;
		gap: 0 clamp(32px, 4vw, 72px);
		margin-top: clamp(24px, 3vw, 40px);
		padding-bottom: clamp(48px, 5vw, 80px);
	}
	.pic,
	.mini {
		display: block;
		overflow: hidden;
		background-color: #0d1520;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.92 0 0 0 0 0.9 0 0 0 0 0.86 0.13 0 0 0 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
		background-size: 180px 180px;
	}
	.pic {
		grid-area: pic;
		aspect-ratio: 3 / 4;
	}
	.pic img,
	.mini img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 30%;
	}
	.caption {
		grid-area: cap;
		max-width: 760px;
	}
	h1 {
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
	.reach {
		grid-area: reach;
		margin-top: 2px;
	}
	.at {
		font-size: 17px;
		color: var(--ink-2);
	}
	/* a part of the address stays on one line where it fits, and breaks inside only when wider than the column */
	.unit {
		display: inline-block;
		max-width: 100%;
		text-wrap: balance;
	}
	.at + .mail,
	.mail:first-child {
		margin-top: 16px;
	}
	.mail {
		font-size: 16px;
	}
	.works-on {
		grid-area: on;
		max-width: 760px;
		display: grid;
		gap: 16px;
		margin-top: 52px;
		padding-top: 22px;
		border-top: 1px dotted var(--rule);
	}
	.interest {
		display: grid;
		gap: 6px;
		font-size: 19px;
		line-height: 1.45;
		color: var(--ink-2);
		text-wrap: balance;
	}
	.areas {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 28px;
	}
	.areas a {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		font-size: 16px;
		transition: color 0.2s;
	}
	.areas a:hover {
		color: var(--amber);
	}
	.areas :global(.mark) {
		width: 30px;
		height: 20px;
	}

	.record {
		padding-bottom: clamp(48px, 6vw, 96px);
	}
	.block + .block,
	.block + .pair,
	.pair + .block {
		margin-top: clamp(48px, 5vw, 72px);
	}
	.block > :global(h2) {
		margin-bottom: 18px;
	}
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
		gap: 48px clamp(32px, 4vw, 72px);
	}
	.pair .block + .block {
		margin-top: 0;
	}
	.with {
		display: flex;
		flex-wrap: wrap;
		gap: 16px 20px;
	}
	.with a {
		display: grid;
		gap: 8px;
		width: 88px;
	}
	.with .mini {
		aspect-ratio: 3 / 4;
	}
	.qname {
		font-size: 15px;
		line-height: 1.3;
		transition: color 0.2s;
	}
	.with a:hover .qname {
		color: var(--amber);
	}

	/* everyone, as one row that slides sideways */
	.everyone {
		padding-top: 22px;
		padding-bottom: clamp(48px, 6vw, 88px);
		border-top: 1px dotted var(--rule);
		background-clip: content-box;
	}
	.everyone > .label {
		margin-bottom: 16px;
	}
	.strip {
		display: flex;
		gap: 8px;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		/* the row rests with a picture in its middle, as it opens with this member's */
		scroll-snap-type: x proximity;
		padding-bottom: 12px;
		scrollbar-width: thin;
		scrollbar-color: var(--rule) transparent;
	}
	.strip li {
		flex: none;
		scroll-snap-align: center;
	}
	.strip a {
		display: grid;
		gap: 8px;
		width: 88px;
		padding-bottom: 4px;
	}
	.strip .mini {
		aspect-ratio: 3 / 4;
		transition: filter 0.25s;
	}
	.sname {
		font-size: 14px;
		line-height: 1.3;
		color: var(--ink-2);
		text-wrap: balance;
		transition: color 0.2s;
	}
	.strip a:hover .sname {
		color: var(--amber);
	}
	.strip a:hover .mini {
		filter: brightness(1.18);
	}
	/* this person: marked under the name, as the menu marks its page */
	.strip a[aria-current='page'] .sname {
		color: var(--ink);
		text-decoration: underline;
		text-decoration-color: var(--amber);
		text-underline-offset: 0.3em;
	}
	.strip a[aria-current='page'] .mini {
		box-shadow: inset 0 0 0 1px var(--amber);
	}
	.strip a:focus-visible {
		outline-offset: 2px;
	}

	@media (max-width: 900px) {
		/* what the person works on goes under the picture, across the page */
		.who {
			grid-template-columns: clamp(104px, 30vw, 150px) minmax(0, 1fr);
			grid-template-areas:
				'pic cap'
				'reach reach'
				'on on';
			grid-template-rows: auto;
			gap: 0 18px;
		}
		.reach {
			margin-top: 22px;
		}
		.at + .mail {
			margin-top: 12px;
		}
		.mail:first-child {
			margin-top: 0;
		}
		.caption {
			align-self: end;
		}
		.works-on {
			margin-top: 24px;
		}
		h1 {
			font-size: clamp(26px, 6.8vw, 32px);
		}
		.role {
			font-size: 16px;
		}
		.at,
		.mail {
			font-size: 15px;
		}
		.interest {
			font-size: 17px;
		}
		.pair {
			grid-template-columns: 1fr;
		}
		.strip a {
			width: 72px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.areas a,
		.qname,
		.sname,
		.strip .mini {
			transition: none;
		}
	}
</style>
