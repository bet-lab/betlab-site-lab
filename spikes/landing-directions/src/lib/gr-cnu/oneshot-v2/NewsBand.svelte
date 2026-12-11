<script lang="ts">
	// The news as one band across the full width: the stories (with their pictures) and the notices
	// (as tiles of paper) in one row, newest first. While the band is on screen the page holds it and
	// the scroll carries it sideways; with less motion it is a row to swipe or scroll on its own.
	import { FEED, NEWS, iso } from './copy.js';
	import { photo } from './media.js';
	import { onframe, view } from './view.svelte.js';

	let pin: HTMLDivElement | undefined = $state();
	let port: HTMLDivElement | undefined = $state();
	let track: HTMLOListElement | undefined = $state();
	/** how far the row has to move to show its last tile, in px */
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
		// the row lives inside the band's side margins: it has moved far enough when its last tile
		// meets the right margin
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

	/** A tile reached by the keyboard is brought into the band before it is shown. */
	function reveal(e: FocusEvent) {
		if (!held || !pin || !port) return;
		const li = (e.target as HTMLElement).closest('li');
		if (!li) return;
		const pad = parseFloat(getComputedStyle(port).paddingLeft) || 0;
		const x = p * travel;
		const left = li.offsetLeft - x;
		const right = left + li.offsetWidth;
		if (left >= pad && right <= port.clientWidth - pad) return;
		const want = Math.min(travel, Math.max(0, li.offsetLeft - pad));
		const top = pin.getBoundingClientRect().top + scrollY;
		scrollTo({ top: top + want, behavior: 'instant' });
	}
</script>

<section class="news" id="news" aria-labelledby="news-title">
	<div class="pin" bind:this={pin} style:height={held ? `calc(100svh + ${travel}px)` : null}>
		<div class="hold" class:held>
			<div class="head">
				<h2 id="news-title">{NEWS.title}</h2>
				<p class="links">
					<a class="under" href={NEWS.storiesMore.href}>{NEWS.storiesMore.label}</a>
					<a class="under" href={NEWS.noticesMore.href}>{NEWS.noticesMore.label}</a>
				</p>
			</div>
			<div class="port" bind:this={port} onfocusin={reveal}>
				<ol class="track" bind:this={track} style:transform={held ? `translate3d(${-p * travel}px, 0, 0)` : null}>
					{#each FEED as it (it.title)}
						<li class={it.type}>
							<a href={it.href}>
								{#if it.type === 'story'}
									<span class="tile pic"
										><img src={photo(it.photo)} alt={it.alt} loading="lazy" decoding="async" width="1200" height="800" /></span
									>
									<span class="meta"><span class="what">뉴스</span><time datetime={iso(it.date)}>{it.date}</time></span>
									<span class="title">{it.title}</span>
								{:else}
									<span class="tile sheet"><span class="kind">{it.kind}</span><span class="title">{it.title}</span></span>
									<span class="meta"><span class="what">공지</span><time datetime={iso(it.date)}>{it.date}</time></span>
								{/if}
							</a>
						</li>
					{/each}
				</ol>
			</div>
			{#if held}
				<div class="gauge" aria-hidden="true"><span style:transform={`scaleX(${p})`}></span></div>
			{/if}
		</div>
	</div>
</section>

<style>
	.news {
		--tile-h: clamp(260px, 40svh, 380px);
		--gap: 28px;
		background: var(--paper);
		color: var(--paper-ink);
	}
	.hold {
		box-sizing: border-box;
		padding: clamp(72px, 9vw, 120px) 0 clamp(72px, 8vw, 112px);
	}
	/* held: the band stays on screen, under the bar, while the scroll carries the row */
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
	.links {
		display: flex;
		gap: 28px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}
	.links a {
		padding: 6px 0;
	}
	.news :global(.under:hover) {
		text-decoration-color: #94552a;
	}
	.port {
		margin-top: 36px;
		padding: 0 var(--pad);
		overflow: hidden;
	}
	/* less motion: nothing is held, the row scrolls on its own */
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
		gap: var(--gap);
		width: max-content;
		will-change: transform;
	}
	.hold:not(.held) .track {
		padding-right: var(--pad);
	}
	li {
		scroll-snap-align: start;
	}
	li a {
		display: block;
		text-decoration: none;
	}
	.story {
		width: calc(var(--tile-h) * 1.5);
	}
	.notice {
		width: calc(var(--tile-h) * 0.72);
	}
	.tile {
		display: block;
		height: var(--tile-h);
		overflow: hidden;
	}
	.pic {
		background: var(--paper-rule);
	}
	.pic img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 700ms cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	li a:hover .pic img {
		transform: scale(1.03);
	}
	/* a notice is a tile of paper a shade darker: its kind at the top, its title at the foot */
	.sheet {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: 22px 22px 24px;
		background: #e7e2d8;
	}
	.kind {
		color: #94552a;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}
	.sheet .title {
		font-size: 19px;
		line-height: 1.45;
		margin: 0;
	}
	.meta {
		display: flex;
		gap: 10px;
		margin-top: 14px;
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.what {
		font-weight: var(--fw-ui);
		color: var(--paper-ink-2);
	}
	time {
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
	}
	.title {
		display: block;
		margin-top: 6px;
		font-size: 17px;
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.45;
		text-wrap: balance;
	}
	li a:hover .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
	}
	.gauge {
		box-sizing: border-box;
		max-width: var(--max);
		width: 100%;
		margin: 32px auto 0;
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
	@media (prefers-reduced-motion: reduce) {
		.pic img {
			transition: none;
		}
		li a:hover .pic img {
			transform: none;
		}
	}
	@media (max-width: 720px) {
		.news {
			--tile-h: 220px;
			--gap: 16px;
		}
		.head {
			flex-direction: column;
			gap: 6px;
		}
		.links {
			gap: 22px;
		}
		.port {
			margin-top: 24px;
		}
		.sheet {
			padding: 16px 16px 18px;
		}
		.sheet .title {
			font-size: 17px;
		}
		.title {
			font-size: 16px;
		}
	}
	@media (pointer: coarse) {
		.links a {
			padding: 12px 0;
		}
	}
</style>
