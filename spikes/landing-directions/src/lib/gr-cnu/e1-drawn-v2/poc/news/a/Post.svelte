<script lang="ts">
	// One post of the feed, as the feed opens it: one column, the branch and the day over the picture,
	// the picture with a step to the next and the last post of its branch on either side, then what it
	// says. A notice is the tracing paper itself, written large. Under it, more of the same branch.
	import { SITE, iso, to } from '../../../site.js';
	import Band from '../Band.svelte';
	import Pic from '../Pic.svelte';
	import { LABEL, near, others, routes, type Item } from '../feed.js';
	import Tile from './Tile.svelte';

	let { item }: { item: Item } = $props();

	const at = routes('a');
	const side = $derived(near(item));
	const more = $derived(others(item, 6));
	const label = $derived(LABEL[item.branch]);
</script>

<svelte:head>
	<title>{item.title} — {SITE.name}</title>
	<meta name="description" content={item.lead} />
</svelte:head>

<div class="a" style:--col="1040px">
	<Band
		narrow
		trail={[
			{ label: '소식', path: at.all },
			{ label, path: at[item.branch] }
		]}
	/>

	<article class="post">
		<div class="by">
			<a class="branch" href={to(at[item.branch])}>{label}</a>
			<time class="num" datetime={iso(item.date)}>{item.date}</time>
		</div>

		<div class="stage" class:paper={!item.photo}>
			{#if item.photo}
				<figure class="media">
					<Pic photo={item.photo} natural eager />
				</figure>
			{:else}
				<div class="media sheet">
					<p class="kind">{item.kind}</p>
					<h1>{item.title}</h1>
					<div class="words">
						{#each item.body as p (p)}<p>{p}</p>{/each}
					</div>
				</div>
			{/if}
			{#if side.newer}
				<a class="step prev" href={to(at.item(side.newer.id))} aria-label="이전 게시물: {side.newer.title}" data-sveltekit-noscroll>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>
				</a>
			{/if}
			{#if side.older}
				<a class="step next" href={to(at.item(side.older.id))} aria-label="다음 게시물: {side.older.title}" data-sveltekit-noscroll>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5" /></svg>
				</a>
			{/if}
		</div>

		{#if item.photo}
			<div class="say">
				<h1>{item.title}</h1>
				{#each item.body as p (p)}<p>{p}</p>{/each}
				{#if item.photo.caption}<p class="cap">{item.photo.caption}</p>{/if}
			</div>
		{/if}
		{#if item.call}
			<div class="links">
				<a class="under" href={to('apply/')}>모집 안내</a>
				<a class="under" href={to('apply/scholarship/')}>장학 제도</a>
				<a class="under" href={to('curriculum/')}>이수 체계</a>
			</div>
		{/if}
	</article>

	{#if more.length}
		<section class="kin" aria-labelledby="more-head">
			<div class="line">
				<h2 id="more-head">{label}의 다른 게시물</h2>
				<a class="under" href={to(at[item.branch])}>{label} 전체 보기</a>
			</div>
			<ul class="grid">
				{#each more as m (m.id)}<li><Tile item={m} href={at.item(m.id)} /></li>{/each}
			</ul>
		</section>
	{/if}
</div>

<style>
	.post {
		box-sizing: border-box;
		max-width: calc(640px + 2 * var(--pad));
		margin: 0 auto;
		padding: clamp(28px, 3.4vw, 48px) var(--pad) 0;
	}
	.by {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 16px;
		font-size: var(--fs-small);
		border-bottom: 1px solid var(--paper-rule);
	}
	.branch {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: var(--fw-item);
		text-decoration: none;
	}
	.branch:hover {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.3em;
	}
	.by time {
		color: var(--paper-ink-3);
	}
	.stage {
		position: relative;
		margin-top: 14px;
	}
	.media {
		margin: 0;
		background: var(--paper-rule);
	}
	/* a notice: the sheet of tracing paper, as tall as a square at the least */
	.sheet {
		box-sizing: border-box;
		min-height: min(640px, calc(100vw - 2 * var(--pad)));
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: clamp(24px, 4vw, 48px);
		background: #f6f4ef;
		box-shadow: inset 0 0 0 1px var(--paper-rule);
	}
	.kind {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.sheet h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-ui);
		letter-spacing: -0.024em;
	}
	.words {
		margin-top: auto;
		display: grid;
		gap: 12px;
		max-width: 30em;
		color: var(--paper-ink-2);
		line-height: 1.8;
	}
	/* the step to the post either side: a square on the edge of the picture, its mark only */
	.step {
		position: absolute;
		top: 50%;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		margin-top: -22px;
		background: rgb(239 236 229 / 0.92);
		box-shadow: 0 0 0 1px var(--paper-rule);
		color: var(--paper-ink);
		transition: background-color 160ms ease;
	}
	.step:hover {
		background: var(--paper);
		color: var(--lamp-deep);
	}
	.prev {
		left: -22px;
	}
	.next {
		right: -22px;
	}
	.step svg {
		width: 20px;
		height: 20px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}
	.say {
		display: grid;
		gap: 14px;
		margin-top: clamp(20px, 2.6vw, 32px);
		line-height: 1.8;
	}
	.say h1 {
		font-size: var(--fs-head);
		font-weight: var(--fw-item);
		letter-spacing: -0.022em;
		margin-bottom: 4px;
	}
	.cap {
		padding-top: 14px;
		border-top: 1px solid var(--paper-rule);
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 28px;
		margin-top: 20px;
	}
	.links a {
		padding-block: 10px;
	}
	.kin {
		box-sizing: border-box;
		max-width: calc(var(--col) + 2 * var(--pad));
		margin: 0 auto;
		padding: var(--gap-sec) var(--pad);
	}
	.line {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 16px;
		padding-bottom: 14px;
		margin-bottom: 4px;
		border-bottom: 1px solid var(--paper-ink-3);
	}
	.line h2 {
		font-size: var(--fs-menu);
		font-weight: var(--fw-item);
		letter-spacing: 0;
	}
	.line a {
		font-size: var(--fs-small);
		white-space: nowrap;
	}
	.grid {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 4px;
	}
	@media (max-width: 760px) {
		.prev {
			left: 8px;
		}
		.next {
			right: 8px;
		}
		/* on a notice the words run the sheet's whole width, so the steps sit in its top corner */
		.paper .step {
			top: 8px;
			margin-top: 0;
		}
		.paper .prev {
			left: auto;
			right: 56px;
		}
	}
	@media (max-width: 600px) {
		.kin {
			padding-inline: 0;
		}
		.line {
			padding-inline: var(--pad);
		}
		.grid {
			gap: 2px;
		}
	}
</style>
