<script lang="ts">
	// One post of the blog, to be read: its title on the dusk ground, then on the paper the picture and
	// what it shows, the words in one reading column, and the posts before and after it in its branch.
	// The side column stays, with the months of the post's branch; where the part can be seen two ways, its
	// lists are the layout the reader last chose.
	import { onMount } from 'svelte';
	import PageHead from '../../../PageHead.svelte';
	import { SITE, iso, to } from '../../../site.js';
	import Pic from '../Pic.svelte';
	import { LABEL, itemsOf, keptView, months, near, routes, type Item, type View, type Way } from '../feed.js';
	import Side from './Side.svelte';

	let { item, way = 'b' }: { item: Item; way?: Way } = $props();

	let view = $state<View>('list');
	onMount(() => {
		if (way === 'd') view = keptView();
	});
	const at = $derived(routes(way, view));
	const side = $derived(near(item));
	const label = $derived(LABEL[item.branch]);
	/** the title in its own lines: by hand where given, else after its comma or its dash */
	const lines = $derived(item.lines ?? item.title.split(/(?<=,) |(?<= —) /));
</script>

<svelte:head>
	<title>{item.title} — {SITE.name}</title>
	<meta name="description" content={item.lead} />
</svelte:head>

<PageHead
	title={{ d: lines, p: item.branch === 'notices' ? lines : [item.title] }}
	lead={item.branch === 'stories' ? item.lead : undefined}
	crumb={{ label, path: at[item.branch] }}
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
		{way}
		{view}
		views={way === 'd'}
	/>

	<div class="main">
		<article>
			{#if item.photo}
				<figure style:--r={item.photo.ratio}>
					<Pic photo={item.photo} natural eager />
					{#if item.photo.caption}<figcaption>{item.photo.caption}</figcaption>{/if}
				</figure>
			{/if}
			<div class="text">
				{#each item.body as p (p)}<p>{p}</p>{/each}
				{#if item.call}
					<div class="links">
						<a class="under" href={to('apply/')}>모집 안내</a>
						<a class="under" href={to('apply/scholarship/')}>장학 제도</a>
						<a class="under" href={to('curriculum/')}>이수 체계</a>
					</div>
				{/if}
			</div>
		</article>

		{#if side.older || side.newer}
			<nav class="near" aria-label="앞뒤 {label}">
				{#if side.older}
					<a class="older" href={to(at.item(side.older.id))}>
						<span class="dir">이전 글</span><span class="t">{side.older.title}</span>
					</a>
				{/if}
				{#if side.newer}
					<a class="newer" href={to(at.item(side.newer.id))}>
						<span class="dir">다음 글</span><span class="t">{side.newer.title}</span>
					</a>
				{/if}
			</nav>
		{/if}
		<a class="more under" href={to(at[item.branch])}>{label} 목록</a>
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
	.blog {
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
		.blog {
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
