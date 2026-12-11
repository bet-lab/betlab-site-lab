<script lang="ts">
	// The news in two parts, one under the other. First the official notices as a board: one line each,
	// the kind, the title, the day it is about. Then the programme's activity as one band of posts,
	// picture first: while the band is on screen the page holds it and the scroll carries it sideways;
	// with less motion it is a row to swipe or scroll on its own.
	//
	// Two ways to place the section titles, chosen with `act`:
	// - `rail`: on a wide screen each part keeps a narrow column of its own on the left, the title on a
	//   rule at the top and the link at the bottom; the notices and the band run to its right, and the
	//   band slides in and out at that column's edge. On a narrow screen it is `edge`.
	// - `edge`: the title and its link in a row above; the band starts on the title's left edge, slides
	//   out of view at that edge and runs off the right of the screen.
	import PostTile from './PostTile.svelte';
	import { ACTIVITY, NOTICES } from './copy.js';
	import { onframe, view } from './view.svelte.js';

	let { act = 'rail' }: { act?: 'rail' | 'edge' } = $props();

	let pin: HTMLElement | undefined = $state();
	let port: HTMLDivElement | undefined = $state();
	let track: HTMLOListElement | undefined = $state();
	/** how far the row has to move to show its last post, in px */
	let travel = $state(0);
	/** how far through that move the scroll is, 0 – 1 */
	let p = $state(0);

	const held = $derived(!view.reduced && travel > 0);

	/** the room the row has: the port less its padding, where the first and the last post come to rest */
	function room(frame: HTMLElement) {
		const cs = getComputedStyle(frame);
		const l = parseFloat(cs.paddingLeft) || 0;
		const r = parseFloat(cs.paddingRight) || 0;
		return { l, r, inner: frame.clientWidth - l - r };
	}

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
			travel = Math.max(0, Math.round(row.scrollWidth - room(frame).inner));
			// the band is moved by the scroll of the page now: a row scrolled on its own before is put back
			frame.scrollLeft = 0;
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

	/** While the band is held, the row is never scrolled on its own (a focused post can ask it to be). */
	function still() {
		if (held && port && port.scrollLeft) port.scrollLeft = 0;
	}

	/** A post reached by the keyboard is brought into the band before it is shown. */
	function reveal(e: FocusEvent) {
		if (!held || !pin || !port) return;
		const li = (e.target as HTMLElement).closest('li');
		if (!li) return;
		// a browser that brings the focused post into view by scrolling the row itself is undone: the
		// row moves with the page's scroll alone
		port.scrollLeft = 0;
		// where the post is now, from the start of the row's room
		const { l, inner } = room(port);
		const start = port.getBoundingClientRect().left + port.clientLeft + l;
		const box = li.getBoundingClientRect();
		const left = box.left - start;
		if (left >= -0.5 && box.right - start <= inner + 0.5) return;
		// bring its left edge to the start of the room, as far as the row can move
		const want = Math.min(travel, Math.max(0, Math.round(left + p * travel)));
		const top = pin.getBoundingClientRect().top + scrollY;
		scrollTo({ top: top + want, behavior: 'instant' });
	}
</script>

<div class="news" id="news" data-act={act}>
	<section class="board" aria-labelledby="notice-title">
		<div class="frame">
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
		</div>
	</section>

	<section class="pin" aria-labelledby="activity-title" bind:this={pin} style:height={held ? `calc(100svh + ${travel}px)` : null}>
		<div class="hold" class:held>
			<div class="stage">
				<div class="head">
					<h2 id="activity-title">{ACTIVITY.title}</h2>
					<a class="under" href={ACTIVITY.more.href}>{ACTIVITY.more.label}</a>
				</div>
				<div class="port" bind:this={port} onfocusin={reveal} onscroll={still}>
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
		</div>
	</section>
</div>

<style>
	.news {
		--post-w: clamp(260px, 22vw, 330px);
		--gap: 28px;
		/* the left column of a wide screen's rail layout */
		--rail: clamp(200px, 16vw, 260px);
		/* where the page's column begins and ends, measured in the part (a size container) it is used in */
		--edge: max(var(--pad), calc((100cqw - var(--max)) / 2 + var(--pad)));
		background: var(--paper);
		color: var(--paper-ink);
	}
	.board,
	.hold {
		container-type: inline-size;
	}
	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 24px;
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
	.frame {
		box-sizing: border-box;
		max-width: var(--max);
		margin: 0 auto;
		padding: 0 var(--pad);
	}
	.rows {
		list-style: none;
		margin: 28px 0 0;
		padding: 0;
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
	/* the stage keeps its own height: nothing in it is squeezed to fit */
	.hold.held > .stage {
		flex: none;
	}
	.stage > .head {
		box-sizing: border-box;
		max-width: var(--max);
		margin: 0 auto;
		padding: 0 var(--pad);
	}
	/* the band starts on the column's left edge and is cut there; on the right it runs off the screen,
	   and its last post comes to rest on the column's right edge */
	.port {
		position: relative;
		margin: 32px 0 0 var(--edge);
		padding: 0 var(--edge) 0 0;
		overflow: hidden;
	}
	.hold:not(.held) .port {
		overflow-x: auto;
		scroll-snap-type: x proximity;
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

	/* rail: on a wide screen each part has a narrow left column for its title */
	@media (min-width: 900px) {
		[data-act='rail'] .frame {
			display: grid;
			grid-template-columns: var(--rail) minmax(0, 1fr);
			column-gap: var(--gap);
			align-items: start;
		}
		[data-act='rail'] .head {
			flex-direction: column;
			align-items: flex-start;
			justify-content: flex-start;
			gap: 10px;
		}
		/* the title stands on a rule of ink, on a line with the first notice's rule and the band's top */
		[data-act='rail'] h2 {
			box-sizing: border-box;
			width: 100%;
			border-top: 1px solid var(--paper-ink);
			padding-top: 16px;
			line-height: 1.2;
		}
		[data-act='rail'] .rows {
			margin-top: 0;
		}
		[data-act='rail'] .stage {
			display: grid;
			grid-template-columns: var(--rail) minmax(0, 1fr);
			grid-template-rows: auto auto minmax(0, 1fr);
			grid-template-areas: 'title port' 'gauge port' 'more port';
			column-gap: var(--gap);
			padding-left: var(--edge);
		}
		[data-act='rail'] .stage > .head {
			display: contents;
		}
		[data-act='rail'] .stage h2 {
			grid-area: title;
		}
		[data-act='rail'] .stage .head a {
			grid-area: more;
			align-self: end;
			justify-self: start;
			margin-bottom: -6px;
		}
		[data-act='rail'] .port {
			grid-area: port;
			margin: 0;
		}
		[data-act='rail'] .gauge {
			grid-area: gauge;
			max-width: none;
			margin: 20px 0 0;
			padding: 0;
		}
	}

	@media (max-width: 1100px) {
		.rows a {
			grid-template-columns: 5em minmax(0, 1fr) 14em;
		}
		.posted {
			display: none;
		}
	}
	@media (min-width: 900px) and (max-width: 1100px) {
		[data-act='rail'] .rows a {
			grid-template-columns: 4.5em minmax(0, 1fr) 11.5em;
			gap: 18px;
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
		/* on a phone the column's edge is near the screen's: the band runs off both sides */
		.port {
			margin: 20px 0 0;
			padding: 0 var(--pad);
			scroll-padding-inline: var(--pad);
		}
	}
	@media (pointer: coarse) {
		.head a {
			padding: 12px 0;
		}
	}
</style>
