<script lang="ts">
	// The evening before the review, at the desk by the landing's window. On the sheet a pencil draws one of the houses outside,
	// its front and a cut through it; when the drawing is done the lights go on in that house. The words stand on the dark wall
	// beside the window, and on an upright screen under the desk.
	//
	// Standing still (`still`: less motion asked for, no script, or the picture did not come) it is the same desk with the
	// drawing on it and the lights on.
	import type { Snippet } from 'svelte';
	import { asset } from '$app/paths';
	import { calm, view } from '../walk/view.svelte.js';
	import { ALT } from './copy.js';
	import { sheet } from './sheet.js';

	let { still = false, onfail, children }: { still?: boolean; onfail: () => void; /** The words, and the way in. */ children: Snippet } = $props();

	/** `asset` is typed by the app's own files; these are built from data. */
	const file = asset as unknown as (path: string) => string;
	const media = (name: string) => file(`sites/gr-cnu/e1-drawn-v2/media/login/${name}.webp`);

	let photo = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	/** How many of the lights are on. */
	let lit = $state(0);

	/** A picture that did not come leaves no mark of it behind. */
	const none = (e: Event) => ((e.currentTarget as HTMLElement).style.visibility = 'hidden');

	$effect(() => {
		if (still || view.reduced || calm() || !photo || !canvas) return;
		const el = photo;
		const made = sheet(canvas, (n) => (lit = n));
		if (!made) {
			queueMicrotask(onfail);
			return;
		}
		let gone = false;
		const sized = new ResizeObserver(() => made.fit(el.clientWidth, Math.min(devicePixelRatio || 1, 3)));
		sized.observe(el);
		// the pencil waits for its paper
		const paper = [...el.querySelectorAll<HTMLImageElement>('.off')].find((i) => i.getClientRects().length);
		Promise.all([import('./plan.js'), paper?.decode()]).then(
			([{ LINES }]) => gone || made.draw(LINES),
			() => gone || onfail()
		);
		return () => {
			gone = true;
			sized.disconnect();
			made.stop();
			lit = 0;
		};
	});
</script>

<section class="desk" class:still aria-labelledby="login-title">
	<div class="words">{@render children()}</div>
	<div class="view">
		<div class="photo" role="img" aria-label={ALT} bind:this={photo}>
			<img class="off wide" src={media('d/off-1600')} srcset="{media('d/off-1600')} 1600w, {media('d/off-2880')} 2880w, {media('d/off-3840')} 3840w" sizes="max(100vw, 177.8vh - 128px)" alt="" onerror={none} loading="lazy" decoding="async" fetchpriority="high" />
			<img class="off tall" src={media('p/off')} alt="" onerror={none} loading="lazy" decoding="async" fetchpriority="high" />
			<img class="done wide" src={media('d/done-1600')} srcset="{media('d/done-1600')} 1600w, {media('d/done-2880')} 2880w" sizes="max(100vw, 177.8vh - 128px)" alt="" onerror={none} loading="lazy" decoding="async" />
			<img class="done tall" src={media('p/done')} alt="" onerror={none} loading="lazy" decoding="async" />
			{#each [1, 2, 3] as n (n)}<img class="lit" class:on={lit >= n} src={media(`lit-${n}`)} alt="" onerror={none} loading="lazy" decoding="async" />{/each}
			<canvas bind:this={canvas}></canvas>
		</div>
	</div>
</section>

<style>
	/* the photograph, `--w` wide, fills a view `--tall`: from its right edge, and as low as the house outside and all of its
	   drawing can still be seen */
	.desk {
		--tall: calc(100svh - var(--head-h));
		--w: min(max(100vw, 1.77778 * var(--tall)), 2.9 * var(--tall));
		/* what is too much goes off to the right first, a little: the wall is for the words */
		--over: min(max(0px, var(--w) - 100vw), 0.0187 * var(--w));
		display: grid;
		padding-top: var(--head-h);
		background: var(--ground);
		color: var(--ink);
	}
	.view,
	.words {
		grid-area: 1 / 1;
	}
	/* where the words are longer than the screen, it stays while they are read */
	.view {
		position: sticky;
		top: var(--head-h);
		align-self: start;
		height: var(--tall);
		overflow: hidden;
	}
	/* the wall and the sky go over into the head of the page */
	.view::after {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: min(132px, 18%);
		background: linear-gradient(180deg, var(--ground), rgb(11 20 32 / 0.66) 24%, rgb(11 20 32 / 0.26) 60%, rgb(11 20 32 / 0));
		pointer-events: none;
	}
	.photo {
		position: absolute;
		right: calc(-1 * var(--over));
		top: max(var(--tall) - 0.5625 * var(--w), -0.19 * var(--w));
		width: var(--w);
		aspect-ratio: 16 / 9;
		/* on a screen wider than the room, the wall goes over into the ground of the page */
		mask-image: linear-gradient(90deg, transparent, #000 min(99 * max(0px, 100vw - var(--w)), 14%));
	}
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	/* the part of it the phone's pictures are of: 600 – 1500 and 93.75 – 843.75, of 1500 by 843.75 */
	.tall {
		left: 40%;
		top: calc(100% / 9);
		width: 60%;
		height: calc(800% / 9);
	}
	/* the windows of the house outside */
	.lit {
		left: calc(769.301 / 1500 * 100%);
		top: calc(332.537 / 843.75 * 100%);
		width: calc(215.625 / 1500 * 100%);
		height: calc(93.75 / 843.75 * 100%);
		opacity: 0;
		transition: opacity 260ms ease-out;
	}
	.lit.on {
		opacity: 1;
	}
	/* the drawing (sheet.ts: LIES) */
	canvas {
		position: absolute;
		left: calc(736 / 1500 * 100%);
		top: calc(549 / 843.75 * 100%);
		width: calc(586 / 1500 * 100%);
		height: calc(190 / 843.75 * 100%);
	}
	/* one of the two pictures of the bare sheet; and standing still, of the sheet with everything on it */
	.photo {
		--wide: block;
		--upright: none;
	}
	.off.wide,
	.still .done.wide {
		display: var(--wide);
	}
	.off.tall,
	.still .done.tall {
		display: var(--upright);
	}
	.done,
	.still .photo :is(.off, .lit, canvas) {
		display: none;
	}

	/* on the wall, as the landing's first words and its last */
	.words {
		position: relative;
		z-index: 1;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 40px;
		width: min(var(--pad) + 420px, 100vw - 0.6567 * var(--w) + var(--over) - 20px);
		min-height: var(--tall);
		padding: 15svh 0 clamp(28px, 5.4svh, 52px) var(--pad);
	}

	/* ── upright, or nearly square: the desk, and the words under it ── */
	@media (max-aspect-ratio: 143/100), (max-width: 639px) {
		.desk {
			/* as tall as it can be with all of the words still on the screen */
			--tall: max(30.7vw, min(60vw, 100svh - var(--head-h) - 270px - 4.6vw));
			--w: max(100vw, min(174.5vw, 2.3 * var(--tall)));
			display: flex;
			flex-direction: column;
		}
		.view {
			position: relative;
			top: 0;
			align-self: stretch;
			order: -1;
		}
		.view::after {
			height: 11%;
		}
		.words {
			display: grid;
			grid-template-columns: 1fr 1fr;
			grid-template-rows: auto auto;
			gap: 0 clamp(28px, 4vw, 44px);
			width: 100%;
			min-height: 0;
			padding: clamp(24px, 4vw, 44px) var(--pad) clamp(40px, 6vw, 72px);
		}
		/* what the portal is, and under it, on one line, the way in and what to do without an account */
		.words > :global(:first-child) {
			display: grid;
			grid-row: 1 / span 2;
			grid-template-rows: subgrid;
			align-items: first baseline;
		}
		.words > :global(:last-child) {
			grid-area: 2 / 2;
			align-self: first baseline;
		}
	}
	@media (max-width: 639px) {
		.desk {
			--tall: max(30.7vw, min(82vw, 58svh));
		}
		.words {
			display: block;
		}
		.words > :global(:first-child) {
			display: block;
			margin-bottom: 44px;
		}
		.photo {
			--wide: none;
			--upright: block;
		}
	}

	@media (scripting: none), (prefers-reduced-motion: reduce) {
		.photo :is(.off, .lit, canvas) {
			display: none;
		}
		.done.wide {
			display: var(--wide);
		}
		.done.tall {
			display: var(--upright);
		}
	}
</style>
