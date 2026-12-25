<script lang="ts">
	// One post of the blog, to be read: its title on the dusk ground, then on the paper the picture and
	// what it shows, the words in one reading column, and the posts before and after it in its branch. A notice
	// may have more: what one looks for in it, in rows (when, where, who), and the sheet that was put up for it.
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
				{#each item.body as p (p)}<p>{p}</p>{/each}
				{#if item.facts}
					<dl>
						{#each item.facts as [name, said] (name)}
							<div>
								<dt>{name}</dt>
								{#each [said].flat() as one (one)}<dd>{one}</dd>{/each}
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
	/* when, where, who: a row each, on the hairlines of the lists */
	dl {
		width: 100%;
		margin: 8px 0 0;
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
	dt {
		color: var(--paper-ink-3);
	}
	dd {
		grid-column: 2;
		margin: 0;
		text-wrap: balance;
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
