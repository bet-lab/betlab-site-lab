<script lang="ts">
	// One post, laid out as a shelf lays out one thing: its picture large on the left, and on the right,
	// staying in view, its title, its day, what it is and what it says. A notice has no picture: its words
	// take the picture's place, on a sheet of tracing paper. Under it, a rail of the branch's other posts.
	import { SITE, iso, to } from '../../../site.js';
	import Band from '../Band.svelte';
	import Pic from '../Pic.svelte';
	import { LABEL, others, routes, type Item } from '../feed.js';
	import Card from './Card.svelte';

	let { item }: { item: Item } = $props();

	const at = routes('c');
	const label = $derived(LABEL[item.branch]);
	const more = $derived(others(item, 8));

	let rail = $state<HTMLElement>();
	let start = $state(true);
	let end = $state(false);
	/** whether the rail can still go either way */
	function measure() {
		if (!rail) return;
		start = rail.scrollLeft <= 2;
		end = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
	}
	$effect(() => {
		void more;
		rail?.scrollTo({ left: 0 });
		measure();
	});
	function slide(dir: 1 | -1) {
		if (!rail) return;
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		rail.scrollBy({ left: dir * rail.clientWidth * 0.9, behavior: still ? 'auto' : 'smooth' });
	}
</script>

<svelte:head>
	<title>{item.title} — {SITE.name}</title>
	<meta name="description" content={item.lead} />
</svelte:head>

<Band
	trail={[
		{ label: '소식', path: at.all },
		{ label, path: at[item.branch] }
	]}
/>

<div class="body detail" class:words={!item.photo}>
	<div class="show">
		{#if item.photo}
			<figure style:--r={item.photo.ratio}>
				<Pic photo={item.photo} natural eager />
			</figure>
		{:else}
			<div class="sheet">
				{#each item.body as p (p)}<p>{p}</p>{/each}
			</div>
		{/if}
	</div>

	<div class="info">
		<h1>{item.title}</h1>
		<p class="day"><time class="num" datetime={iso(item.date)}>{item.date}</time></p>
		<dl class="spec">
			<div>
				<dt>갈래</dt>
				<dd><a class="under" href={to(at[item.branch])}>{label}</a></dd>
			</div>
			{#if item.kind}
				<div>
					<dt>분류</dt>
					<dd><a class="under" href={to(at.kind(item.kind))}>{item.kind}</a></dd>
				</div>
			{/if}
			{#if item.photo?.caption}
				<div>
					<dt>사진</dt>
					<dd>{item.photo.caption}</dd>
				</div>
			{/if}
		</dl>
		{#if item.photo}
			<div class="say">
				{#each item.body as p (p)}<p>{p}</p>{/each}
			</div>
		{/if}
		{#if item.call}
			<div class="links">
				<a class="under" href={to('apply/')}>모집 안내</a>
				<a class="under" href={to('apply/scholarship/')}>장학 제도</a>
				<a class="under" href={to('curriculum/')}>이수 체계</a>
			</div>
		{/if}
	</div>
</div>

{#if more.length}
	<section class="body also" aria-labelledby="also-head">
		<div class="line">
			<h2 id="also-head">{label}의 다른 게시물</h2>
			<div class="steps">
				<button type="button" aria-label="앞의 게시물" disabled={start} onclick={() => slide(-1)}>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>
				</button>
				<button type="button" aria-label="뒤의 게시물" disabled={end} onclick={() => slide(1)}>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5" /></svg>
				</button>
			</div>
		</div>
		<div class="rail" bind:this={rail} onscroll={measure}>
			<ul>
				{#each more as m (m.id)}<li><Card item={m} href={at.item(m.id)} /></li>{/each}
			</ul>
		</div>
	</section>
{/if}

<svelte:window onresize={measure} />

<style>
	.detail {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		gap: clamp(32px, 5vw, 80px);
		align-items: start;
		padding-top: clamp(28px, 3.4vw, 48px);
	}
	figure {
		width: min(100%, calc(82vh * var(--r)));
		margin: 0;
		background: var(--paper-rule);
	}
	/* a notice's words, where the picture would be */
	.sheet {
		box-sizing: border-box;
		min-height: min(520px, 60vh);
		display: flex;
		flex-direction: column;
		gap: 18px;
		padding: clamp(24px, 4vw, 56px);
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		font-size: clamp(17px, 1.4vw, 20px);
		line-height: 1.85;
	}
	.sheet p {
		max-width: 30em;
	}
	.info {
		position: sticky;
		top: calc(var(--head-h) + 32px);
		display: grid;
		gap: 0;
	}
	h1 {
		font-size: var(--fs-head);
		font-weight: var(--fw-ui);
		letter-spacing: -0.022em;
		line-height: 1.4;
	}
	.day {
		margin-top: 12px;
		font-size: clamp(18px, 1.4vw, 20px);
		font-weight: var(--fw-item);
	}
	.spec {
		margin: clamp(20px, 2.4vw, 32px) 0 0;
		border-top: 1px solid var(--paper-ink-3);
		font-size: var(--fs-small);
	}
	.spec div {
		display: grid;
		grid-template-columns: 4.5em minmax(0, 1fr);
		gap: 16px;
		padding: 12px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.spec dt {
		color: var(--paper-ink-3);
	}
	.spec dd {
		margin: 0;
		color: var(--paper-ink);
	}
	.say {
		display: grid;
		gap: 14px;
		margin-top: clamp(20px, 2.4vw, 32px);
		line-height: 1.8;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		column-gap: 28px;
		margin-top: 20px;
	}
	.links a {
		padding-block: 10px;
	}
	.also {
		padding-top: var(--gap-sec);
	}
	.line {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 16px;
		padding-bottom: 12px;
		margin-bottom: 20px;
		border-bottom: 1px solid var(--paper-ink-3);
	}
	.line h2 {
		font-size: var(--fs-menu);
		font-weight: var(--fw-item);
		letter-spacing: 0;
	}
	.steps {
		display: flex;
		gap: 8px;
	}
	.steps button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 1px solid var(--paper-rule);
		background: rgb(255 255 255 / 0.4);
		color: var(--paper-ink);
		cursor: pointer;
		transition: border-color 160ms ease, color 160ms ease;
	}
	.steps button:hover:not(:disabled) {
		border-color: var(--paper-ink-3);
		color: var(--lamp-deep);
	}
	.steps button:disabled {
		color: var(--paper-rule);
		cursor: default;
	}
	.steps svg {
		width: 20px;
		height: 20px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}
	.rail {
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
	}
	.rail ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		gap: clamp(12px, 1.6vw, 24px);
	}
	.rail li {
		flex: 0 0 calc((100% - 3 * clamp(12px, 1.6vw, 24px)) / 4);
		scroll-snap-align: start;
	}
	@media (max-width: 860px) {
		.detail {
			grid-template-columns: minmax(0, 1fr);
		}
		figure {
			width: 100%;
		}
		.info {
			position: static;
		}
		.words .info {
			order: -1;
		}
		.sheet {
			min-height: 0;
		}
		.rail li {
			flex-basis: 44%;
		}
	}
</style>
