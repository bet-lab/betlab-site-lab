<script lang="ts">
	// The walk standing still, for a visitor who asked for less motion: the same scenes one under another, each
	// picture as tall as the screen with its words where the walk puts them, the window's sheet and the tracing
	// over the neighbourhood drawn whole. On a screen held upright each picture is a 4:5 box and its words stand
	// under it on the ground, as the landing's still walk does. A picture that does not come leaves its words.
	import { MediaQuery } from 'svelte/reactivity';
	import Lines from '../../walk/Lines.svelte';
	import Sheet from '../../walk/Sheet.svelte';
	import { PLAN } from '../../walk/sketch.js';
	import { TALL, WIDE, cover } from '../../walk/media.js';
	import { STILLS } from '../../walk/timeline.js';
	import { SCENES, statsSaid } from './copy.js';
	import Tracing, { type Fit } from './Tracing.svelte';

	const K0D = STILLS.indexOf('k0d');
	const K6 = STILLS.indexOf('k6');
	const WHY = SCENES.findIndex((s) => s.id === 'why');

	const upright = new MediaQuery('(max-aspect-ratio: 1/1)', false);
	let failed = $state<Record<string, boolean>>({});
	let w = $state(1440);
	let h = $state(828);

	const tall = $derived(upright.current);
	const cut = $derived(tall ? TALL : WIDE);
	/** every place is the same shape: as wide as the screen, as tall as it (or 4:5 upright) */
	const bh = $derived(tall ? w * 1.25 : h);
	const fit = $derived<Fit>(tall ? 'tall' : w / Math.max(1, h) < 1.45 ? 'square' : 'wide');
	const lost = (id: string) => failed[`${tall ? 'p' : 'd'}-${id}`];
</script>

<section class="still" aria-label="설계실 창에서 동네로">
	{#each SCENES as sc, k (sc.id)}
		<div class="place" class:lost={lost(sc.id)}>
			<div class="frame" bind:clientWidth={w} bind:clientHeight={h}>
				{#if !failed[`d-${sc.id}`]}
					<img class="pic d" src={sc.d} alt={sc.alt} loading={k ? 'lazy' : 'eager'} decoding="async"
						style:object-position="{sc.fx * 100}% 50%" onerror={() => (failed[`d-${sc.id}`] = true)} />
				{/if}
				{#if !failed[`p-${sc.id}`]}
					<img class="pic p" src={sc.p} alt={sc.alt} loading={k ? 'lazy' : 'eager'} decoding="async"
						onerror={() => (failed[`p-${sc.id}`] = true)} />
				{/if}
				{#if !lost(sc.id)}
					{#if sc.id === 'open'}
						<Sheet sheet={PLAN} ink="chalk" still part={cover(cut, K0D, w, bh, sc.fx)} px={w} />
					{:else if k === WHY}
						<div aria-hidden="true"><Tracing {fit} part={cover(cut, K6, w, bh, sc.fx)} px={w} drawn={1} /></div>
					{/if}
					{#if sc.spot !== 'wall'}<div class="scrim {sc.spot} {sc.ink}"></div>{/if}
				{/if}
			</div>
			<div class="words {sc.spot} {sc.ink}">
				{#if sc.kicker}
					<p class="kicker">
						{#each sc.kicker as word, i (i)}{#if i}<span class="dot" aria-hidden="true">·</span>{/if}<span>{word}</span>{/each}
					</p>
				{/if}
				{#if k === 0}
					<h1 class="title hero"><Lines lines={sc.title} /></h1>
				{:else}
					<h2 class="title"><Lines lines={sc.title} /></h2>
				{/if}
				{#if typeof sc.body === 'string'}
					<p class="lead">{sc.body}</p>
				{:else}
					<p class="lead"><Lines lines={sc.body} /></p>
				{/if}
				{#if k === WHY && statsSaid()}
					<p class="sr">{statsSaid()}</p>
				{/if}
			</div>
		</div>
	{/each}
</section>

<style>
	.still {
		background: var(--ground);
		color: var(--ink);
	}
	.place {
		position: relative;
		height: calc(100svh - var(--head-h));
		min-height: 520px;
		overflow: hidden;
		background: #16202c;
	}
	.place + .place {
		border-top: 8px solid var(--ground);
	}
	.frame {
		position: absolute;
		inset: 0;
	}
	.pic {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.pic.p {
		display: none;
	}
	.scrim {
		position: absolute;
		inset: 0;
	}
	.scrim.top-left.light {
		background: radial-gradient(66% 80% at 2% 22%, rgb(7 12 19 / 0.84), rgb(7 12 19 / 0.64) 40%, rgb(7 12 19 / 0) 74%);
	}
	.scrim.bottom-left.light {
		background: radial-gradient(72% 80% at 4% 90%, rgb(7 12 19 / 0.82), rgb(7 12 19 / 0.56) 36%, rgb(7 12 19 / 0) 70%);
	}
	.scrim.right.dark {
		background: radial-gradient(56% 86% at 97% 46%, rgb(246 243 236 / 0.8), rgb(246 243 236 / 0.48) 40%, rgb(246 243 236 / 0) 74%);
	}
	.words {
		position: absolute;
		width: clamp(380px, 40vw, 560px);
		color: var(--ink);
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
	}
	.words.dark {
		color: var(--paper-ink);
		text-shadow: 0 1px 16px rgb(255 252 245 / 0.55);
	}
	.words.wall {
		left: var(--pad);
		top: 15svh;
		width: min(440px, calc(max(30.1vw, (100svh - var(--head-h)) * 0.536) - var(--pad) - 32px));
		text-shadow: none;
	}
	.words.top-left {
		left: var(--pad);
		top: 8svh;
	}
	.words.bottom-left {
		left: var(--pad);
		bottom: 9svh;
	}
	/* on the pale wall right of the clinic: as wide as the wall is */
	.words.right {
		right: max(32px, calc(var(--pad) - 16px));
		top: 18svh;
		width: clamp(300px, 25vw, 372px);
	}
	.kicker {
		margin-bottom: 14px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
		line-height: 1.5;
	}
	.dark .kicker {
		color: var(--paper-ink-2);
	}
	.dot {
		margin: 0 0.45em;
	}
	.title {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
	}
	.title.hero {
		font-size: var(--fs-hero);
	}
	.title :global(.ln) {
		text-wrap: balance;
	}
	.lead {
		margin-top: 20px;
		max-width: 31em;
		line-height: 1.66;
		color: rgb(238 240 242 / 0.9);
		text-wrap: pretty;
	}
	.wall .lead {
		color: var(--ink-2);
	}
	.dark .lead {
		color: rgb(29 34 40 / 0.9);
	}
	/* no picture: the words on the ground */
	.place.lost .words {
		color: var(--ink);
		text-shadow: none;
	}
	.place.lost .words .lead {
		color: var(--ink-2);
	}
	.place.lost .words .kicker {
		color: var(--ink-2);
	}

	/* A low wide screen: the words at the top left on one shade, smaller. */
	@media (min-aspect-ratio: 1/1) and (max-height: 560px) {
		.scrim.top-left.light,
		.scrim.bottom-left.light,
		.scrim.right.dark {
			background: linear-gradient(90deg, rgb(7 12 19 / 0.9), rgb(7 12 19 / 0.82) 40%, rgb(7 12 19 / 0.5) 56%, rgb(7 12 19 / 0) 72%);
		}
		.words,
		.words.wall,
		.words.top-left,
		.words.bottom-left,
		.words.right {
			left: var(--pad);
			right: auto;
			top: 20px;
			bottom: auto;
			width: min(48vw, 420px);
		}
		.words.dark,
		.words.dark .lead,
		.words.dark .kicker {
			color: var(--ink);
			text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
		}
		.title {
			font-size: 20px;
		}
		.title.hero {
			font-size: 24px;
		}
		.lead {
			margin-top: 8px;
			font-size: 13px;
			line-height: 1.55;
		}
	}

	/* A screen held upright: a 4:5 picture, the words under it on the ground. */
	@media (max-aspect-ratio: 1/1) {
		.place {
			height: auto;
			min-height: 0;
			overflow: visible;
			background: var(--ground);
		}
		.place + .place {
			border-top: 0;
			margin-top: 24px;
		}
		.frame {
			position: relative;
			aspect-ratio: 4 / 5;
			background: #16202c;
			overflow: hidden;
		}
		.place.lost .frame {
			display: none;
		}
		.pic.d,
		.scrim {
			display: none;
		}
		.pic.p {
			display: block;
		}
		.words,
		.words.wall,
		.words.top-left,
		.words.bottom-left,
		.words.right {
			position: static;
			width: auto;
			padding: 22px var(--pad) 36px;
			color: var(--ink);
			text-shadow: none;
		}
		.words.dark .kicker {
			color: var(--ink-2);
		}
		.words.dark .lead {
			color: rgb(238 240 242 / 0.9);
		}
		.title {
			font-size: clamp(20px, 5.6vw, var(--fs-scene));
		}
		.title.hero {
			font-size: clamp(24px, 6.6vw, var(--fs-hero));
		}
		.lead {
			margin-top: 12px;
			font-size: 15px;
			line-height: 1.6;
		}
	}
</style>
