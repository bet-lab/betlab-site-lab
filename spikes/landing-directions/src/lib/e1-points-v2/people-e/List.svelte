<script lang="ts">
	// E, the roster: everyone on one line each — a small square picture, the name, the position, the
	// research interest, the signs of the research areas of their publications — under one head that
	// names the columns, in groups whose name stays at the left while the group passes. Forty lines read
	// as easily as four; a group appears or goes with its members. The whole line is the way to the
	// member's profile; its picture grows into the head of that page.
	import { lab } from '#lib/site/facts.js';
	import { areasOf, people } from '#lib/site/people.js';
	import { t } from '#lib/site/copy.js';
	import { topics } from '#lib/site/topics.js';
	import AreaMark from '../AreaMark.svelte';
	import { getSite } from '../context.js';
	import { comeBack, leave } from '../people-kit/back.js';
	import { groupName, groupsOf, photoOf, statementParts } from '../people-kit/roster.js';
	import { HERE, PREFIX } from './here.js';
	import { say } from './copy.js';
	import { tintOf } from './tint.js';

	const site = getSite();
	const lang = $derived(site.lang);
	const groups = groupsOf(people).map((g) => ({
		...g,
		rows: g.people.map((p) => ({ p, areas: areasOf(p).map((id) => topics.find((x) => x.id === id)!), tint: tintOf(p) }))
	}));

	let list: HTMLElement | undefined = $state();
	comeBack(HERE, PREFIX, () => list);
</script>

<svelte:head>
	<title>People · betlab</title>
</svelte:head>

<section class="wrap opening head">
	<h1 class="h-page" lang="en">People</h1>
	<div class="statement" lang="en">
		{#each lab.statement as p (p)}
			<p>{#each statementParts(p) as part, i (i)}{#if part.keep}<span class="nw">{part.text}</span>{:else}{part.text}{/if}{/each}</p>
		{/each}
	</div>
</section>

<div class="wrap book" bind:this={list}>
	<div class="columns" aria-hidden="true">
		<span class="c-name">{say.name[lang]}</span>
		<span class="c-role">{say.position[lang]}</span>
		<span class="c-interest">{t.interest[lang]}</span>
		<span class="c-areas">{t.areas[lang]}</span>
	</div>
	{#each groups as g (g.group)}
		<section class="group" data-group={g.group} aria-labelledby="pe-g-{g.group}">
			<h2 class="gname" id="pe-g-{g.group}" data-group-name>{groupName(g.group, lang)}</h2>
			<ul class="rows lines">
				{#each g.rows as { p, areas, tint } (p.slug)}
					{@const src = photoOf(p)}
					<li class="line" data-member={p.slug}>
						<div class="pic" data-pic style:background-color={tint}>
							{#if src}<img {src} alt="" loading="lazy" decoding="async" />{/if}
						</div>
						<h3 class="name" lang="en" data-name>
							<a href={site.to(`${HERE}${p.slug}/`)} onclick={() => leave(HERE, PREFIX, p.slug, list)}>{p.name}</a>
						</h3>
						<p class="role" lang="en" data-role>{p.role}</p>
						{#if p.interest}
							<p class="interest" lang="en" data-interest>{p.interest}</p>
						{/if}
						{#if areas.length}
							<span class="areas" role="img" aria-label={areas.map((a) => a.name).join(', ')}>
								{#each areas as a (a.id)}
									<AreaMark area={a.id} />
								{/each}
							</span>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<style>
	/* the title on the left, the lab's own statement beside it */
	.head {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		align-items: start;
		gap: 24px clamp(32px, 5vw, 96px);
	}
	.statement {
		display: grid;
		gap: 14px;
		max-width: 60ch;
		padding-top: clamp(8px, 1.2vw, 20px);
		font-size: clamp(17px, 1.3vw, 19px);
		line-height: 1.55;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.statement p:first-child {
		color: var(--ink);
	}

	/* One set of columns for every line: the group's name, then the picture, name, position, interest
	   and areas. The head names them once. */
	.book {
		--label: 200px;
		--cols: 56px minmax(0, 1fr) minmax(0, 0.9fr) minmax(0, 1.25fr) 148px;
		--gap: clamp(16px, 1.7vw, 28px);
		padding-bottom: clamp(56px, 7vw, 112px);
	}
	.columns,
	.line {
		display: grid;
		grid-template-columns: var(--cols);
		column-gap: var(--gap);
	}
	.columns {
		margin-left: calc(var(--label) + var(--gap));
		padding-bottom: 12px;
		font-size: 13.5px;
		font-weight: 520;
		letter-spacing: 0.01em;
		color: var(--ink-3);
	}
	.c-name {
		grid-column: 2;
	}
	.c-role {
		grid-column: 3;
	}
	.c-interest {
		grid-column: 4;
	}
	.c-areas {
		grid-column: 5;
	}
	.group {
		display: grid;
		grid-template-columns: var(--label) minmax(0, 1fr);
		column-gap: var(--gap);
		border-top: 1px solid var(--rule);
	}
	.group + .group {
		margin-top: clamp(32px, 3.4vw, 52px);
	}
	/* the name of the group stays at the left while its lines pass */
	.gname {
		position: sticky;
		top: calc(var(--head) + 16px);
		align-self: start;
		padding-top: 22px;
		font-family: var(--display);
		font-size: 17px;
		line-height: 1.3;
		font-weight: 420;
		letter-spacing: -0.005em;
		color: var(--ink-2);
	}
	/* the group's first line has the group's rule above it, not a dotted one too */
	.lines > :first-child {
		border-top: 0;
	}
	.lines > :last-child {
		border-bottom: 0;
	}
	.line {
		position: relative;
		align-items: center;
		padding: 14px 0;
		transition: background-color 0.2s;
	}
	/* the picture's frame: square, tinged with the member's areas until a picture covers it */
	.pic {
		grid-column: 1;
		grid-row: 1;
		width: 56px;
		aspect-ratio: 1;
		overflow: hidden;
		box-shadow: inset 0 0 0 1px rgb(235 230 220 / 0.07);
	}
	.pic img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 30%;
	}
	.name {
		grid-column: 2;
		grid-row: 1;
		font-family: var(--display);
		font-size: clamp(19px, 1.5vw, 22px);
		line-height: 1.2;
		font-weight: 400;
		letter-spacing: -0.012em;
		text-wrap: balance;
	}
	.name a {
		transition: color 0.2s;
	}
	/* the whole line answers to the name's link */
	.name a::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.name a:focus-visible {
		outline: none;
	}
	.line:has(a:focus-visible) {
		outline: 2px solid var(--amber);
		outline-offset: 2px;
	}
	.role {
		grid-column: 3;
		grid-row: 1;
		font-size: 15.5px;
		line-height: 1.42;
		color: var(--ink-2);
		text-wrap: balance;
	}
	.interest {
		grid-column: 4;
		grid-row: 1;
		font-size: 15.5px;
		line-height: 1.42;
		color: var(--ink-3);
		text-wrap: balance;
	}
	.areas {
		grid-column: 5;
		grid-row: 1;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	@media (hover: hover) {
		.line:hover {
			background-color: rgb(235 230 220 / 0.035);
		}
		.line:hover .name a {
			color: var(--amber);
		}
	}

	@media (max-width: 1180px) {
		.book {
			--label: 132px;
			--cols: 52px minmax(0, 1fr) minmax(0, 1fr) 132px;
		}
		/* the interest goes under the position */
		.c-interest {
			display: none;
		}
		.c-areas {
			grid-column: 4;
		}
		.interest {
			grid-column: 3;
			grid-row: 2;
			margin-top: 2px;
		}
		.role {
			align-self: end;
		}
		.pic,
		.name {
			grid-row: 1 / span 2;
		}
		.areas {
			grid-column: 4;
			grid-row: 1 / span 2;
		}
		.line:not(:has(.interest)) .role {
			grid-row: 1 / span 2;
			align-self: center;
		}
	}
	@media (max-width: 900px) {
		.head {
			grid-template-columns: 1fr;
		}
		.statement {
			padding-top: 0;
		}
		.columns {
			display: none;
		}
		.group {
			grid-template-columns: 1fr;
		}
		.gname {
			position: static;
			padding: 18px 0 4px;
		}
		/* the picture, then the name, position and interest under each other, the areas beside the name */
		.book {
			--cols: 52px minmax(0, 1fr) auto;
			--gap: 16px;
		}
		.line {
			align-items: start;
			row-gap: 2px;
		}
		.pic {
			grid-row: 1 / span 3;
		}
		.name {
			grid-column: 2;
			grid-row: 1;
		}
		.role,
		.line:not(:has(.interest)) .role {
			grid-column: 2 / span 2;
			grid-row: 2;
			align-self: start;
			font-size: 14.5px;
		}
		.interest {
			grid-column: 2 / span 2;
			grid-row: 3;
			margin-top: 0;
			font-size: 14.5px;
		}
		.areas {
			grid-column: 3;
			grid-row: 1;
			padding-top: 4px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.line,
		.name a {
			transition: none;
		}
	}
	.nw {
		white-space: nowrap;
	}
</style>
