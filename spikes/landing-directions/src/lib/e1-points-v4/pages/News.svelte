<script lang="ts">
	// News and blog in one list, newest first, by year. News is what the lab did (conferences,
	// visits and shared work, awards); a blog post is a piece of writing with a page of its own.
	// One choice tightens the list: All, News, Blog. The page opens with the light of a year over the lab
	// (year/Year.svelte): every entry stands on its own day there, and the rows are divided by the day itself, a
	// line of dots from midnight to midnight, bright from sunrise to sunset. The choice is written into the address
	// (`?kind=blog`), so that a reader who opens a post and comes back finds the list as they left it.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { kindOf, posts, t } from '#lib/site/copy.js';
	import { day, yearOf } from '#lib/site/dates.js';
	import { news } from '#lib/site/facts.js';
	import { getSite, moved as stays } from '../context.js';
	import Choices from '../Choices.svelte';
	import { keepPlace } from '../place.js';
	import Short from '../Short.svelte';
	import { dayOf, daylight } from '../year/sun.js';
	import Year, { moved, type Entry } from '../year/Year.svelte';

	const site = getSite();
	const lang = $derived(site.lang);

	type Row = Entry & { about?: string; slug?: string; rise: string; set: string };
	const all: Row[] = [
		...news.map((n) => ({ ...n, kind: kindOf(n.title) })),
		...posts.map((p) => ({ date: p.date, title: p.title, kind: 'blog' as const, about: p.about, slug: p.slug }))
	]
		.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
		.map((r, i, list) => {
			const [rise, set] = daylight(yearOf(r.date), dayOf(r.date)).map((h) => `${((h / 24) * 100).toFixed(2)}%`);
			const nth = list.slice(0, i).filter((x) => x.date === r.date).length;
			return { ...r, id: `day-${r.date}${nth ? `-${nth + 1}` : ''}`, rise, set };
		});

	const kinds = ['all', 'news', 'blog'] as const;
	type Kind = (typeof kinds)[number];
	let kind = $state<Kind>('all');
	let list = $state<HTMLElement>();

	// The address is read in the browser only: a prerendered page has no query (an effect does not run
	// while the page is written out). A value the page does not know stands for All.
	const kindIn = (q: string | null): Kind => kinds.find((k) => k === q) ?? 'all';
	keepPlace(
		() => list,
		'.year',
		() => kindIn(page.url.searchParams.get('kind')) !== 'all'
	);
	// the list follows the address however it changes, as the publications' does
	$effect(() => {
		kind = kindIn(page.url.searchParams.get('kind'));
	});
	/** The choice goes into the address too, in place of the current history entry; other parts of the query stay. */
	const choose = (next: Kind) => {
		// a link pressed just before, still fetching its page, gives way to this choice
		stays();
		if (next === kind) return;
		kind = next;
		const url = new URL(location.href);
		if (kind === 'all') url.searchParams.delete('kind');
		else url.searchParams.set('kind', kind);
		void goto(url, { replace: true, reset: false });
	};

	/** the entry pointed at, in the list or in the year over it, and the one being read */
	let over = $state<string | null>(null);
	let reading = $state<string | null>(null);

	/** what the picture is, a clause a piece (a line ends only between them) */
	const YEAR = {
		en: ['The light of a year over Gwangju,', 'a column a day, from night to night.', 'At night the moon waxes and wanes;', 'the days with news are in gold.'],
		ko: ['광주의 한 해를 하늘빛으로 그렸습니다.', '세로 한 줄이 하루, 밤에서 다음 밤까지이고,', '밤에는 달이 차고 기울며,', '소식이 있는 날은 금빛입니다.']
	} as const;

	const shown = $derived(all.filter((r) => kind === 'all' || (kind === 'blog') === (r.kind === 'blog')));
	const years = $derived.by(() => {
		const by: { year: number; items: Row[] }[] = [];
		for (const r of shown) {
			const last = by.at(-1);
			if (last && last.year === yearOf(r.date)) last.items.push(r);
			else by.push({ year: yearOf(r.date), items: [r] });
		}
		return by;
	});
</script>

<svelte:head>
	<title>News &amp; Blog · betlab</title>
</svelte:head>

<Year entries={all} {shown} {lang} bind:over bind:reading>
	{#snippet words()}
		<h1 class="h-page" lang="en">News &amp; Blog</h1>
		<p class="lead"><Short text={t.newsLead[lang]} max={46} soft /></p>
	{/snippet}

	<div class="wrap pick">
		<Choices
			plain
			label={t.show[lang]}
			items={kinds.map((id) => ({ id, name: t.kinds[id][lang] }))}
			value={kind}
			{choose}
		/>
		<p class="note">{#each YEAR[lang] as piece, i (i)}{i ? ' ' : ''}<span class:moon={i === 2} class:gold={i === 3}>{piece}</span>{/each}</p>
	</div>

	<div class="wrap list" bind:this={list}>
		{#each years as group (group.year)}
			<section class="year">
				<h2>{group.year}</h2>
				<ul>
					{#each group.items as r (r.id)}
						<li
							id={r.id}
							class:post={r.slug}
							class:lit={(over ?? reading) === r.id}
							style:--rise={r.rise}
							style:--set={r.set}
							onpointermove={(e) => moved(e) && (over = r.id)}
							onpointerleave={() => (over = null)}
						>
							<p class="when">{day(r.date, lang, r.until)}</p>
							<div class="what" lang="en">
								{#if r.slug}
									<h3><a class="title" href={site.to(`news/${r.slug}/`)}><Short text={r.title} min={16} /></a></h3>
									<p class="about"><Short text={r.about ?? ''} min={20} max={32} /></p>
								{:else}
									<h3 class="title"><Short text={r.title} min={16} /></h3>
								{/if}
							</div>
							<p class="kind"><i class={r.kind}></i>{t.newsKinds[r.kind][lang]}</p>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
</Year>

<style>
	/* (over the shared type, whichever sheet comes last) */
	p.lead.lead {
		margin-top: 14px;
		max-width: 52ch;
		color: var(--ink);
	}
	.pick {
		display: grid;
		grid-template-columns: max-content minmax(0, 1fr);
		gap: 12px 48px;
		padding-block: 22px 22px;
	}
	.note {
		justify-self: end;
		max-width: 500px;
		padding-top: 11px;
		font-size: 14px;
		line-height: 1.5;
		color: var(--ink-3);
	}
	.note:lang(ko) {
		max-width: 560px;
	}
	.note span {
		display: inline-block;
	}
	/* (the year as a drawing of lines has no moons: nothing is said of them there) */
	:global(.almanac.bare) .moon,
	:global(html:not([data-e1v4-theme])) .moon {
		display: none;
	}
	:global(.almanac.bare) .gold::first-letter,
	:global(html:not([data-e1v4-theme])) .gold::first-letter {
		text-transform: uppercase;
	}
	/* clear of the head line and of the sky that stays under it */
	.list .year {
		scroll-margin-top: calc(var(--head) + var(--line) + 12px);
	}
	.list .year > h2 {
		top: calc(var(--head) + var(--line) + 14px);
	}
	li {
		position: relative;
		display: grid;
		grid-template-columns: 168px minmax(0, 1fr) 124px;
		gap: 6px 28px;
		align-items: baseline;
		padding: 21px 0 20px;
		scroll-margin-top: calc(var(--head) + var(--line) + 12px);
	}
	/* the day of an entry, from midnight to midnight: bright while the sun is up */
	li::before {
		content: '';
		position: absolute;
		inset: -1px 0 auto;
		height: 2px;
		background: linear-gradient(
			90deg,
			var(--rule) calc(var(--rise) - 3%),
			var(--amber) calc(var(--rise) - 0.4%) calc(var(--rise) + 0.4%),
			var(--day, var(--ink-2)) calc(var(--rise) + 3%) calc(var(--set) - 3%),
			var(--amber) calc(var(--set) - 0.4%) calc(var(--set) + 0.4%),
			var(--rule) calc(var(--set) + 3%)
		);
		-webkit-mask: radial-gradient(circle at 1px 1px, #000 0.8px, transparent 1.1px) 0 0 / 4px 2px repeat-x;
		mask: radial-gradient(circle at 1px 1px, #000 0.8px, transparent 1.1px) 0 0 / 4px 2px repeat-x;
	}
	.when {
		font-size: 14.5px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
		transition: color 0.25s;
	}
	.lit {
		--day: var(--ink);
	}
	.lit .when {
		color: var(--ink);
	}
	.title {
		display: block;
		max-width: 72ch;
		font-size: 18px;
		font-weight: 400;
		line-height: 1.38;
		text-wrap: pretty;
	}
	.post {
		padding-block: 34px 34px;
	}
	.post:last-child {
		padding-bottom: 22px;
	}
	.post h3 {
		font-family: var(--display);
		font-size: clamp(24px, 2.3vw, 33px);
		line-height: 1.2;
		font-weight: 360;
		letter-spacing: -0.015em;
	}
	a.title {
		font: inherit;
		max-width: 26ch;
		text-decoration: underline;
		text-decoration-color: var(--ink-3);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	a.title:active {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	@media (hover: hover) {
		a.title:hover {
			color: var(--amber);
			text-decoration-color: var(--amber);
		}
	}
	.about {
		margin-top: 12px;
		max-width: 60ch;
		font-size: 16.5px;
		color: var(--ink-2);
	}
	.kind {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		font-size: 14px;
		color: var(--ink-2);
	}
	/* the kind of an entry, as a dot: an award in the lamp colour, a post as a ring */
	.kind i {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--ink-3);
	}
	.kind i.award {
		background: var(--amber);
	}
	.kind i.conference {
		background: var(--cool);
	}
	.kind i.blog {
		background: none;
		box-shadow: 0 0 0 1.3px var(--ink);
	}
	@media (max-width: 760px) {
		.pick {
			grid-template-columns: minmax(0, 1fr);
			gap: 4px;
			padding-block: 14px 20px;
		}
		.note {
			grid-row: 1;
			justify-self: start;
			padding-top: 0;
			font-size: 13.5px;
		}
		p.lead.lead {
			margin-top: 8px;
			font-size: 17px;
		}
	}
	@media (max-width: 900px) {
		.list .year > h2 {
			position: static;
		}
		li {
			grid-template-columns: 148px minmax(0, 1fr) 108px;
		}
	}
	@media (max-width: 680px) {
		li {
			grid-template-columns: 1fr;
			gap: 4px;
		}
		.kind {
			margin-top: 4px;
		}
	}
</style>
