<script lang="ts">
	// One person's page, set like the opening spread of a magazine piece. Over it runs a line with the
	// way back to everyone and the four names (the person's own marked). The name stands across the
	// page at one size for everyone, on the band of dots in the colours of their research areas. Under
	// it the spread: on the left page what the record says of the person (position, interest, areas
	// with the way to each area's page, the members they have written with, and for the group leader
	// affiliation and email); on the right page what they have done (the leader's education and
	// teaching, and the publications whose author lists carry the person's name). A person with nothing
	// for the right page has a single page instead, and no space is kept for what is not there. The
	// spread ends with the way on to the next member.
	import { t } from '#lib/site/copy.js';
	import { leader } from '#lib/site/facts.js';
	import { areasOf, coauthorsOf, people, worksBy, type Person } from '#lib/site/people.js';
	import { topics } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';
	import AreaMark from '../AreaMark.svelte';
	import { getSite } from '../context.js';
		import { say } from './copy.js';
	import Paper from './Paper.svelte';
	import { getBand, HERE, NAME, nextOf, ROLE, tonesOf } from './state.svelte.js';
	import { tie } from './words.js';

	let { person }: { person: Person } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
	const band = getBand();

	const p = $derived(person);
	const lead = $derived(p.group === 'faculty');
	const areas = $derived(areasOf(p).map((id) => topics.find((x) => x.id === id)!));
	const works = $derived(worksBy(p));
	const coauthors = $derived(coauthorsOf(p));
	const next = $derived(nextOf(p.slug));
	const right = $derived(lead || works.length > 0);

	const kinds = ['journal', 'conference', 'other'] as const;
	const byYear = (list: Work[]) => {
		const by: { year: number; items: Work[] }[] = [];
		for (const w of list) {
			const last = by.at(-1);
			if (last && last.year === w.year) last.items.push(w);
			else by.push({ year: w.year, items: [w] });
		}
		return by;
	};
	/** a degree and the school that gave it: each kept whole */
	const splitOnce = (s: string) => {
		const at = s.indexOf(', ');
		return at < 0 ? [s] : [s.slice(0, at), s.slice(at + 2)];
	};
	const parts = $derived(kinds.map((id) => ({ id, years: byYear(works.filter((w) => w.type === id)) })).filter((k) => k.years.length > 0));

	let title: HTMLElement | undefined = $state();
	let onward: HTMLElement | undefined = $state();
	/** the way on is pointed at: the band goes to the next member's name in their colours */
	let ahead = $state(false);
	let from: { x: number; y: number } | undefined;

	$effect(() => {
		if (!title) return;
		if (ahead && onward) {
			band.aim = { el: onward, tones: tonesOf(next), key: `next:${next.slug}`, reach: 0.7, from };
			return;
		}
		// arriving from another profile, the new colours come in from the side the name comes from
		const turn = document.documentElement.dataset.pbTurn;
		const r = title.getBoundingClientRect();
		const side = turn === 'next' ? { x: innerWidth, y: r.top + r.height / 2 } : turn === 'prev' ? { x: 0, y: r.top + r.height / 2 } : undefined;
		band.aim = { el: title, tones: tonesOf(p), key: p.slug, reach: innerWidth > 700 ? 0.62 : 0.95, from: from ?? side };
	});

	const point = (on: boolean) => (e: PointerEvent) => {
		if (e.pointerType !== 'mouse') return;
		from = { x: e.clientX, y: e.clientY };
		ahead = on;
	};
</script>

<svelte:head>
	<title>{p.name} · People · betlab</title>
</svelte:head>

<nav class="wrap run" aria-label={t.members[lang]}>
	<a class="link back" href={site.to(HERE)}>{say.back[lang]}</a>
	<ul lang="en">
		{#each people as q (q.slug)}
			<li>
				{#if q.slug === p.slug}
					<a class="here" href={site.to(`${HERE}${q.slug}/`)} aria-current="page">{q.name}</a>
				{:else}
					<a href={site.to(`${HERE}${q.slug}/`)}>{q.name}</a>
				{/if}
			</li>
		{/each}
	</ul>
</nav>

<header class="wrap top">
	<h1 lang="en" bind:this={title} style:view-transition-name={NAME}>{p.name}</h1>
</header>

<div class={['wrap spread', { single: !right }]}>
	<div class="left">
		<p class="role" lang="en" style:view-transition-name={ROLE}>{p.role}</p>
		{#if lead}
			<p class="at" lang="en">
				{#each leader.affiliation.split(', ') as part, i (part)}{i ? ', ' : ''}<span class="unit">{part}</span>{/each}
			</p>
		{/if}
		<dl class="facts">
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
								<li style:--tone={a.hue}>
									<a href={site.to(`research/${a.slug}/`)}><AreaMark area={a.id} />{a.name}</a>
								</li>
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
								<li><a href={site.to(`${HERE}${q.slug}/`)}>{q.name}</a></li>
							{/each}
						</ul>
					</dd>
				</div>
			{/if}
			{#if p.email}
				<div>
					<dt>{t.email[lang]}</dt>
					<dd lang="en"><a class="link" href="mailto:{p.email}">{p.email}</a></dd>
				</div>
			{/if}
		</dl>
	</div>

	{#if right}
		<div class="fold" aria-hidden="true"></div>
		<div class="right">
			{#if lead}
				<section class="block">
					<h2 class="h-sec">{t.education[lang]}</h2>
					<dl class="rows edu" lang="en">
						{#each leader.education as [year, what] (year)}
							<div>
								<dt>{year}</dt>
								<dd>
									{#each splitOnce(what) as part, i (i)}{i ? ', ' : ''}<span class="unit">{part}</span>{/each}
								</dd>
							</div>
						{/each}
					</dl>
				</section>
				<section class="block">
					<h2 class="h-sec">{t.teaching[lang]}</h2>
					<div class="courses">
						{#each [['undergraduate', leader.teaching.undergraduate], ['graduate', leader.teaching.graduate]] as const as [level, list] (level)}
							<div>
								<h3>{t[level][lang]}</h3>
								<ul class="rows" lang="en">
									{#each list as c (c)}
										{@const [head, end] = tie(c)}
										<li>{head}<span class="unit">{end}</span></li>
									{/each}
								</ul>
							</div>
						{/each}
					</div>
				</section>
			{/if}
			{#if parts.length}
				<section class="block">
					<h2 class="h-sec">{say.publications[lang]}</h2>
					{#each parts as k (k.id)}
						<section class="kind">
							<h3>{t.pubKinds[k.id][lang]}</h3>
							{#each k.years as group (group.year)}
								<div class="year-b">
									<p class="yr">{group.year}</p>
									<ul class="rows">
										{#each group.items as w (w.title + w.venue)}
											<Paper work={w} byline={p.byline} />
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
</div>

<nav class="wrap onward" aria-label={say.nextMember[lang]}>
	<a href={site.to(`${HERE}${next.slug}/`)} onpointerenter={point(true)} onpointerleave={point(false)}>
		<span class="label">{say.nextMember[lang]}</span>
		<span class="nname" lang="en" bind:this={onward}>{next.name}</span>
		<span class="nrole" lang="en">{next.role}</span>
	</a>
</nav>

<style>
	/* ---- the running line: back to everyone, and the four names ---- */
	.run {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 6px 32px;
		padding-top: calc(var(--head) + 18px);
		padding-bottom: 12px;
		font-size: 15px;
	}
	/* the fine dotted rules keep to the page's margins */
	.run,
	.spread {
		position: relative;
	}
	.run::after,
	.spread::before {
		content: '';
		position: absolute;
		left: var(--pad);
		right: var(--pad);
		border-top: 1px dotted var(--rule);
	}
	.run::after {
		bottom: 0;
	}
	.spread::before {
		top: 0;
	}
	.run ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0 26px;
	}
	.run ul a {
		position: relative;
		display: inline-flex;
		align-items: center;
		min-height: 40px;
		white-space: nowrap;
		color: var(--ink-2);
		transition: color 0.2s;
	}
	.run ul a:hover {
		color: var(--ink);
	}
	/* the person whose page this is: in full ink, with the dotted line the head line uses */
	.run .here {
		color: var(--ink);
	}
	.run .here::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 8px;
		border-bottom: 1px dotted var(--amber);
	}
	.back {
		display: inline-flex;
		align-items: center;
		min-height: 40px;
		white-space: nowrap;
		color: var(--ink);
	}

	/* ---- the name across the page ---- */
	.top {
		padding-top: clamp(30px, 6vh, 72px);
		padding-bottom: clamp(28px, 5vh, 60px);
	}
	h1 {
		width: fit-content;
		font-family: var(--display);
		font-size: clamp(64px, min(15.4vw, 24.5vh), 300px);
		line-height: 0.92;
		font-weight: 300;
		letter-spacing: -0.046em;
		white-space: nowrap;
		color: var(--ink);
		/* the screen gives way around the letters, as a printer knocks the dots out under type */
		text-shadow:
			0 0 max(0.04em, 3px) var(--bg),
			0 0 max(0.04em, 4px) var(--bg),
			0 0 max(0.12em, 10px) rgb(6 13 22 / 0.8);
	}

	/* ---- the spread: the person on the left page, the work on the right ---- */
	.spread {
		display: grid;
		grid-template-columns: minmax(0, 5fr) 1px minmax(0, 7fr);
		gap: 0 clamp(28px, 3.6vw, 68px);
		padding-top: clamp(28px, 4vh, 48px);
	}
	.spread.single {
		grid-template-columns: minmax(0, 1fr);
	}
	.fold {
		border-left: 1px dotted var(--rule);
	}
	.left {
		display: grid;
		align-content: start;
		gap: 0;
	}
	@media (min-width: 901px) and (min-height: 720px) {
		.left {
			position: sticky;
			top: calc(var(--head) + 28px);
			align-self: start;
		}
	}
	.role {
		justify-self: start;
		width: fit-content;
		max-width: 100%;
		font-family: var(--display);
		font-size: clamp(26px, 2.5vw, 36px);
		line-height: 1.12;
		font-weight: 330;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.single .role {
		font-size: clamp(30px, 3.4vw, 48px);
	}
	.at {
		margin-top: 12px;
		font-size: 17px;
		line-height: 1.45;
		color: var(--ink-2);
	}
	.unit {
		white-space: nowrap;
	}
	.facts {
		display: grid;
		gap: 22px;
		margin-top: clamp(26px, 4vh, 40px);
	}
	.facts:empty {
		display: none;
	}
	.facts dt {
		font-size: 14px;
		line-height: 1.3;
		font-weight: 520;
		color: var(--ink-3);
	}
	.facts dd {
		margin-top: 7px;
		font-size: 17px;
		line-height: 1.45;
	}
	.areas,
	.with {
		display: grid;
		gap: 2px;
	}
	.areas a {
		display: inline-flex;
		align-items: center;
		gap: 12px;
		min-height: 34px;
		color: var(--ink);
		text-decoration: underline;
		text-decoration-color: var(--rule);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.26em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	.areas a:hover {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	/* an area's sign in that area's colour: the colours of the band behind the name, named */
	.areas :global(.mark) {
		width: 27px;
		height: 18px;
		color: hsl(var(--tone) 66% 64%);
	}
	.with a {
		display: inline-flex;
		align-items: center;
		min-height: 34px;
		font-family: var(--display);
		font-size: 21px;
		font-weight: 380;
		letter-spacing: -0.012em;
		text-decoration: underline;
		text-decoration-color: var(--amber);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.24em;
		transition: color 0.2s;
	}
	.with a:hover {
		color: var(--amber);
	}

	.right {
		display: grid;
		align-content: start;
		gap: clamp(48px, 7vh, 80px);
	}
	.block .h-sec {
		margin-bottom: 18px;
	}
	.edu div {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr);
		gap: 16px;
		padding: 13px 0;
	}
	.edu dt {
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.courses {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 28px clamp(24px, 3vw, 48px);
	}
	.courses h3,
	.kind h3 {
		margin-bottom: 10px;
		font-size: 14px;
		line-height: 1.3;
		font-weight: 520;
		color: var(--ink-3);
	}
	.courses li {
		padding: 11px 0;
	}
	.kind + .kind {
		margin-top: 44px;
	}
	.year-b {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr);
		gap: 0 16px;
	}
	.year-b + .year-b {
		margin-top: 14px;
	}
	.yr {
		padding-top: 22px;
		font-family: var(--display);
		font-size: 19px;
		line-height: 1;
		font-weight: 360;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}

	/* ---- on to the next member ---- */
	.onward {
		margin-top: clamp(64px, 10vh, 120px);
	}
	.onward a {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		grid-template-areas: 'label label' 'name role';
		align-items: baseline;
		gap: 10px clamp(28px, 3.6vw, 68px);
		padding-block: 22px 30px;
		border-top: 1px dotted var(--rule);
	}
	.label {
		grid-area: label;
		font-size: 14px;
		font-weight: 520;
		color: var(--ink-3);
	}
	.nname {
		grid-area: name;
		justify-self: start;
		font-family: var(--display);
		font-size: clamp(40px, 4.6vw, 72px);
		line-height: 1;
		font-weight: 300;
		letter-spacing: -0.035em;
		white-space: nowrap;
		text-shadow:
			0 0 max(0.04em, 3px) var(--bg),
			0 0 max(0.04em, 4px) var(--bg),
			0 0 max(0.12em, 10px) rgb(6 13 22 / 0.8);
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.16em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	.nrole {
		grid-area: role;
		font-size: 17px;
		color: var(--ink-2);
	}
	.onward a:hover .nname {
		text-decoration-color: var(--amber);
	}

	/* ---- a narrow window: one page after the other ---- */
	@media (max-width: 900px) {
		.spread {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
		.fold {
			display: none;
		}
		.right {
			margin-top: 56px;
		}
		.onward a {
			grid-template-columns: 1fr;
			grid-template-areas: 'label' 'name' 'role';
			gap: 8px;
		}
	}
	@media (max-width: 700px) {
		/* the way back on its own line, the four names under it two by two */
		.run {
			display: grid;
			justify-content: stretch;
			gap: 0;
			padding-top: calc(var(--head) + 10px);
		}
		.back {
			justify-self: start;
		}
		.run ul {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, max-content));
			gap: 0 28px;
		}
		.top {
			padding-block: 40px 36px;
		}
		h1 {
			font-size: clamp(40px, 14.2vw, 84px);
		}
		.courses {
			grid-template-columns: 1fr;
		}
		.year-b {
			grid-template-columns: 1fr;
		}
		.yr {
			padding-top: 18px;
		}
	}
</style>
