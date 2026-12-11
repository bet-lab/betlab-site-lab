<script lang="ts">
	// The news in two parts, one under the other across the full width. First the official notices as
	// a board: one line each, the kind, the title, the day it is about. Then the programme's activity as
	// one band of posts, picture first: while the band is on screen the page holds it and the scroll
	// carries it sideways; with less motion it is a row to swipe or scroll on its own.
	import PostTile from './PostTile.svelte';
	import { ACTIVITY, NOTICES } from './copy.js';
	import { onframe, view } from './view.svelte.js';

	let pin: HTMLElement | undefined = $state();
	let port: HTMLDivElement | undefined = $state();
	let track: HTMLOListElement | undefined = $state();
	/** how far the row has to move to show its last post, in px */
	let travel = $state(0);
	/** how far through that move the scroll is, 0 – 1 */
	let p = $state(0);

	const held = $derived(!view.reduced && travel > 0);

	$effect(() => {
		if (view.reduced || !pin || !port || !track) {
			travel = 0;
			p = 0;
			return;
		}
		const box = pin;
		const row = track;
		const frame = port;
		const measure = () => {
			const cs = getComputedStyle(frame);
			const inner = frame.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
			travel = Math.max(0, Math.round(row.scrollWidth - inner));
		};
		const ro = new ResizeObserver(measure);
		ro.observe(row);
		ro.observe(frame);
		measure();
		const off = onframe(() => {
			const top = box.getBoundingClientRect().top;
			p = travel ? Math.min(1, Math.max(0, -top / travel)) : 0;
		});
		return () => {
			ro.disconnect();
			off();
		};
	});

	/** A post reached by the keyboard is brought into the band before it is shown. */
	function reveal(e: FocusEvent) {
		if (!held || !pin || !port) return;
		const li = (e.target as HTMLElement).closest('li');
		if (!li) return;
		const pad = parseFloat(getComputedStyle(port).paddingLeft) || 0;
		const left = li.offsetLeft - p * travel;
		const right = left + li.offsetWidth;
		if (left >= pad && right <= port.clientWidth - pad) return;
		const want = Math.min(travel, Math.max(0, li.offsetLeft - pad));
		const top = pin.getBoundingClientRect().top + scrollY;
		scrollTo({ top: top + want, behavior: 'instant' });
	}
</script>

<div class="news" id="news">
	<section class="board" aria-labelledby="notice-title">
		<div class="head">
			<h2 id="notice-title">{NOTICES.title}</h2>
			<a class="under" href={NOTICES.more.href}>{NOTICES.more.label}</a>
		</div>
		<ol class="rows">
			{#each NOTICES.items as it (it.title)}
				<li>
					<a href={NOTICES.more.href}>
						<span class="kind">{it.kind}</span>
						<span class="title">{it.title}</span>
						<span class="when"
							><time datetime={it.at}>{it.when}</time>{#if it.where}<span class="where">{it.where}</span>{/if}</span
						>
						<span class="posted">게시 <time datetime={it.date.replaceAll('.', '-')}>{it.date}</time></span>
					</a>
				</li>
			{/each}
		</ol>
	</section>

	<section class="pin" aria-labelledby="activity-title" bind:this={pin} style:height={held ? `calc(100svh + ${travel}px)` : null}>
		<div class="hold" class:held>
			<div class="head">
				<h2 id="activity-title">{ACTIVITY.title}</h2>
				<a class="under" href={ACTIVITY.more.href}>{ACTIVITY.more.label}</a>
			</div>
			<div class="port" bind:this={port} onfocusin={reveal}>
				<ol class="track" bind:this={track} style:transform={held ? `translate3d(${-p * travel}px, 0, 0)` : null}>
					{#each ACTIVITY.posts as it (it.photo)}
						<li><PostTile {it} href={ACTIVITY.more.href} /></li>
					{/each}
				</ol>
			</div>
			{#if held}
				<div class="gauge" aria-hidden="true"><span style:transform={`scaleX(${p})`}></span></div>
			{/if}
		</div>
	</section>
</div>

<style>
	.news {
		--post-w: clamp(260px, 22vw, 330px);
		--gap: 28px;
		background: var(--paper);
		color: var(--paper-ink);
	}
	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 24px;
		max-width: var(--max);
		box-sizing: border-box;
		margin: 0 auto;
		width: 100%;
		padding: 0 var(--pad);
	}
	h2 {
		font-size: var(--fs-head);
	}
	.head a {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		padding: 6px 0;
	}
	.news :global(.under:hover) {
		text-decoration-color: #94552a;
	}

	/* the notices: a board of one-line rows under a rule of ink */
	.board {
		padding: clamp(72px, 9vw, 120px) 0 0;
	}
	.rows {
		list-style: none;
		box-sizing: border-box;
		max-width: var(--max);
		margin: 28px auto 0;
		padding: 0 var(--pad);
	}
	.rows li {
		border-top: 1px solid var(--paper-rule);
	}
	.rows li:first-child {
		border-top-color: var(--paper-ink);
	}
	.rows li:last-child {
		border-bottom: 1px solid var(--paper-rule);
	}
	.rows a {
		display: grid;
		grid-template-columns: 5.5em minmax(0, 1fr) 15em 9em;
		align-items: baseline;
		gap: 24px;
		padding: 20px 0;
		text-decoration: none;
	}
	.kind {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: #94552a;
	}
	.rows .title {
		font-size: 18px;
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.45;
		word-break: keep-all;
		text-wrap: balance;
	}
	.rows a:hover .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
	}
	.when {
		display: flex;
		gap: 10px;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
		white-space: nowrap;
	}
	.where {
		color: var(--paper-ink-2);
	}
	.posted {
		justify-self: end;
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
		white-space: nowrap;
	}

	/* the activity: one band of posts */
	.hold {
		box-sizing: border-box;
		padding: clamp(72px, 8vw, 112px) 0 clamp(72px, 8vw, 112px);
	}
	.hold.held {
		position: sticky;
		top: 0;
		height: 100svh;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: calc(var(--head-h) + 24px) 0 40px;
		overflow: hidden;
	}
	/* the stage's parts keep their own height: none is squeezed to fit */
	.hold.held > :global(*) {
		flex: none;
	}
	.port {
		margin-top: 32px;
		padding: 0 var(--pad);
		overflow: hidden;
	}
	.hold:not(.held) .port {
		overflow-x: auto;
		scroll-snap-type: x proximity;
		scroll-padding-inline: var(--pad);
		padding-bottom: 12px;
	}
	.track {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		align-items: flex-start;
		gap: var(--gap);
		width: max-content;
		will-change: transform;
	}
	.hold:not(.held) .track {
		padding-right: var(--pad);
	}
	.track li {
		scroll-snap-align: start;
	}
	.gauge {
		box-sizing: border-box;
		max-width: var(--max);
		width: 100%;
		margin: 28px auto 0;
		padding: 0 var(--pad);
	}
	.gauge span {
		display: block;
		height: 2px;
		background: #94552a;
		transform-origin: 0 50%;
	}
	.gauge::before {
		content: '';
		display: block;
		height: 1px;
		margin-bottom: -1.5px;
		background: var(--paper-rule);
	}
	@media (max-width: 1100px) {
		.rows a {
			grid-template-columns: 5em minmax(0, 1fr) 14em;
		}
		.posted {
			display: none;
		}
	}
	@media (max-width: 720px) {
		.news {
			--post-w: 236px;
			--gap: 16px;
		}
		.rows {
			margin-top: 20px;
		}
		.rows a {
			grid-template-columns: auto minmax(0, 1fr);
			grid-template-areas: 'kind when' 'title title';
			gap: 6px 14px;
			padding: 16px 0 18px;
		}
		.kind {
			grid-area: kind;
		}
		.when {
			grid-area: when;
			font-size: var(--fs-small);
			color: var(--paper-ink-2);
		}
		.rows .title {
			grid-area: title;
			font-size: 16px;
		}
		.port {
			margin-top: 20px;
		}
	}
	@media (pointer: coarse) {
		.head a {
			padding: 12px 0;
		}
	}
</style>
