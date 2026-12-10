<script lang="ts">
	// The activities, in the order of their dates. One is chosen at a time, and its photograph
	// stands wide. On a wide screen the section is pinned and the scroll is the term going by: it
	// walks down the dates. On a small screen, in a window too low to hold the dates, and for a
	// visitor who asked for less motion, nothing is pinned and a press chooses.
	import { tick } from 'svelte';
	import { FEED, monthDay } from './copy.js';
	import { photo } from './media.js';
	import { clamp } from './timeline.js';
	import { go, onframe, view } from './view.svelte.js';

	let track = $state<HTMLElement>();
	let stage = $state<HTMLElement>();
	let pick = $state(0);

	const pinned = $derived(!view.small && !view.low && !view.reduced);
	const last = FEED.length - 1;

	$effect(() => {
		if (!pinned || !track || !stage) return;
		const el = track;
		const held = stage;
		return onframe(() => {
			const box = el.getBoundingClientRect();
			const length = box.height - held.offsetHeight;
			if (length <= 0) return;
			// Before the section is reached the first is chosen, after it the last.
			pick = Math.round(clamp(-box.top / length) * last);
		});
	});

	async function choose(event: MouseEvent, i: number) {
		if (pinned && track && stage) {
			const top = track.getBoundingClientRect().top + scrollY;
			go(top + (i / last) * (track.offsetHeight - stage.offsetHeight));
			return;
		}
		// The photograph opens under its line and the one above closes: hold the pressed line where it is.
		const el = event.currentTarget as HTMLElement;
		const was = el.getBoundingClientRect().top;
		pick = i;
		await tick();
		const moved = el.getBoundingClientRect().top - was;
		if (Math.abs(moved) > 1) scrollBy({ top: moved, behavior: 'instant' });
	}
</script>

<section class="feed" class:pinned id="feed" data-tone="night" aria-labelledby="feed-title" bind:this={track} style:--count={FEED.length}>
	<div class="stage" bind:this={stage}>
		<div class="inner">
			<h2 id="feed-title">활동</h2>
			<ol style:--at={pick / last}>
				{#each FEED as a, i (a.date)}
					<li class:past={i < pick} class:here={i === pick}>
						<button type="button" aria-expanded={i === pick} aria-controls="feed-{a.shot}" onclick={(e) => choose(e, i)}>
							<time class="num" datetime={a.date}>{monthDay(a.date)}</time>
							<span>{a.title}</span>
						</button>
						<div class="shot" id="feed-{a.shot}" aria-hidden={i === pick ? undefined : 'true'}>
							<img src={photo(a.shot)} alt={a.alt} width="1920" height="1280" loading="lazy" decoding="async" />
							<p>{a.text}</p>
						</div>
					</li>
				{/each}
			</ol>
		</div>
	</div>
</section>

<style>
	.feed {
		background: var(--night);
	}
	.feed.pinned {
		/* one screen to stand on, and a little over a quarter of a screen of scroll for each date */
		height: calc(100svh + (var(--count) - 1) * 28svh);
		scroll-margin-top: -72px;
	}
	.pinned .stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.inner {
		position: relative;
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: 24px;
		align-content: start;
		height: 100%;
		padding: calc(var(--head) + clamp(28px, 5svh, 56px)) var(--gut) clamp(28px, 5svh, 56px);
	}
	.feed:not(.pinned) .inner {
		height: auto;
		padding-top: clamp(72px, 8.4vw, 128px);
		padding-bottom: clamp(72px, 8.4vw, 128px);
	}
	h2 {
		grid-column: 1 / span 4;
		font-size: clamp(1.875rem, 2.9vw, 2.625rem);
		font-weight: 700;
		line-height: 1.25;
		letter-spacing: -0.035em;
	}

	/* The dates, on one straight line. What has gone by is lamplight. */
	ol {
		grid-column: 1 / span 4;
		margin-top: clamp(20px, 4svh, 44px);
		padding-left: 28px;
		background:
			linear-gradient(var(--lamp), var(--lamp)) 4px 24px / 1px calc((100% - 48px) * var(--at)) no-repeat,
			linear-gradient(var(--hair-night), var(--hair-night)) 4px 24px / 1px calc(100% - 48px) no-repeat;
	}
	button {
		position: relative;
		display: grid;
		grid-template-columns: 3.4em minmax(0, 1fr);
		column-gap: 14px;
		align-items: baseline;
		width: 100%;
		min-height: 48px;
		padding: 8px 0;
		border: 0;
		background: none;
		text-align: left;
		font-size: 1.125rem;
		font-weight: 600;
		line-height: 1.5;
		letter-spacing: -0.015em;
		color: var(--mist);
		cursor: pointer;
		transition: color 0.25s;
	}
	button::before {
		content: '';
		position: absolute;
		left: -28px;
		top: 20px;
		width: 9px;
		height: 9px;
		background: #46515f;
		transition: background-color 0.25s;
	}
	.past button::before,
	.here button::before {
		background: var(--lamp);
	}
	button time {
		font-size: 0.9375rem;
		font-weight: 500;
	}
	.past button {
		color: rgb(243 245 247 / 0.82);
	}
	.here button {
		color: var(--snow);
		font-weight: 700;
	}
	button:hover {
		color: var(--snow);
	}

	/* The chosen activity's photograph: on a wide screen, the eight columns beside the dates. */
	.shot {
		position: absolute;
		top: calc(var(--head) + clamp(28px, 5svh, 56px));
		right: var(--gut);
		width: calc((100% - 2 * var(--gut) + 24px) * 8 / 12 - 24px);
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.45s,
			visibility 0s 0.45s;
	}
	.feed:not(.pinned) .shot {
		top: clamp(72px, 8.4vw, 128px);
		transition: none;
	}
	.here .shot {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 0.45s,
			visibility 0s;
	}
	.shot img {
		width: 100%;
		height: auto;
		aspect-ratio: 3 / 2;
		max-height: calc(100svh - var(--head) - 2 * clamp(28px, 5svh, 56px) - 64px);
		object-fit: cover;
		background: var(--night-2);
	}
	.shot p {
		margin-top: 16px;
		font-size: 1.0625rem;
		color: rgb(243 245 247 / 0.86);
	}

	/* One column: the photograph opens under its own line. */
	@media (max-width: 899.98px) {
		.feed:not(.pinned) .inner {
			display: block;
			padding-top: 56px;
			padding-bottom: 64px;
		}
		ol {
			margin-top: 20px;
		}
		.shot,
		.feed:not(.pinned) .shot {
			position: static;
			width: auto;
			display: none;
			padding: 6px 0 22px;
		}
		.feed:not(.pinned) .here .shot {
			display: block;
		}
		.shot img {
			max-height: none;
		}
		.shot p {
			margin-top: 12px;
			font-size: 1rem;
		}
	}
</style>
