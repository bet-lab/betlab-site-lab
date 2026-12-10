<script lang="ts">
	// One member's page: their room (Room.svelte), then the sheet of what the lab's record holds on them
	// — only the parts there is something for — and the building again, small, to go to another room.
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { t } from '#lib/site/copy.js';
	import { contact, leader } from '#lib/site/facts.js';
	import { areasOf, coauthorsOf, worksBy, type Person } from '#lib/site/people.js';
	import { topics } from '#lib/site/topics.js';
	import { getSite } from '../context.js';
	import AreaMark from '../AreaMark.svelte';
	import WorkRow from '../WorkRow.svelte';
	import { land, leave, watchInput } from './camera.js';
	import { say } from './copy.js';
	import { areaLight, css } from './light.js';
	import Building from './Building.svelte';
	import Room from './Room.svelte';
	import './camera.css';

	let { person }: { person: Person } = $props();
	const site = getSite();
	const lang = $derived(site.lang);

	const lead = $derived(person.group === 'faculty' ? leader : null);
	const areas = $derived(areasOf(person).map((id) => topics.find((x) => x.id === id)!));
	const others = $derived(coauthorsOf(person));
	// each author ("Choi W") stays whole on a line; the lines break only between authors
	const whole = (authors: string) => authors.split(', ').map((a) => a.replaceAll(' ', '\u00a0')).join(', ');
	const years = $derived.by(() => {
		const out: { year: number; works: ReturnType<typeof worksBy> }[] = [];
		for (const w0 of worksBy(person)) {
			const w = { ...w0, authors: whole(w0.authors) };
			const last = out.at(-1);
			if (last?.year === w.year) last.works.push(w);
			else out.push({ year: w.year, works: [w] });
		}
		return out;
	});

	/** whether the record holds anything on them beyond the head of the page */
	const more = $derived(!!(person.interest || lead || areas.length || others.length || years.length));

	onNavigate(leave);
	afterNavigate((nav) => {
		if (nav.type === 'popstate') land();
	});
	$effect(watchInput);
</script>

<svelte:head>
	<title>{person.name} · People · betlab</title>
</svelte:head>

<Room {person} />

{#if more}
<div class="sheet wrap">
	{#if person.interest}
		<section class="part">
			<h2 class="label">{say.interest[lang]}</h2>
			<p class="interest" lang="en">{person.interest}</p>
		</section>
	{/if}

	{#if lead}
		<section class="part">
			<h2 class="label">{say.affiliation[lang]}</h2>
			<div class="facts">
				<p class="place" lang="en">
					{#each contact.placeParts as part, i (part)}{#if i}{' '}{/if}<span>{part}</span>{/each}
				</p>
				<p class="mail"><a class="link" href="mailto:{lead.email}">{lead.email}</a></p>
			</div>
		</section>
	{/if}

	{#if areas.length}
		<section class="part">
			<h2 class="label">{say.areas[lang]}</h2>
			<ul class="areas" lang="en">
				{#each areas as a (a.id)}
					<li style:--c={css(areaLight(a.hue))}>
						<a href={site.to(`research/${a.slug}/`)}>
							<AreaMark area={a.id} />
							<span>{a.name}</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if others.length}
		<section class="part">
			<h2 class="label">{say.coauthors[lang]}</h2>
			<ul class="with" lang="en">
				{#each others as q (q.slug)}
					<li><a class="link" href={site.to(`people-c/${q.slug}/`)}>{q.name}</a></li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if lead}
		<section class="part">
			<h2 class="label">{t.education[lang]}</h2>
			<dl class="rows" lang="en">
				{#each lead.education as [year, what] (year)}
					<div>
						<dt>{year}</dt>
						<dd>{what}</dd>
					</div>
				{/each}
			</dl>
		</section>
		<section class="part">
			<h2 class="label">{t.teaching[lang]}</h2>
			<div class="cols">
				<div>
					<h3 class="sub">{t.undergraduate[lang]}</h3>
					<ul class="rows" lang="en">
						{#each lead.teaching.undergraduate as c (c)}
							<li>{c}</li>
						{/each}
					</ul>
				</div>
				<div>
					<h3 class="sub">{t.graduate[lang]}</h3>
					<ul class="rows" lang="en">
						{#each lead.teaching.graduate as c (c)}
							<li>{c}</li>
						{/each}
					</ul>
				</div>
			</div>
		</section>
	{/if}

	{#if years.length}
		<section class="part works">
			<h2 class="label">{say.works[lang]}</h2>
			<div>
				{#each years as y (y.year)}
					<div class="year">
						<h3>{y.year}</h3>
						<ul class="rows">
							{#each y.works as w (w.title)}
								<WorkRow work={w} stack />
							{/each}
						</ul>
					</div>
				{/each}
			</div>
		</section>
	{/if}
</div>
{/if}

<section class="others" class:close={!more} aria-labelledby="pc-others">
	<h2 id="pc-others" class="label wrap">{say.building[lang]}</h2>
	<Building compact current={person.slug} />
</section>

<style>
	.sheet {
		padding-top: clamp(16px, 2vw, 32px);
	}
	.part {
		display: grid;
		grid-template-columns: 200px minmax(0, 1fr);
		gap: 14px 24px;
		padding: 26px 0 30px;
		border-top: 1px dotted var(--rule);
	}
	.part:first-child {
		border-top: 0;
	}
	.part > .label {
		padding-top: 6px;
	}
	.interest {
		max-width: 34ch;
		font-family: var(--display);
		font-size: clamp(24px, 2.3vw, 34px);
		line-height: 1.22;
		font-weight: 340;
		letter-spacing: -0.016em;
		text-wrap: balance;
	}
	.facts {
		display: grid;
		gap: 8px;
		font-size: 18px;
	}
	.place span {
		white-space: nowrap;
	}
	.areas {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 330px), 1fr));
		gap: 6px 36px;
	}
	.areas a {
		display: inline-flex;
		align-items: center;
		gap: 12px;
		padding: 4px 0;
		font-size: 17px;
		white-space: nowrap;
		text-decoration: underline;
		text-decoration-color: var(--rule);
		text-underline-offset: 0.26em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	.areas a:hover {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	/* each area's sign in the colour its light takes in the room */
	.areas :global(.mark) {
		width: 30px;
		height: 20px;
		color: var(--c);
	}
	.with {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 32px;
		font-size: 18px;
	}
	.with a {
		white-space: nowrap;
	}
	dl div {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr);
		gap: 16px;
		padding: 12px 0;
	}
	dt {
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 28px clamp(32px, 5vw, 88px);
	}
	.cols li {
		padding: 11px 0;
		text-wrap: balance;
	}
	/* where a paper appeared: two even lines rather than a citation tail left alone */
	.works :global(.in) {
		text-wrap: balance;
	}
	.works :global(.by) {
		text-wrap: pretty;
	}
	.sub {
		margin-bottom: 8px;
		font-size: 14px;
		font-weight: 400;
		color: var(--ink-3);
	}
	.works .year {
		grid-template-columns: 96px minmax(0, 1fr);
		padding-top: 0;
	}
	.works .year + .year {
		margin-top: 28px;
	}
	.works .year > h3 {
		position: sticky;
		top: calc(var(--head) + 16px);
		align-self: start;
		padding-top: 20px;
		font-family: var(--display);
		font-size: 24px;
		line-height: 1;
		font-weight: 360;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}
	.others {
		margin-top: clamp(48px, 7vw, 104px);
		padding-top: 28px;
		border-top: 1px dotted var(--rule);
	}
	/* straight under the room when there is no sheet between */
	.others.close {
		margin-top: 0;
		border-top: 0;
	}
	.others > .label {
		display: block;
	}
	.others :global(.building) {
		margin-top: -36px;
	}
	@media (max-width: 900px) {
		.part,
		.cols {
			grid-template-columns: minmax(0, 1fr);
		}
		.works .year {
			grid-template-columns: minmax(0, 1fr);
		}
		.works .year > h3 {
			position: static;
			padding: 4px 0 10px;
		}
	}
</style>
