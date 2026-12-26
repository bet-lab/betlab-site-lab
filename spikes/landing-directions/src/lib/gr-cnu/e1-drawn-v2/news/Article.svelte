<script lang="ts">
	// One post of the blog, to be read: its title on the dusk ground, then on the paper the picture and
	// what it shows, the words in one reading column, and the posts before and after it in its branch. A post may
	// have more: the other pictures of it, what one looks for in it, in rows (when, where, who by name), and the
	// sheet that was put up for it.
	// The side column stays, with the months of the post's branch; its lists are in the layout the reader
	// last chose. A notice read among the notices of one kind (?kind=…) keeps to that kind.
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { NOTICES, type Kind } from '../content.js';
	import { noticeKind } from '../press/notices.js';
	import PageHead from '../PageHead.svelte';
	import { SITE, iso, to } from '../site.js';
	import Pic from './Pic.svelte';
	import { LABEL, itemsOf, keptView, months, near, partsOf, routes, type Item, type View } from './feed.js';
	import { srcOf } from './pictures.js';
	import Shots from './Shots.svelte';
	import Side from './Side.svelte';

	let { item }: { item: Item } = $props();

	let view = $state<View>('list');
	onMount(() => {
		view = keptView();
	});
	let kind = $state<Kind | null>(null);
	$effect(() => {
		kind = item.branch === 'notices' ? noticeKind(page.url.search, NOTICES.find((n) => n.id === item.id)) : null;
	});
	const at = $derived(routes(view));
	/** the list this post goes back to: its branch, or the notices of its kind */
	const back = $derived(item.branch === 'notices' ? at.kind(kind) : at[item.branch]);
	const side = $derived(near(item, kind));
	const label = $derived(LABEL[item.branch]);
	/** the title in its own lines: by hand where given, else after its comma or its dash */
	const lines = $derived(item.lines ?? partsOf(item.title));
	/** its rows hold names, or works and those who made them: these want more room than a day and a place */
	const roomy = $derived(!!item.people?.length || !!item.facts?.some(([, said]) => [said].flat().some((one) => one.includes('\n'))));
	const rows = $derived(!!item.facts?.length || !!item.people?.length);
	/** the year one came in stands last, two figures and its word; whatever else there is belongs to the name */
	const person = (one: string) => {
		const [, name, year] = /^(.*?)(?:\s+(\d{2}\S*))?$/s.exec(one)!;
		return { name, year };
	};
</script>

<svelte:head>
	<title>{item.title} — {SITE.name}</title>
	<meta name="description" content={item.lead} />
</svelte:head>

<PageHead
	title={{ d: lines, p: item.phrases }}
	lead={item.branch === 'stories' ? item.lead : undefined}
	crumb={{ label, path: back }}
>
	<p class="meta">
		{#if item.kind}<span class="kind">{item.kind}</span>{/if}
		<time class="num" datetime={iso(item.date)}>{item.date}</time>
	</p>
</PageHead>

<div class="body blog">
	<Side
		on={item.branch}
		months={view === 'album' ? [] : months(itemsOf(item.branch))}
		page={at[item.branch]}
		listing={false}
		{view}
	/>

	<div class="main">
		<article>
			{#if item.photo}
				<figure style:--r={item.photo.ratio}>
					<Pic photo={item.photo} natural eager sizes="(max-width: 800px) 100vw, 736px" />
					{#if item.photo.caption}<figcaption>{item.photo.caption}</figcaption>{/if}
				</figure>
			{/if}
			<div class="text">
				{#each item.body as p, i (i)}<p>{p}</p>{/each}
			</div>
			{#if item.more?.length}<Shots photos={item.more} />{/if}
			{#if rows || item.poster || item.call || item.kind === '학사'}
				<div class="text rest">
					{#if rows}
						<dl class:roomy>
							{#each item.facts ?? [] as [name, said], i (i)}
								<div>
									<dt>{name}</dt>
									{#each [said].flat() as one, j (j)}<dd class:by={one.includes('\n')}>{one}</dd>{/each}
								</div>
							{/each}
							{#each item.people ?? [] as [head, names], i (i)}
								{@const years = names.some((n) => person(n).year)}
								<div>
									<dt>{head}</dt>
									<dd>
										<ul class="names" class:years>
											{#each names as one, j (j)}
												{@const { name, year } = person(one)}
												<li>{name}{#if year}{' '}<span class="num">{year}</span>{/if}</li>
											{/each}
										</ul>
									</dd>
								</div>
							{/each}
						</dl>
					{/if}
					{#if item.poster}
						<a class="poster" href={srcOf(item.poster)}>
							<Pic photo={item.poster} natural sizes="(max-width: 560px) 92vw, 500px" />
							<span class="under">포스터 크게 보기</span>
						</a>
					{/if}
					{#if item.call}
						<div class="links">
							<a class="under" href={to('apply/')}>모집 안내</a>
							<a class="under" href={to('apply/scholarship/')}>장학 제도</a>
							<a class="under" href={to('curriculum/')}>이수 체계</a>
						</div>
					{:else if item.kind === '학사'}
						<a class="under" href={to('curriculum/courses/')}>교과목 보기</a>
					{/if}
				</div>
			{/if}
		</article>

		{#if side.older || side.newer}
			<nav class="near" aria-label="앞뒤 {label}">
				{#if side.older}
					<a class="older" href={to(at.item(side.older, kind))}>
						<span class="dir">이전 글</span><span class="t">{side.older.title}</span>
					</a>
				{/if}
				{#if side.newer}
					<a class="newer" href={to(at.item(side.newer, kind))}>
						<span class="dir">다음 글</span><span class="t">{side.newer.title}</span>
					</a>
				{/if}
			</nav>
		{/if}
		<a class="more under" href={to(back)}>{kind ?? label} 목록</a>
	</div>
</div>

<style>
	.meta {
		display: flex;
		gap: 16px;
		margin-top: 18px;
		font-size: var(--fs-small);
		color: var(--ink-2);
	}
	.kind {
		color: var(--glow);
		font-weight: var(--fw-ui);
	}
	.body.blog {
		display: grid;
		grid-template-columns: 12.5rem minmax(0, 1fr);
		gap: clamp(40px, 5vw, 80px);
		padding-top: var(--gap-intro);
	}
	.main {
		min-width: 0;
	}
	article {
		max-width: 46em;
	}
	/* the picture as wide as the column, but no taller than the screen */
	figure {
		width: min(100%, calc(76vh * var(--r)));
		margin: 0 0 clamp(36px, 4.4vw, 60px);
		background: var(--paper-rule);
	}
	figcaption {
		padding-top: 12px;
		background: var(--paper);
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
		text-wrap: balance;
	}
	.text {
		max-width: var(--measure);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 20px;
		font-size: clamp(16px, 1.3vw, 18px);
		line-height: 1.85;
	}
	/* the rows are as wide as the pictures over them and the rule under them */
	.rest {
		max-width: none;
		margin-top: 28px;
	}
	/* when, where, who: a row each, on the hairlines of the lists */
	dl {
		width: 100%;
		margin: 0;
		border-top: 1px solid var(--paper-ink-3);
		font-size: var(--fs-body);
		line-height: 1.65;
	}
	dl div {
		display: grid;
		grid-template-columns: 5.5em minmax(0, 1fr);
		gap: 4px clamp(12px, 2vw, 28px);
		padding: 14px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	dl.roomy div {
		grid-template-columns: 8.6em minmax(0, 1fr);
	}
	dt {
		color: var(--paper-ink-3);
	}
	dd {
		grid-column: 2;
		margin: 0;
		text-wrap: balance;
		/* a work, and those who made it on the next line */
		white-space: pre-line;
	}
	dd.by + dd.by {
		margin-top: 10px;
	}
	/* names in even columns, as many as the width holds */
	.names {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(4.4em, 1fr));
		gap: 4px 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.names.years {
		grid-template-columns: repeat(auto-fill, minmax(8em, 1fr));
	}
	.names span {
		margin-left: 0.25em;
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.poster {
		display: grid;
		gap: 10px;
		justify-items: start;
		width: min(100%, 500px);
		margin-top: 20px;
		font-size: var(--fs-small);
		text-decoration: none;
	}
	.poster :global(img) {
		box-sizing: border-box;
		border: 1px solid var(--paper-rule);
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		column-gap: 28px;
	}
	.links a {
		padding-block: 8px;
	}
	.near {
		max-width: 46em;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		margin-top: clamp(56px, 6vw, 88px);
		border-top: 1px solid var(--paper-ink-3);
		border-bottom: 1px solid var(--paper-rule);
	}
	.near a {
		display: grid;
		align-content: start;
		gap: 6px;
		padding: 20px 0;
		text-decoration: none;
	}
	.newer {
		grid-column: 2;
		text-align: right;
		padding-left: 24px;
	}
	.older {
		padding-right: 24px;
	}
	.dir {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.near .t {
		font-weight: var(--fw-item);
		line-height: 1.5;
		text-wrap: balance;
	}
	.near a:is(:hover, :focus-visible) .t {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.3em;
	}
	@media (max-width: 860px) {
		.body.blog {
			grid-template-columns: minmax(0, 1fr);
			gap: clamp(24px, 4vw, 40px);
		}
	}
	@media (max-width: 560px) {
		/* what a row is about stands over it, and the names have the whole width */
		dl.roomy div {
			grid-template-columns: minmax(0, 1fr);
		}
		dl.roomy dd {
			grid-column: 1;
		}
		.near {
			grid-template-columns: minmax(0, 1fr);
		}
		.newer {
			grid-column: auto;
			grid-row: 1;
			text-align: left;
			padding-left: 0;
			border-bottom: 1px solid var(--paper-rule);
		}
	}
</style>
