<script lang="ts">
	// The day standing still, for a reader who asks for less motion or a screen where the time-lapse
	// cannot play: one band for each hour, on that hour's ground, the street as it stands then and the
	// words of the hour beside it; the last band is the dark street and the closing words. Below, the
	// page is the morning after.
	import Lines from './Lines.svelte';
	import { CLOCK, OPENING, REVEAL, SCENES, SITE, clockText } from './copy.js';
	import { LARGE, SMALL, still } from './media.js';
	import { MORNING, PAINT, colours } from './timeline.js';

	const tone = (k: number) => {
		const c = colours(PAINT[k]);
		return `--ground:${c.ground};--ink:${c.ink};--ink-2:${c.ink2};--ink-3:${c.ink3};--rule:${c.rule}`;
	};
	const set = (k: number) => `${still(SMALL, k)} 1080w, ${still(LARGE, k)} 1600w`;
	// a picture that cannot be had leaves its place quiet (its words stay for a reader that reads them)
	const gone = (e: Event) => ((e.currentTarget as HTMLImageElement).style.opacity = '0');
	const SIZES = '(orientation: portrait) and (max-width: 720px) calc(100vw - 40px), 44vw';

	// the page around the bands is the morning after: the header and what follows stand on it
	$effect(() => {
		const page = document.querySelector<HTMLElement>('.od');
		if (!page) return;
		const c = colours(MORNING);
		const html = document.documentElement;
		const was = html.style.background;
		page.style.setProperty('--ground', c.ground);
		page.style.setProperty('--ink', c.ink);
		page.style.setProperty('--ink-2', c.ink2);
		page.style.setProperty('--ink-3', c.ink3);
		page.style.setProperty('--rule', c.rule);
		html.style.background = c.ground;
		return () => {
			html.style.background = was;
		};
	});
</script>

<div class="still">
	<section class="band" id="hour-1" style={tone(0)} aria-label="한 동네의 하루">
		<div class="pic">
			<img onerror={gone} src={still(LARGE, 0)} srcset={set(0)} sizes={SIZES} alt={SCENES[0].alt} width="1600" height="2000" fetchpriority="high" />
		</div>
		<div class="words">
			<p class="clock">{clockText(CLOCK[0][0], CLOCK[0][1])}</p>
			<h1 class="hero"><Lines lines={OPENING.title} /></h1>
			<p class="lead"><Lines lines={OPENING.lead} /></p>
			<div class="first">
				<p class="name">{SCENES[0].name}</p>
				<h2 class="scene"><Lines lines={SCENES[0].title} /></h2>
				<p class="line">{SCENES[0].line}</p>
			</div>
		</div>
	</section>
	{#each SCENES.slice(1) as s, i (s.name)}
		{@const k = i + 1}
		<section class="band" id="hour-{k + 1}" style={tone(k)} aria-labelledby="still-{k}">
			<div class="pic">
				<img onerror={gone} src={still(LARGE, k)} srcset={set(k)} sizes={SIZES} alt={s.alt} width="1600" height="2000" loading="lazy" decoding="async" />
			</div>
			<div class="words">
				<p class="clock">{clockText(CLOCK[k][0], CLOCK[k][1])}</p>
				<p class="name">{s.name}</p>
				<h2 class="scene" id="still-{k}"><Lines lines={s.title} /></h2>
				<p class="line">{s.line}</p>
			</div>
		</section>
	{/each}
	<section class="band" style={tone(6)} aria-labelledby="still-end">
		<div class="pic">
			<img onerror={gone} src={still(LARGE, 6)} srcset={set(6)} sizes={SIZES} alt={REVEAL.alt} width="1600" height="2000" loading="lazy" decoding="async" />
		</div>
		<div class="words">
			<p class="clock">{clockText(CLOCK[6][0], CLOCK[6][1])}</p>
			<h2 class="closing" id="still-end"><Lines lines={REVEAL.title} /></h2>
			<p class="mark-name">{SITE.name}</p>
			<p class="house">{SITE.house}</p>
		</div>
	</section>
</div>

<style>
	.still {
		padding-top: var(--head);
	}
	.band {
		display: grid;
		grid-template-columns: 1fr minmax(0, 44vw);
		column-gap: clamp(32px, 5vw, 96px);
		align-items: end;
		padding: clamp(40px, 6vw, 88px) var(--pad);
		background: var(--ground);
		color: var(--ink);
	}
	.band:first-child {
		padding-top: 24px;
	}
	.pic {
		grid-column: 2;
		grid-row: 1;
		aspect-ratio: 4 / 5;
		background: rgb(0 0 0 / 0.12);
		max-height: calc(100svh - var(--head) - 48px);
		justify-self: end;
		width: 100%;
		max-width: calc((100svh - var(--head) - 48px) * 0.8);
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.words {
		grid-column: 1;
		grid-row: 1;
		max-width: 620px;
	}
	.clock {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		font-variant-numeric: tabular-nums;
		letter-spacing: 0.02em;
		color: var(--ink-2);
		margin-bottom: 20px;
	}
	.hero {
		font-size: var(--fs-hero);
	}
	.lead {
		margin-top: 20px;
		color: var(--ink-2);
	}
	.first {
		margin-top: clamp(40px, 6vw, 72px);
	}
	.name {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		margin-bottom: 14px;
	}
	.scene {
		font-size: var(--fs-scene);
	}
	.line {
		margin-top: 18px;
		max-width: 30em;
		color: var(--ink-2);
	}
	.closing {
		font-size: var(--fs-reveal);
	}
	.mark-name {
		margin-top: 28px;
		font-size: 17px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
	}
	.house {
		font-size: var(--fs-small);
		color: var(--ink-2);
	}
	@media (orientation: portrait) and (max-width: 960px) {
		.band {
			grid-template-columns: 1fr;
			row-gap: 24px;
		}
		.pic {
			grid-column: 1;
			justify-self: start;
		}
		.words {
			grid-column: 1;
			grid-row: 2;
		}
	}
</style>
