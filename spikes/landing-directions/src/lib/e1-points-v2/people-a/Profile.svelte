<script lang="ts">
	// A member's own page. The first screen is the same for everyone: the name in dots, lit in the
	// person's lights, and what the record says about them (role, group, interest, the areas their
	// papers are in, the members they wrote with). The group leader's education and teaching and a
	// member's papers follow where the record has them. At the foot, the other members' names lead on.
	import { contact, leader } from '#lib/site/facts.js';
	import { areasOf, coauthorsOf, people, worksBy, type Person } from '#lib/site/people.js';
	import { t } from '#lib/site/copy.js';
	import { topics, type TopicId } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';
	import AreaMark from '../AreaMark.svelte';
	import { getSite } from '../context.js';
	import { say } from './copy.js';
	import DotName from './DotName.svelte';
	import Paper from './Paper.svelte';
	import { HOME } from './roster.js';

	let { person }: { person: Person } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const lead = $derived(person.group === 'faculty');
	const areas = $derived(areasOf(person).map((id) => topics.find((x) => x.id === id)!));
	const writers = $derived(coauthorsOf(person));
	const others = $derived(people.filter((q) => q.slug !== person.slug));
	const years = $derived.by(() => {
		const by = new Map<number, Work[]>();
		for (const w of worksBy(person)) by.set(w.year, [...(by.get(w.year) ?? []), w]);
		return [...by];
	});

	/** the area pointed at among the person's areas: its dots come forward in the name */
	let emph: TopicId | null = $state(null);
	let on: string | null = $state(null);
	let focused: string | null = $state(null);
	const lit = $derived(on ?? focused);
	const to = (slug: string) => site.to(`${HOME}${slug}/`);
</script>

<svelte:head>
	<title>{person.name} · betlab</title>
</svelte:head>

<div class="in">
<section class="wrap stage">
	<nav class="strip" aria-label={say.members[lang]}>
		<a class="all" href={site.to(HOME)}>{say.all[lang]}</a>
		<ul lang="en">
			{#each people as q (q.slug)}
				<li><a href={to(q.slug)} aria-current={q.slug === person.slug ? 'page' : undefined}>{q.name}</a></li>
			{/each}
		</ul>
	</nav>

	<h1 class="name" lang="en" data-pa-lens><DotName {person} kind="head" {emph} /></h1>

	<div class="facts">
		<div class="who">
			<p class="role" lang="en">{person.role}</p>
			<p class="group">{say.group[person.group][lang]}</p>
			{#if lead}
				<!-- the school's name breaks only between its parts -->
				<p class="at" lang="en">{#each contact.placeParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}</p>
				<p class="mail"><a class="link" href="mailto:{leader.email}" lang="en">{leader.email}</a></p>
			{/if}
			{#if person.interest}
				<h2 class="label">{say.interest[lang]}</h2>
				<p class="interest" lang="en">{person.interest}</p>
			{/if}
		</div>
		{#if areas.length}
			<div class="areas">
				<h2 class="label">{say.areas[lang]}</h2>
				<ul lang="en">
					{#each areas as a (a.id)}
						<li>
							<a
								href={site.to(`research/${a.slug}/`)}
								onpointerenter={() => (emph = a.id)}
								onpointerleave={() => (emph = null)}
								onfocus={() => (emph = a.id)}
								onblur={() => (emph = null)}><AreaMark area={a.id} lit={emph === a.id} /><span>{a.name}</span></a
							>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
		{#if writers.length}
			<div class="with">
				<h2 class="label">{say.with[lang]}</h2>
				<ul lang="en">
					{#each writers as q (q.slug)}
						<li><a class="link" href={to(q.slug)}>{q.name}</a></li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>
</section>

{#if lead}
	<section class="wrap part record">
		<div>
			<h2 class="h-sec">{t.education[lang]}</h2>
			<dl class="rows" lang="en">
				{#each leader.education as [year, what] (year)}
					<div>
						<dt>{year}</dt>
						<dd>{what}</dd>
					</div>
				{/each}
			</dl>
		</div>
		<div>
			<h2 class="h-sec">{t.teaching[lang]}</h2>
			<h3 class="sub">{t.undergraduate[lang]}</h3>
			<ul class="rows" lang="en">
				{#each leader.teaching.undergraduate as c (c)}
					<li>{c}</li>
				{/each}
			</ul>
			<h3 class="sub">{t.graduate[lang]}</h3>
			<ul class="rows" lang="en">
				{#each leader.teaching.graduate as c (c)}
					<li>{c}</li>
				{/each}
			</ul>
		</div>
	</section>
{/if}

{#if years.length}
	<section class="wrap part papers">
		<h2 class="h-sec">{say.publications[lang]}</h2>
		{#each years as [year, works] (year)}
			<div class="year-group">
				<h3>{year}</h3>
				<ul class="rows">
					{#each works as w (w.title)}
						<Paper work={w} lit={emph} />
					{/each}
				</ul>
			</div>
		{/each}
	</section>
{/if}

<nav class="wrap part others" aria-label={say.others[lang]}>
	<ul>
		{#each others as q (q.slug)}
			<li>
				<a
					href={to(q.slug)}
					onpointerenter={(e) => {
						if (e.pointerType === 'mouse') on = q.slug;
					}}
					onpointerleave={() => {
						if (on === q.slug) on = null;
					}}
					onpointerdown={() => (on = q.slug)}
					onfocus={() => (focused = q.slug)}
					onblur={() => {
						if (focused === q.slug) focused = null;
					}}
				>
					<span class="other-name" lang="en"><DotName person={q} kind="other" lit={lit === q.slug} dim={lit !== null && lit !== q.slug} /></span>
					<span class="other-role" lang="en">{q.role}</span>
				</a>
			</li>
		{/each}
	</ul>
</nav>
</div>

<style>
	/* the page's text comes in by itself: the site's cross-fade is skipped between People pages */
	.in {
		animation: pa-in 0.5s var(--ease) both;
	}
	@keyframes pa-in {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.in {
			animation: none;
		}
	}
	.unit {
		white-space: nowrap;
	}

	/* ---- the first screen ---- */
	.stage {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		min-height: 100vh;
		min-height: 100svh;
		padding-top: calc(var(--head) + 22px);
		padding-bottom: clamp(44px, 5vw, 80px);
	}
	.strip {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px clamp(20px, 2.4vw, 36px);
		font-size: 15px;
	}
	.strip ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0 clamp(16px, 1.8vw, 28px);
	}
	.strip a {
		position: relative;
		display: inline-flex;
		align-items: center;
		min-height: 40px;
		white-space: nowrap;
		color: var(--ink-3);
		transition: color 0.2s;
	}
	.strip a:hover,
	.strip .all {
		color: var(--ink);
	}
	.strip .all {
		padding-right: clamp(20px, 2.4vw, 36px);
		border-right: 1px dotted var(--rule);
		text-decoration: underline;
		text-decoration-color: var(--amber);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.24em;
	}
	.strip .all:hover {
		color: var(--amber);
	}
	.strip a[aria-current='page'] {
		color: var(--ink);
	}
	.strip a[aria-current='page']::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 6px;
		border-bottom: 1px dotted var(--amber);
	}
	.name {
		align-self: center;
		padding-block: clamp(40px, 6vw, 96px);
		font-size: clamp(54px, 10.4vw, 212px);
		line-height: 1;
	}
	.facts {
		display: grid;
		grid-template-columns: minmax(0, 1.3fr) minmax(0, 1.3fr) minmax(0, 1fr);
		gap: 32px clamp(32px, 4vw, 72px);
		padding-top: 26px;
		border-top: 1px dotted var(--rule);
	}
	.role {
		font-size: 19px;
		line-height: 1.4;
		text-wrap: balance;
	}
	.group {
		margin-top: 4px;
		color: var(--ink-2);
	}
	.at {
		margin-top: 14px;
		color: var(--ink-2);
	}
	.mail {
		margin-top: 4px;
	}
	.who .label {
		margin-top: 22px;
	}
	.interest {
		margin-top: 6px;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.facts .label {
		margin-bottom: 10px;
	}
	.areas li a {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 34px;
		font-size: 16px;
		color: var(--ink-2);
		transition: color 0.2s;
	}
	.areas li a :global(.mark) {
		width: 27px;
		height: 18px;
	}
	.areas li a:hover,
	.areas li a:focus-visible {
		color: var(--ink);
	}
	.areas li a span {
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.24em;
		transition: text-decoration-color 0.2s;
	}
	.areas li a:hover span,
	.areas li a:focus-visible span {
		text-decoration-color: var(--amber);
	}
	.with li {
		min-height: 34px;
		display: flex;
		align-items: center;
		font-size: 16px;
	}

	/* ---- what follows ---- */
	.part {
		margin-top: clamp(56px, 7vw, 112px);
		padding-top: 28px;
		border-top: 1px dotted var(--rule);
	}
	.record {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 40px clamp(32px, 5vw, 88px);
	}
	.record .h-sec,
	.papers > .h-sec {
		margin-bottom: 18px;
	}
	dl div {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr);
		gap: 16px;
		padding: 13px 0;
	}
	dt {
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.record li {
		padding: 11px 0;
	}
	.record li,
	dd,
	.other-role {
		text-wrap: balance;
	}
	.sub {
		margin: 24px 0 8px;
		font-size: 14px;
		font-weight: 520;
		color: var(--ink-3);
	}
	.record .h-sec + .sub {
		margin-top: 0;
	}
	.year-group {
		display: grid;
		grid-template-columns: 132px minmax(0, 1fr);
		gap: 0 24px;
		padding-top: 12px;
	}
	.year-group + .year-group {
		margin-top: 36px;
	}
	.year-group h3 {
		position: sticky;
		top: calc(var(--head) + 16px);
		align-self: start;
		padding-top: 18px;
		font-family: var(--display);
		font-size: 26px;
		line-height: 1;
		font-weight: 360;
		letter-spacing: -0.01em;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}

	/* ---- the other members ---- */
	.others ul {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 24px clamp(24px, 3vw, 56px);
	}
	.others a {
		display: block;
		padding: 18px 0 8px;
	}
	.other-name {
		display: block;
		font-size: clamp(34px, 3.7vw, 76px);
		line-height: 1;
	}
	.other-role {
		display: block;
		margin-top: 14px;
		font-size: 15.5px;
		color: var(--ink-3);
		transition: color 0.25s;
	}
	.others a:hover .other-role,
	.others a:focus-visible .other-role {
		color: var(--ink-2);
	}
	.others a:focus-visible {
		outline-offset: 6px;
	}

	@media (max-width: 1100px) {
		.facts {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
		.with {
			grid-column: 2;
		}
	}
	@media (max-width: 600px) {
		/* on a phone the way back stays at the head; the other members wait at the foot */
		.strip ul {
			display: none;
		}
		.strip .all {
			border-right: 0;
		}
	}
	@media (max-width: 900px) {
		.stage {
			min-height: 0;
			padding-top: calc(var(--head) + 14px);
		}
		.name {
			padding-block: 44px 40px;
			font-size: clamp(44px, 14vw, 96px);
		}
		.facts,
		.record,
		.year-group,
		.others ul {
			grid-template-columns: minmax(0, 1fr);
		}
		.with {
			grid-column: auto;
		}
		.year-group h3 {
			position: static;
			padding: 0 0 12px;
		}
		.other-name {
			font-size: clamp(36px, 11vw, 64px);
		}
	}
</style>
