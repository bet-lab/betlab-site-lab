<script lang="ts">
	// 비교과 프로그램 over one term: the term laid out from its start to its end and on into the break,
	// a lane for each of the three kinds, and the term's pictures and notices set down in their lane on
	// the week they fell. The talks and workshops run through the middle, the field work all the way, and
	// what is put out to be judged gathers at the end; the internship is in the break. On a narrow screen
	// the same term runs down the page, the three kinds as three rails. Then where the work a student
	// takes part in is kept.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { NOTICES, POSTS, type Notice, type Post } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { PARTNERS, PROGRAMS } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { noticePath } from '#lib/gr-cnu/e1-drawn-v2/press/notices.js';
	import { SITE, iso, own, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	type Item = {
		key: string;
		kind: number;
		/** the week of the term it fell in, from 1; the break's weeks follow the term's */
		week: number;
		date?: string;
		title: string;
		line?: string;
		tag?: string;
		src?: string;
		alt?: string;
		href?: string;
	};

	const START = Date.UTC(2026, 8, 1);
	const weekOf = (date: string) => {
		const [y, m, d] = date.split('.').map(Number);
		return 1 + Math.floor((Date.UTC(y, m - 1, d) - START) / 86400000 / 7);
	};
	const post = (id: string, kind: number): Item => {
		const p = POSTS.find((x) => x.id === id) as Post;
		return { key: id, kind, week: weekOf(p.date), date: p.date, title: p.title, src: own(p.photo), alt: p.alt };
	};
	const notice = (id: string, kind: number): Item => {
		const n = NOTICES.find((x) => x.id === id) as Notice;
		return { key: id, kind, week: weekOf(n.date), date: n.date, title: n.title, tag: n.kind, href: to(noticePath(null, n)) };
	};
	const intern = PARTNERS.ways.find((w) => w.name === '인턴십')!;

	/** the term: four stretches of its eighteen weeks, the last of them the break */
	const ZONES = [
		{ name: '학기 초', from: 1, to: 5 },
		{ name: '학기 중', from: 6, to: 11 },
		{ name: '학기 말', from: 12, to: 16 },
		{ name: '방학', from: 17, to: 18 }
	];

	const ITEMS: Item[] = [
		post('a11', 0),
		post('a08', 0),
		notice('2026-10-20-workshop', 0),
		post('a05', 0),
		notice('2026-11-10-lecture', 0),
		post('a04', 0),
		post('a12', 1),
		post('a10', 1),
		post('a09', 1),
		post('a07', 1),
		post('a06', 1),
		post('a03', 1),
		notice('2026-11-25-field', 1),
		post('a02', 1),
		{ key: 'intern', kind: 1, week: 17, title: intern.name, line: intern.line.replace(/ (\S+)$/, "\u00a0$1") },
		post('a01', 2)
	];
	const lane = (k: number) => ITEMS.filter((it) => it.kind === k);
	/** all of them in the order they fell, for the term told down the page */
	const zoneOf = (week: number) => ZONES.findIndex((z) => week >= z.from && week <= z.to);
	const byZone = ZONES.map((_, z) =>
		ITEMS.filter((it) => zoneOf(it.week) === z).sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9'))
	);

	let lost = $state<Record<string, boolean>>({});
</script>

{#snippet card(it: Item, long: boolean)}
	{#if it.src}
		<span class="pic" class:lost={lost[it.key]}>
			{#if !lost[it.key]}<img src={it.src} alt={it.alt} loading="lazy" decoding="async" onerror={() => (lost[it.key] = true)} />{/if}
		</span>
	{/if}
	<span class="words">
		{#if it.date}
			<span class="meta">
				{#if it.tag}<span class="tag">{it.tag}</span>{/if}
				<time class="num" datetime={iso(it.date)}>{long ? it.date : it.date.slice(5)}</time>
			</span>
		{/if}
		<span class="title">{#each it.title.split(/(?<= —) /) as l, li (li)}<span class="ln">{l}</span>{/each}</span>
		{#if it.line}<span class="said">{it.line}</span>{/if}
		{#if long}<span class="of">{PROGRAMS.kinds[it.kind].name}</span>{/if}
	</span>
{/snippet}

{#snippet item(it: Item, long: boolean)}
	{#if it.href}
		<a class="item" class:note={!it.src} class:open={!it.date} href={it.href}>{@render card(it, long)}</a>
	{:else}
		<div class="item" class:note={!it.src} class:open={!it.date}>{@render card(it, long)}</div>
	{/if}
{/snippet}

<svelte:head>
	<title>비교과 프로그램 — {SITE.name}</title>
	<meta name="description" content={PROGRAMS.lead} />
</svelte:head>

<PageHead title={PROGRAMS.title} lead={PROGRAMS.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-label="한 학기의 세 갈래">
	<!-- on a wide screen: the term across, a lane for each kind -->
	<div class="across">
		<div class="axis" aria-hidden="true">
			{#each ZONES as z (z.name)}
				<span class="stretch" class:break={z.name === '방학'} style="--from: {z.from}; --to: {z.to + 1}">{z.name}</span>
			{/each}
		</div>
		{#each PROGRAMS.kinds as k, i (k.name)}
			<section class="lane" aria-labelledby="lane-{i}">
				<div class="lane-head">
					<h2 id="lane-{i}"><span class="n num">{i + 1}</span>{k.name}</h2>
					<p>{k.line}</p>
					<ul>
						{#each k.items as it (it)}<li>{it}</li>{/each}
					</ul>
				</div>
				<ol class="weeks">
					{#each lane(i) as it (it.key)}
						<li style="--w: {it.week}" class:wide={!!it.tag}>{@render item(it, false)}</li>
					{/each}
				</ol>
			</section>
		{/each}
	</div>

	<!-- on a narrow screen: the same term down the page, the three kinds as three rails -->
	<div class="down">
		<ol class="kinds">
			{#each PROGRAMS.kinds as k, i (k.name)}
				<li class="k{i}">
					<h2><span class="n num">{i + 1}</span>{k.name}</h2>
					<p>{k.line}</p>
					<ul>
						{#each k.items as it (it)}<li>{it}</li>{/each}
					</ul>
				</li>
			{/each}
		</ol>
		{#each ZONES as z, zi (z.name)}
			<section class="stretch-down" aria-labelledby="zone-{zi}">
				<h3 id="zone-{zi}">{z.name}</h3>
				<ol>
					{#each byZone[zi] as it (it.key)}
						<li class="k{it.kind}">{@render item(it, true)}</li>
					{/each}
				</ol>
			</section>
		{/each}
	</div>
</section>

<section class="body" aria-labelledby="log-head">
	<h2 class="rule-head" id="log-head">{PROGRAMS.logHead}</h2>
	<div class="log-row">
		<p>{PROGRAMS.logLine}</p>
		<div class="links">
			<a class="more under" href={to(PROGRAMS.feedLink.path)}>{PROGRAMS.feedLink.label}</a>
			<a class="more under" href={to(PROGRAMS.noticeLink.path)}>{PROGRAMS.noticeLink.label}</a>
		</div>
	</div>
</section>

<style>
	.across {
		--weeks: 18;
	}
	.down {
		display: none;
	}
	.n {
		margin-right: 10px;
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		vertical-align: 0.15em;
	}

	/* the term's stretches across the top, over a pencil rule ticked at every week */
	.axis {
		display: grid;
		grid-template-columns: repeat(var(--weeks), minmax(0, 1fr));
		border-bottom: 1.5px solid var(--pencil);
		background-image: linear-gradient(to right, var(--pencil) 1px, transparent 1px);
		background-size: calc(100% / var(--weeks)) 7px;
		background-position: 0 100%;
		background-repeat: repeat-x;
	}
	.stretch {
		grid-column: var(--from) / var(--to);
		padding: 0 0 16px 10px;
		border-left: 1.5px solid var(--pencil);
		font-size: 17px;
		font-weight: var(--fw-item);
	}
	.stretch.break {
		color: var(--lamp-deep);
		border-left-style: dashed;
	}

	/* a lane: the kind's name and what it holds in a line over it, then its weeks */
	.lane {
		padding-top: 26px;
	}
	.lane + .lane {
		margin-top: 18px;
		border-top: 1px solid var(--paper-rule);
	}
	.lane-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: 20px;
		row-gap: 4px;
		margin-bottom: 18px;
	}
	.lane-head h2 {
		font-size: 20px;
		font-weight: var(--fw-item);
		letter-spacing: var(--ls-head);
	}
	.lane-head p {
		color: var(--paper-ink-2);
		font-size: var(--fs-small);
		text-wrap: pretty;
	}
	.lane-head ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		column-gap: 8px;
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	/* the items part by space alone: one of them has a middle dot in its own name */
	.lane-head ul,
	.kinds li ul {
		column-gap: 18px;
	}
	.weeks {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(var(--weeks), minmax(0, 1fr));
		grid-auto-flow: row dense;
		row-gap: 16px;
		/* the weeks, faintly, and the start of each stretch a little firmer */
		background-image:
			linear-gradient(to right, rgb(43 48 55 / 0.09) 1px, transparent 1px);
		background-size: calc(100% / var(--weeks)) 100%;
	}
	.weeks > li {
		grid-column: var(--w) / span var(--span, 2);
		padding-right: 8px;
		min-width: 0;
	}
	/* a notice has its words and no picture: it takes a week more, so its title is not squeezed */
	.weeks > li.wide {
		--span: 3;
	}

	.item {
		display: flex;
		flex-direction: column;
		gap: 8px;
		color: var(--paper-ink);
		text-decoration: none;
	}
	.pic {
		display: block;
		aspect-ratio: 3 / 2;
		overflow: hidden;
		background: var(--paper-rule);
	}
	.pic img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.words {
		display: flex;
		flex-direction: column;
		gap: 3px;
	}
	.meta {
		display: flex;
		gap: 8px;
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
	}
	.tag {
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.title {
		font-size: 14px;
		font-weight: var(--fw-ui);
		line-height: 1.45;
		word-break: keep-all;
		text-wrap: balance;
	}
	.title .ln {
		display: block;
	}
	.said {
		font-size: 13px;
		color: var(--paper-ink-2);
		line-height: 1.5;
		word-break: keep-all;
		text-wrap: pretty;
	}
	.of {
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
	}
	/* a notice: no picture, a sheet with its words */
	.item.note {
		padding: 12px 12px 14px;
		background: rgb(255 255 255 / 0.5);
		border: 1px solid var(--paper-rule);
	}
	a.item .title {
		text-decoration: underline;
		text-decoration-color: var(--paper-rule);
		text-underline-offset: 4px;
	}
	a.item:hover .title {
		text-decoration-color: var(--lamp-deep);
	}
	/* the break's internship: no one day, so its sheet is drawn open */
	.item.open {
		border: 1px dashed var(--lamp-deep);
		background: none;
	}
	.item.open .title {
		font-size: 16px;
		color: var(--lamp-deep);
	}

	.log-row {
		margin-top: 20px;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: end;
		gap: 16px clamp(24px, 4vw, 64px);
	}
	.log-row p {
		color: var(--paper-ink-2);
		max-width: 34em;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		column-gap: 28px;
	}

	/* down the page: the kinds first, each with its rail, then the term's stretches */
	@media (max-width: 1199px) {
		.across {
			display: none;
		}
		.down {
			display: block;
			--rail: 14px;
		}
		.kinds {
			list-style: none;
			margin: 0 0 8px;
			padding: 0;
		}
		.kinds > li,
		.stretch-down li {
			position: relative;
			padding-left: calc(var(--rail) * 3 + 16px);
		}
		.kinds > li {
			padding-bottom: 22px;
		}
		.kinds h2 {
			font-size: 20px;
			font-weight: var(--fw-item);
			letter-spacing: var(--ls-head);
		}
		.kinds p {
			margin-top: 6px;
			color: var(--paper-ink-2);
			font-size: 15px;
		}
		.kinds ul {
			list-style: none;
			margin: 6px 0 0;
			padding: 0;
			display: flex;
			flex-wrap: wrap;
			column-gap: 8px;
			font-size: var(--fs-small);
			color: var(--paper-ink-3);
		}
		/* the three rails, down the whole of it; each kind's own rail starts at its name */
		.down {
			position: relative;
			overflow: hidden;
			padding-bottom: 4px;
		}
		.kinds > li::after {
			content: '';
			position: absolute;
			top: 12px;
			left: calc(var(--x) - 0.75px);
			width: 1.5px;
			height: 100000px;
			background: var(--pencil);
		}
		.kinds > li::before,
		.stretch-down li::before {
			content: '';
			position: absolute;
			z-index: 1;
			top: 7px;
			left: calc(var(--x) - 4.5px);
			width: 9px;
			height: 9px;
			border-radius: 50%;
			background: var(--paper);
			border: 1.5px solid var(--pencil);
			box-sizing: border-box;
		}
		.k0 {
			--x: calc(var(--rail) * 0.5);
		}
		.k1 {
			--x: calc(var(--rail) * 1.5);
		}
		.k2 {
			--x: calc(var(--rail) * 2.5);
		}
		.kinds > li::before {
			background: var(--lamp-deep);
			border-color: var(--lamp-deep);
		}
		.stretch-down {
			padding-top: 18px;
		}
		.stretch-down h3 {
			margin-left: calc(var(--rail) * 3 + 16px);
			padding: 10px 0 12px;
			border-top: 1.5px solid var(--pencil);
			font-size: 17px;
			font-weight: var(--fw-item);
		}
		.stretch-down:last-child h3 {
			color: var(--lamp-deep);
			border-top-style: dashed;
		}
		.stretch-down ol {
			list-style: none;
			margin: 0;
			padding: 0;
			display: flex;
			flex-direction: column;
			gap: 18px;
		}
		.stretch-down .item:not(.note):not(.open) {
			display: grid;
			grid-template-columns: minmax(96px, 34%) minmax(0, 1fr);
			column-gap: 14px;
			align-items: start;
		}
		.title {
			font-size: 15px;
		}
	}
	@media (max-width: 1199px) and (min-width: 641px) {
		.stretch-down .item:not(.note):not(.open) {
			grid-template-columns: 200px minmax(0, 1fr);
		}
	}
	@media (max-width: 640px) {
		.log-row {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
