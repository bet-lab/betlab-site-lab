<script lang="ts">
	// D, a profile: the card's picture, a little larger, in a narrow left column, where it stays while
	// the page moves; beside it the name, the position and what the record says of the person (research
	// interest, the research areas of their publications, the members they have written with; for the
	// group leader affiliation, email, education and teaching), then the publications whose author
	// lists carry the person's name. What the record does not have is not given a place. The page ends with the members
	// before and after this one in the list.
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
</div>

<article class="wrap sheet">
	<div class="side">
		<div class="pic" data-pic style:view-transition-name={picName(PREFIX, p.slug)}>
			{#if ph}<img {...ph} sizes="(max-width: 346px) 104px, (max-width: 500px) 30vw, (max-width: 900px) 150px, (max-width: 1176px) 200px, (max-width: 1458px) 17vw, 248px" alt={p.name} decoding="async" />{/if}
		</div>
	</div>

	<header class="who">
		<p class="label">{groupName(p.group, lang)}</p>
		<h1 lang="en">{p.name}</h1>
		<p class="role" lang="en">{p.role}</p>
	</header>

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

	<div class="body">
		{#if p.interest || areas.length || coauthors.length}
			<dl class="facts rows">
				{#if p.interest}
					<div>
						<dt>{t.interest[lang]}</dt>
						<dd lang="en">{p.interest}</dd>
					</div>
				{/if}
				{#if areas.length}
					<div>
						<dt>{t.areas[lang]}</dt>
						<dd>
							<ul class="areas" lang="en">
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

		{#if lead}
			<section class="block">
				<h2 class="h-sec">{t.education[lang]}</h2>
				<Education />
			</section>
			<section class="block">
				<h2 class="h-sec">{t.teaching[lang]}</h2>
				<Teaching {lang} />
			</section>
		{/if}

		{#if works.length}
			<section class="block">
				<h2 class="h-sec">{say.publications[lang]}</h2>
				<Papers {works} {lang} />
			</section>
		{/if}
	</div>
</article>

{#if ways.length}
	<nav class="wrap others" aria-label={say.between[lang]}>
		{#each ways as w (w.side)}
			{@const wph = photoOf(w.who)}
			{@const [oHead, oEnd] = tie(w.who.role)}
			<a class="other {w.side}" href={site.to(`${HERE}${w.who.slug}/`)}>
				<span class="mini">{#if wph}<img {...wph} sizes="72px" alt="" loading="lazy" decoding="async" />{/if}</span>
				<span class="text">
					<span class="label">{say[w.side][lang]}</span>
					<span class="oname" lang="en">{w.who.name}</span>
					<span class="orole" lang="en">{oHead}<span class="nw">{oEnd}</span></span>
				</span>
			</a>
		{/each}
	</nav>
{/if}

<style>
	/* a word wider than its column (a very long name, an address) breaks rather than runs out */
	.sheet,
	.others {
		overflow-wrap: break-word;
	}
	.top {
		padding-top: calc(var(--head) + clamp(28px, 4vw, 52px));
		font-size: 15.5px;
	}

	/* the picture on the left, in a column of its own width, the person on the right; the picture
	   stays in view while the right column moves */
	.sheet {
		display: grid;
		grid-template-columns: clamp(200px, 17vw, 248px) minmax(0, 1fr);
		grid-template-areas:
			'side who'
			'side reach'
			'side body';
		grid-template-rows: auto auto 1fr;
		gap: 0 clamp(40px, 5.6vw, 104px);
		margin-top: clamp(24px, 3vw, 40px);
		padding-bottom: clamp(64px, 8vw, 120px);
	}
	.side {
		grid-area: side;
		position: sticky;
		top: calc(var(--head) + 28px);
		align-self: start;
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

	.who {
		grid-area: who;
	}
	.reach {
		grid-area: reach;
		margin-top: 4px;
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
		color: var(--ink);
		text-wrap: balance;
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
	/* the last two words of a position (short enough for any column) */
	.nw {
		white-space: nowrap;
	}
	.at + .mail,
	.mail:first-child {
		margin-top: 18px;
	}
	.mail {
		font-size: 16px;
	}

	.body {
		grid-area: body;
		min-width: 0;
		padding-top: 36px;
	}
	.facts > div {
		display: grid;
		grid-template-columns: 168px minmax(0, 1fr);
		gap: 6px 24px;
		padding: 18px 0;
	}
	.facts dt {
		padding-top: 2px;
		font-size: 14px;
		font-weight: 520;
		letter-spacing: 0.01em;
		color: var(--ink-3);
	}
	.facts dd {
		font-size: 17px;
	}
	.areas {
		display: grid;
		gap: 10px;
	}
	.areas a,
	.with a {
		display: inline-flex;
		align-items: center;
		gap: 12px;
		transition: color 0.2s;
	}
	.areas a:hover,
	.with a:hover {
		color: var(--amber);
	}
	.areas :global(.mark) {
		width: 30px;
		height: 20px;
	}
	.with {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 28px;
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
	.block {
		margin-top: clamp(48px, 5vw, 72px);
	}
	.block > :global(h2) {
		margin-bottom: 18px;
	}

	/* the members before and after, at the foot of the page */
	.others {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 24px clamp(24px, 4vw, 64px);
		padding-bottom: clamp(48px, 6vw, 88px);
	}
	.other {
		display: grid;
		grid-template-columns: 72px minmax(0, 1fr);
		align-items: end;
		gap: 20px;
		padding-top: 24px;
		border-top: 1px dotted var(--rule);
	}
	.other.after {
		grid-column: 2;
	}
	.other .mini {
		width: 72px;
		transition: background-color 0.3s var(--ease);
	}
	.text {
		display: grid;
		gap: 4px;
	}
	.oname {
		font-family: var(--display);
		font-size: clamp(19px, 1.5vw, 22px);
		line-height: 1.2;
		letter-spacing: -0.012em;
		transition: color 0.2s;
	}
	.orole {
		font-size: 14.5px;
		color: var(--ink-3);
		text-wrap: balance;
	}
	@media (hover: hover) {
		.other:hover .oname {
			color: var(--amber);
		}
		.other:hover .mini {
			background-color: #131e2b;
		}
	}

	@media (max-width: 900px) {
		/* the picture beside the name, the record under both */
		.sheet {
			grid-template-columns: clamp(104px, 30vw, 150px) minmax(0, 1fr);
			grid-template-areas:
				'side who'
				'reach reach'
				'body body';
			grid-template-rows: auto;
			gap: 0 20px;
		}
		.side {
			position: static;
		}
		.who {
			align-self: end;
		}
		.reach {
			margin-top: 22px;
		}
		.who h1 {
			font-size: clamp(26px, 6.8vw, 32px);
		}
		.role {
			font-size: 16.5px;
		}
		.at {
			font-size: 15.5px;
		}
		.at + .mail {
			margin-top: 12px;
		}
		.mail:first-child {
			margin-top: 0;
		}
		.mail {
			font-size: 15px;
		}
		.facts > div {
			grid-template-columns: 1fr;
		}
		.others {
			grid-template-columns: 1fr;
		}
		.other.after {
			grid-column: 1;
		}
		.other {
			grid-template-columns: 56px minmax(0, 1fr);
			gap: 16px;
		}
		.other .mini {
			width: 56px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.other .mini,
		.oname,
		.areas a,
		.with a {
			transition: none;
		}
	}
</style>
