<script lang="ts">
	// News and blog in one list, newest first, by year. News is what the lab did (conferences,
	// visits and shared work, awards); a blog post is a piece of writing with a page of its own.
	// One choice tightens the list: All, News, Blog. It is written into the address (`?kind=blog`), so
	// that a reader who opens a post and comes back finds the list as they left it.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { kindOf, posts, t } from '#lib/site/copy.js';
	import { day, yearOf } from '#lib/site/dates.js';
	import { news } from '#lib/site/facts.js';
	import { getSite, moved } from '../context.js';
	import Choices from '../Choices.svelte';
	import { keepPlace } from '../place.js';
	import Short from '../Short.svelte';

	const site = getSite();
	const lang = $derived(site.lang);

	type Row = { date: string; until?: string; title: string; kind: keyof typeof t.newsKinds; about?: string; slug?: string };
	const all: Row[] = [
		...news.map((n) => ({ ...n, kind: kindOf(n.title) })),
		...posts.map((p) => ({ date: p.date, title: p.title, kind: 'blog' as const, about: p.about, slug: p.slug }))
	].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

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
		moved();
		if (next === kind) return;
		kind = next;
		const url = new URL(location.href);
		if (kind === 'all') url.searchParams.delete('kind');
		else url.searchParams.set('kind', kind);
		void goto(url, { replace: true, reset: false });
	};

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

<section class="wrap opening">
	<h1 class="h-page" lang="en">News &amp; Blog</h1>
	<p class="lead"><Short text={t.newsLead[lang]} /></p>
</section>

<div class="wrap pick">
	<Choices
		plain
		label={t.show[lang]}
		items={kinds.map((id) => ({ id, name: t.kinds[id][lang] }))}
		value={kind}
		{choose}
	/>
</div>

<div class="wrap list" bind:this={list}>
	{#each years as group (group.year)}
		<section class="year">
			<h2>{group.year}</h2>
			<ul class="rows">
				{#each group.items as r (r.date + r.title)}
					<li>
						<p class="when">{day(r.date, lang, r.until)}</p>
						<div class="what" lang="en">
							{#if r.slug}
								<a class="title" href={site.to(`news/${r.slug}/`)}><Short text={r.title} min={16} /></a>
								<p class="about"><Short text={r.about ?? ''} /></p>
							{:else}
								<p class="title"><Short text={r.title} min={16} /></p>
							{/if}
						</div>
						<p class="kind"><i class={r.kind}></i>{t.newsKinds[r.kind][lang]}</p>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<style>
	.opening {
		padding-bottom: clamp(24px, 3vw, 40px);
	}
	.pick {
		display: flow-root;
		margin-top: -8px;
		padding-bottom: 14px;
	}
	.list {
		padding-top: 8px;
	}
	/* clear of the head line, where the year stays */
	.list .year {
		scroll-margin-top: calc(var(--head) + 16px);
	}
	li {
		display: grid;
		grid-template-columns: 168px minmax(0, 1fr) 124px;
		gap: 6px 28px;
		align-items: baseline;
		padding: 18px 0;
	}
	.when {
		font-size: 14.5px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.title {
		display: block;
		max-width: 60ch;
		font-size: 18px;
		line-height: 1.38;
		text-wrap: pretty;
	}
	a.title {
		font-weight: 520;
		text-decoration: underline;
		text-decoration-color: var(--ink-3);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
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
		margin-top: 6px;
		max-width: 60ch;
		font-size: 15.5px;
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
	@media (max-width: 900px) {
		li {
			grid-template-columns: 1fr;
			gap: 4px;
		}
		.kind {
			margin-top: 4px;
		}
	}
</style>
