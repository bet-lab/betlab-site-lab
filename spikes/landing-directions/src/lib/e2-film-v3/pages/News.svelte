<script lang="ts">
	// News and blog in one list, newest first, by year. News is what the lab did (conferences, visits
	// and joint work, awards); a blog post is a piece of writing with a page of its own. One choice
	// narrows the list: All, News, Blog.
	import Held from '../Held.svelte';
	import { thinned } from '../motion.js';
	import { slides } from '../row.js';
	import { kindOf, posts, t } from '#lib/site/copy.js';
	import { day, yearOf } from '#lib/site/dates.js';
	import { news } from '#lib/site/facts.js';
	import { getSite } from '../context.js';

	const site = getSite();
	const lang = $derived(site.lang);

	type Row = { date: string; until?: string; title: string; kind: keyof typeof t.newsKinds; about?: string; slug?: string };
	const all: Row[] = [
		...news.map((n) => ({ ...n, kind: kindOf(n.title) })),
		...posts.map((p) => ({ date: p.date, title: p.title, kind: 'blog' as const, about: p.about, slug: p.slug }))
	].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

	const kinds = ['all', 'news', 'blog'] as const;
	let kind = $state<(typeof kinds)[number]>('all');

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

<div class="page" {@attach thinned}>
	<header class="wrap page-head">
		<h1 class="t-page" lang="en">News &amp; Blog</h1>
		<p class="lead"><Held text={t.newsLead[lang]} loose /></p>
	</header>

	<div class="wrap tools-bar">
		<div class="pick" role="group" aria-label={t.show[lang]} {@attach slides}>
			{#each kinds as k (k)}
				<button type="button" data-word={t.kinds[k][lang]} aria-pressed={kind === k} onclick={() => (kind = k)}>{t.kinds[k][lang]}</button>
			{/each}
		</div>
	</div>

	<div class="wrap">
		{#each years as group (group.year)}
			<section class="by-year">
				<h2>{group.year}</h2>
				<ul class="rows">
					{#each group.items as r (r.date + r.title)}
						<li class:post={!!r.slug}>
							<p class="when">{day(r.date, lang, r.until)}</p>
							<div class="what" lang="en">
								{#if r.slug}
									<a class="title" href={site.to(`news/${r.slug}/`)}>{r.title}</a>
									<p class="about">{r.about}</p>
								{:else}
									<p class="title"><Held text={r.title} /></p>
								{/if}
							</div>
							<p class="kind">{t.newsKinds[r.kind][lang]}</p>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
</div>

<style>
	li {
		display: grid;
		grid-template-columns: 12em minmax(0, 1fr) 7em;
		gap: 6px 32px;
		align-items: baseline;
		padding: 16px 0 17px;
	}
	.when,
	.kind {
		font-size: 14.5px;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}
	.kind {
		text-align: right;
	}
	.title {
		font-size: 17.5px;
		line-height: 1.38;
	}
	.post .title {
		font-weight: 480;
	}
	a.title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		text-decoration-color: color-mix(in oklch, currentColor 26%, transparent);
		transition: text-decoration-color 0.18s var(--ease);
	}
	a.title:hover,
	a.title:focus-visible {
		text-decoration-color: var(--accent);
	}
	.about {
		margin-top: 4px;
		font-size: 15.5px;
		color: var(--ink-2);
		max-width: 36em;
	}
	@media (max-width: 900px) {
		li {
			grid-template-columns: 1fr auto;
			gap: 2px 16px;
		}
		.what {
			grid-column: 1 / -1;
			grid-row: 2;
		}
	}
</style>
