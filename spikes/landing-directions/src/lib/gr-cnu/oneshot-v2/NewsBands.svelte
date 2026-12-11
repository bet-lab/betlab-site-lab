<script lang="ts">
	// The news as two bands on one held stage, across the full width. Above, the official notices as
	// cards of type: the kind, the day it is about, the title, the place. Below, the programme's
	// activity as posts, picture first. While the stage is on screen the page holds it and the scroll
	// carries both bands sideways at once, each as far as its own row reaches, so they end together;
	// with less motion each is a row to swipe or scroll on its own.
	import PostTile from './PostTile.svelte';
	import { ACTIVITY, NOTICES } from './copy.js';
	import { onframe, view } from './view.svelte.js';

	let pin: HTMLElement | undefined = $state();
	let noticePort: HTMLDivElement | undefined = $state();
	let noticeRow: HTMLOListElement | undefined = $state();
	let postPort: HTMLDivElement | undefined = $state();
	let postRow: HTMLOListElement | undefined = $state();
	/** how far each row has to move to show its last item, in px */
	let tn = $state(0);
	let tp = $state(0);
	/** how far through the hold the scroll is, 0 – 1 */
	let p = $state(0);

	const travel = $derived(Math.max(tn, tp));
	const held = $derived(!view.reduced && travel > 0);

	$effect(() => {
		if (view.reduced || !pin || !noticePort || !noticeRow || !postPort || !postRow) {
			tn = tp = p = 0;
			return;
		}
		const box = pin;
		const pairs = [
			[noticePort, noticeRow],
			[postPort, postRow]
		] as const;
		const over = (frame: HTMLElement, row: HTMLElement) => {
			const cs = getComputedStyle(frame);
			const inner = frame.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
			return Math.max(0, Math.round(row.scrollWidth - inner));
		};
		const measure = () => {
			tn = over(...pairs[0]);
			tp = over(...pairs[1]);
		};
		const ro = new ResizeObserver(measure);
		for (const [f, r] of pairs) {
			ro.observe(f);
			ro.observe(r);
		}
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

	/** An item reached by the keyboard is brought into its band before it is shown. */
	function reveal(e: FocusEvent, port: HTMLDivElement | undefined, t: number) {
		if (!held || !pin || !port || !t) return;
		const li = (e.target as HTMLElement).closest('li');
		if (!li) return;
		const pad = parseFloat(getComputedStyle(port).paddingLeft) || 0;
		const left = li.offsetLeft - p * t;
		const right = left + li.offsetWidth;
		if (left >= pad && right <= port.clientWidth - pad) return;
		// the share of this row's move that shows the item, as a share of the whole hold
		const want = Math.min(1, Math.max(0, (li.offsetLeft - pad) / t)) * travel;
		const top = pin.getBoundingClientRect().top + scrollY;
		scrollTo({ top: top + want, behavior: 'instant' });
	}
</script>

<section class="news" id="news" aria-labelledby="news-title">
	<div class="pin" bind:this={pin} style:height={held ? `calc(100svh + ${travel}px)` : null}>
		<div class="hold" class:held>
			<div class="head">
				<h2 id="news-title">소식</h2>
				<p class="links">
					<a class="under" href={NOTICES.more.href}>{NOTICES.more.label}</a>
					<a class="under" href={ACTIVITY.more.href}>{ACTIVITY.more.label}</a>
				</p>
			</div>

			<h3 class="label" id="notice-title">{NOTICES.title}</h3>
			<div class="port" bind:this={noticePort} onfocusin={(e) => reveal(e, noticePort, tn)}>
				<ol
					class="track notices"
					aria-labelledby="notice-title"
					bind:this={noticeRow}
					style:transform={held ? `translate3d(${-p * tn}px, 0, 0)` : null}
				>
					{#each NOTICES.items as it (it.title)}
						<li>
							<a class="card" href={NOTICES.more.href}>
								<span class="kind">{it.kind}</span>
								<span class="day"
									><time class="when" datetime={it.at}>{it.when}</time>{#if it.where}<span class="where"
											>{it.where}</span
										>{/if}</span
								>
								<span class="title">{it.title}</span>
							</a>
						</li>
					{/each}
				</ol>
			</div>

			<h3 class="label" id="activity-title">{ACTIVITY.title}</h3>
			<div class="port" bind:this={postPort} onfocusin={(e) => reveal(e, postPort, tp)}>
				<ol
					class="track posts"
					aria-labelledby="activity-title"
					bind:this={postRow}
					style:transform={held ? `translate3d(${-p * tp}px, 0, 0)` : null}
				>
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

<style>
	.news {
		/* the posts take what height the stage leaves them (the rest of the stage is fixed): the
		   picture's height is 100svh less that rest, its width that height times --post-k, the
		   picture's shape; a lower screen gives the picture a lower frame */
		--post-ratio: 4 / 5;
		--post-k: 0.8;
		--post-w: clamp(220px, calc((100svh - 520px) * var(--post-k)), 300px);
		--card-w: 300px;
		--gap: 28px;
		background: var(--paper);
		color: var(--paper-ink);
	}
	.hold {
		box-sizing: border-box;
		padding: clamp(72px, 9vw, 120px) 0 clamp(72px, 8vw, 112px);
	}
	.hold.held {
		position: sticky;
		top: 0;
		height: 100svh;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: calc(var(--head-h) + 14px) 0 24px;
		overflow: hidden;
	}
	/* the stage's parts keep their own height: none is squeezed to fit */
	.hold.held > :global(*) {
		flex: none;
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
	.label {
		box-sizing: border-box;
		max-width: var(--max);
		width: 100%;
		margin: 20px auto 8px;
		padding: 0 var(--pad);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		color: var(--paper-ink-2);
	}
	.port {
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
		align-items: stretch;
		gap: var(--gap);
		width: max-content;
		will-change: transform;
	}
	.posts {
		align-items: flex-start;
	}
	.hold:not(.held) .track {
		padding-right: var(--pad);
	}
	.track li {
		scroll-snap-align: start;
	}

	/* a notice: a card of type under a rule of ink, the day it is about first */
	.card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: var(--card-w);
		height: 100%;
		padding-top: 14px;
		border-top: 1px solid var(--paper-ink);
		text-decoration: none;
	}
	.kind {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: #94552a;
	}
	.day {
		display: flex;
		align-items: baseline;
		gap: 10px;
		margin-top: 6px;
	}
	.when {
		font-size: 22px;
		font-weight: var(--fw-head);
		letter-spacing: -0.01em;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.card .title {
		margin-top: 8px;
		font-size: 16px;
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.45;
		word-break: keep-all;
		text-wrap: balance;
	}
	.card:hover .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
	}
	.where {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
		white-space: nowrap;
	}

	.gauge {
		box-sizing: border-box;
		max-width: var(--max);
		width: 100%;
		margin: 20px auto 0;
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
	@media (max-height: 860px) {
		.news {
			--post-ratio: 1 / 1;
			--post-k: 1;
		}
	}
	@media (max-height: 760px) {
		.news {
			--post-ratio: 3 / 2;
			--post-k: 1.5;
		}
	}
	@media (max-width: 720px) {
		.news {
			--post-w: clamp(200px, calc((100svh - 580px) * var(--post-k)), 250px);
			--card-w: 220px;
			--gap: 16px;
		}
		.hold.held {
			padding: calc(var(--head-h) + 10px) 0 16px;
		}
		.head {
			flex-direction: column;
			gap: 4px;
		}
		.links {
			gap: 22px;
		}
		.label {
			margin: 14px auto 6px;
		}
		.when {
			font-size: 19px;
		}
		.card .title {
			font-size: 15px;
		}
		.gauge {
			margin-top: 16px;
		}
	}
	@media (pointer: coarse) {
		.links a {
			padding: 12px 0;
		}
	}
</style>
