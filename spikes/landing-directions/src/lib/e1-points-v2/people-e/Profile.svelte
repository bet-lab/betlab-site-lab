<script lang="ts">
	// E, a profile: an entry of the roster opened up. At its head the line's square picture, grown, with
	// the name, the position and (for the group leader) affiliation and email beside it; under it the
	// record in the roster's own columns — a name for each part on the left, the part on the right:
	// research interest, the research areas of the member's publications, the members they have written
	// with, the leader's education and teaching, the publications whose author lists carry the
	// member's name. A part the record does not have is not shown. At the foot, the lines of the members
	// before and after this one.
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
	import { groupName, neighbours } from '../people-kit/roster.js';
	import Teaching from '../people-kit/Teaching.svelte';
	import { tie } from '../people-kit/words.js';
	import { HERE, PREFIX } from './here.js';
	import { tintOf } from './tint.js';

	let { person }: { person: Person } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const p = $derived(person);
	const ph = $derived(photoOf(p));
	const lead = $derived(p.name === leader.name);
	const areas = $derived(areasOf(p).map((id) => topics.find((x) => x.id === id)!));
	const works = $derived(worksBy(p));
	const coauthors = $derived(coauthorsOf(p));
	const ways = $derived(neighbours(people, p.slug));
</script>

<svelte:head>
	<title>{p.name} · People · betlab</title>
</svelte:head>

<div class="wrap top">
	<a class="link" href={site.to(HERE)}>{say.back[lang]}</a>
	<span class="where">{groupName(p.group, lang)}</span>
</div>

<header class="wrap who">
	<div class="pic" data-pic style:background-color={tintOf(p)} style:view-transition-name={picName(PREFIX, p.slug)}>
		{#if ph}<img {...ph} sizes="(max-width: 900px) 104px, 160px" alt={p.name} decoding="async" />{/if}
	</div>
	<div class="id">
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
</header>

{#if p.interest || areas.length || coauthors.length || lead || works.length}
	<div class="wrap sheet">
		{#if p.interest}
			<section class="part">
				<h2>{t.interest[lang]}</h2>
				<p class="interest" lang="en">{p.interest}</p>
			</section>
		{/if}
		{#if areas.length}
			<section class="part">
				<h2>{t.areas[lang]}</h2>
				<ul class="areas" lang="en">
					{#each areas as a (a.id)}
						<li><a href={site.to(`research/${a.slug}/`)}><AreaMark area={a.id} />{a.name}</a></li>
					{/each}
				</ul>
			</section>
		{/if}
		{#if coauthors.length}
			<section class="part">
				<h2>{say.writtenWith[lang]}</h2>
				<ul class="with" lang="en">
					{#each coauthors as q (q.slug)}
						{@const qph = photoOf(q)}
						{@const [qHead, qEnd] = tie(q.role)}
						<li>
							<a href={site.to(`${HERE}${q.slug}/`)}>
								<span class="mini" style:background-color={tintOf(q)}>{#if qph}<img {...qph} sizes="40px" alt="" loading="lazy" decoding="async" />{/if}</span>
								<span class="qname">{q.name}</span>
								<span class="qrole">{qHead}<span class="nw">{qEnd}</span></span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		{#if lead}
			<section class="part">
				<h2>{t.education[lang]}</h2>
				<Education />
			</section>
			<section class="part">
				<h2>{t.teaching[lang]}</h2>
				<Teaching {lang} />
			</section>
		{/if}
		{#if works.length}
			<section class="part">
				<h2>{say.publications[lang]}</h2>
				<div><Papers {works} {lang} /></div>
			</section>
		{/if}
	</div>
{/if}

{#if ways.length}
	<nav class="wrap others" aria-label={say.between[lang]}>
		{#each ways as w (w.side)}
			{@const wph = photoOf(w.who)}
			{@const [oHead, oEnd] = tie(w.who.role)}
			<a class="other {w.side}" href={site.to(`${HERE}${w.who.slug}/`)}>
				<span class="label">{say[w.side][lang]}</span>
				<span class="mini" style:background-color={tintOf(w.who)}>{#if wph}<img {...wph} sizes="48px" alt="" loading="lazy" decoding="async" />{/if}</span>
				<span class="oname" lang="en">{w.who.name}</span>
				<span class="orole" lang="en">{oHead}<span class="nw">{oEnd}</span></span>
			</a>
		{/each}
	</nav>
{/if}

<style>
	/* a word wider than its column (a very long name, an address) breaks rather than runs out */
	.who,
	.sheet,
	.others {
		overflow-wrap: break-word;
	}
	.top {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 8px 28px;
		padding-top: calc(var(--head) + clamp(28px, 4vw, 52px));
		font-size: 15.5px;
	}
	.where {
		color: var(--ink-3);
	}

	/* the head of the entry: the picture, and beside it who this is */
	.who {
		--label: 200px;
		--gap: clamp(16px, 1.7vw, 28px);
		display: grid;
		grid-template-columns: var(--label) minmax(0, 1fr);
		align-items: end;
		gap: 0 var(--gap);
		margin-top: clamp(28px, 3.4vw, 48px);
		padding-bottom: clamp(32px, 3.4vw, 48px);
	}
	/* smaller than the column it stands in, at the column's start */
	.pic {
		grid-row: span 2;
		width: min(100%, 160px);
		aspect-ratio: 1;
		overflow: hidden;
		box-shadow: inset 0 0 0 1px rgb(235 230 220 / 0.07);
	}
	.pic img,
	.mini img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 30%;
	}
	h1 {
		font-family: var(--display);
		font-size: clamp(30px, 2.9vw, 42px);
		line-height: 1.08;
		font-weight: 360;
		letter-spacing: -0.022em;
		text-wrap: balance;
	}
	.role {
		margin-top: 10px;
		font-size: 18px;
		line-height: 1.4;
		text-wrap: balance;
	}
	.reach {
		grid-column: 2;
		align-self: start;
		margin-top: 2px;
	}
	.at {
		font-size: 16.5px;
		color: var(--ink-2);
	}
	/* a part of the address stays on one line where it fits, and breaks inside only when wider than the column */
	.unit {
		display: inline-block;
		max-width: 100%;
		text-wrap: balance;
	}
	/* the last two words of a position (short enough for any column) */
	.nw {
		white-space: nowrap;
	}
	.at + .mail,
	.mail:first-child {
		margin-top: 14px;
	}
	.mail {
		font-size: 16px;
	}

	/* the record, in the roster's columns: the name of each part on the left */
	.sheet {
		--label: 200px;
		--gap: clamp(16px, 1.7vw, 28px);
		padding-bottom: clamp(56px, 7vw, 104px);
	}
	.part {
		display: grid;
		grid-template-columns: var(--label) minmax(0, 1fr);
		gap: 10px var(--gap);
		padding: 22px 0 24px;
		border-top: 1px solid var(--rule);
	}
	.part > h2 {
		padding-top: 3px;
		font-family: var(--display);
		font-size: 17px;
		line-height: 1.3;
		font-weight: 420;
		color: var(--ink-2);
	}
	.interest {
		max-width: 52ch;
		font-size: 19px;
		line-height: 1.45;
		text-wrap: balance;
	}
	.areas {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 32px;
	}
	.areas a {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		font-size: 16.5px;
		transition: color 0.2s;
	}
	.areas a:hover {
		color: var(--amber);
	}
	.areas :global(.mark) {
		width: 30px;
		height: 20px;
	}
	.with {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
		gap: 12px var(--gap);
	}
	.with a {
		display: grid;
		grid-template-columns: 40px minmax(0, 1fr);
		grid-template-rows: auto auto;
		column-gap: 14px;
		align-items: center;
	}
	.with .mini {
		grid-row: 1 / span 2;
		width: 40px;
	}
	.qname {
		font-size: 17px;
		line-height: 1.25;
		align-self: end;
		transition: color 0.2s;
	}
	.qrole {
		font-size: 14px;
		color: var(--ink-3);
		align-self: start;
		text-wrap: balance;
	}
	.with a:hover .qname {
		color: var(--amber);
	}
	.mini {
		display: block;
		aspect-ratio: 1;
		overflow: hidden;
		box-shadow: inset 0 0 0 1px rgb(235 230 220 / 0.08);
	}

	/* the members before and after, as two lines of the roster */
	.others {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 0 var(--gap, 24px);
		padding-bottom: clamp(48px, 6vw, 88px);
	}
	.other {
		display: grid;
		grid-template-columns: 48px minmax(0, 1fr);
		grid-template-rows: auto auto auto;
		column-gap: 16px;
		padding-top: 16px;
		border-top: 1px solid var(--rule);
	}
	.other.after {
		grid-column: 2;
	}
	.other .label {
		grid-column: 1 / -1;
		margin-bottom: 12px;
	}
	.other .mini {
		grid-row: 2 / span 2;
		width: 48px;
	}
	.oname {
		font-family: var(--display);
		font-size: 19px;
		line-height: 1.2;
		transition: color 0.2s;
	}
	.orole {
		font-size: 14px;
		color: var(--ink-3);
		text-wrap: balance;
	}
	.other:hover .oname {
		color: var(--amber);
	}

	@media (max-width: 1180px) {
		.who,
		.sheet {
			--label: 132px;
		}
	}
	@media (max-width: 900px) {
		.who {
			grid-template-columns: 104px minmax(0, 1fr);
			column-gap: 18px;
		}
		h1 {
			font-size: clamp(26px, 6.8vw, 32px);
		}
		.role {
			font-size: 16px;
		}
		.at {
			font-size: 15px;
		}
		.at + .mail,
		.mail:first-child {
			margin-top: 10px;
		}
		.mail {
			font-size: 15px;
		}
		.part {
			grid-template-columns: 1fr;
		}
		.others {
			grid-template-columns: 1fr;
			gap: 20px;
		}
		.other.after {
			grid-column: 1;
		}
	}
	@media (max-width: 640px) {
		/* the affiliation and the email across the page, under the picture */
		.pic {
			grid-row: auto;
		}
		.reach {
			grid-column: 1 / -1;
			margin-top: 18px;
		}
		.mail:first-child {
			margin-top: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.areas a,
		.qname,
		.oname {
			transition: none;
		}
	}
</style>
