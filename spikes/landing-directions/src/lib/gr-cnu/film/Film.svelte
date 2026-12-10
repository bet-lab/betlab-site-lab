<script lang="ts">
	// The opening: one locked shot of an old building, pinned while the page scrolls five screens
	// under it. The scroll is the film's time — the windows are changed, the walls wrapped, the roof
	// fitted, the lights come on — and in the sky beside the building one sentence for each job
	// lights up word by word. Along the lower edge the five fields of the course stand as the
	// film's chapters, with a line that fills as the film goes.
	//
	// For a visitor who asked for less motion nothing is pinned: the five stills and the four
	// sentences stand one under another.
	import { FIELDS, LINES, OPENING, SCENES } from './copy.js';
	import { TALL, WIDE, poster, still } from './media.js';
	import { reel } from './reel.js';
	import { REEL, RUNS, clamp, fieldTime, moment, smooth } from './timeline.js';
	import { calm, go, onframe, view } from './view.svelte.js';

	let scroller = $state<HTMLElement>();
	let stage = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	/** The field the film is in. */
	let field = $state(0);
	/** The canvas has drawn its first still. */
	let drawn = $state(false);
	/** The film has run to its end: the names on its edge are now the heads of the course's cards. */
	let over = $state(false);

	const cut = $derived(view.tall ? TALL : WIDE);
	// Each word carries the space before it, so the words can be told apart without one between the tags.
	const lines = LINES.map((line) => ({ ...line, words: line.text.split(' ').map((word, j) => (j ? ' ' : '') + word) }));

	$effect(() => {
		if (!canvas || !scroller || !stage || view.reduced || calm()) return;
		const el = stage;
		const track = scroller;
		drawn = false;
		const film = reel(canvas, cut, () => (drawn = true));
		let target = 0;
		let now = -1;
		let raf = 0;

		const show = (p: number) => {
			film.draw(p);
			const m = moment(p);
			field = m.field;
			over = p >= 0.995;
			el.style.setProperty('--fill', m.fill.toFixed(4));
			el.style.setProperty('--o0', (1 - smooth(0.022, 0.05, p)).toFixed(3));
			for (let i = 0; i < RUNS.length; i++) {
				const [from, to] = RUNS[i];
				const t = clamp((p - from) / (to - from));
				const next = RUNS[i + 1];
				const out = next ? 1 - smooth(next[0] - 0.014, next[0] + 0.003, p) : 1;
				el.style.setProperty(`--o${i + 1}`, (smooth(0.03, 0.11, t) * out).toFixed(3));
				el.style.setProperty(`--f${i + 1}`, clamp((t - 0.12) / 0.66).toFixed(4));
			}
		};
		const step = () => {
			raf = 0;
			now = now < 0 ? target : now + (target - now) * 0.2;
			if (Math.abs(target - now) < 0.0003) now = target;
			show(now);
			if (now !== target) raf = requestAnimationFrame(step);
		};
		const off = onframe(() => {
			const box = track.getBoundingClientRect();
			const length = box.height - el.offsetHeight;
			target = length > 0 ? clamp(-box.top / length) : 0;
			if (!raf) raf = requestAnimationFrame(step);
		});
		const sized = new ResizeObserver(() => film.fit());
		sized.observe(canvas);
		film.fit();
		film.open();
		// The rest of the film is fetched once the page has loaded, or at the first scroll.
		let waiting = 0;
		const fill = () => {
			removeEventListener('scroll', fill);
			removeEventListener('load', later);
			clearTimeout(waiting);
			film.fill();
		};
		const later = () => (waiting = window.setTimeout(fill, 500));
		addEventListener('scroll', fill, { passive: true });
		if (document.readyState === 'complete') later();
		else addEventListener('load', later);

		return () => {
			off();
			sized.disconnect();
			cancelAnimationFrame(raf);
			removeEventListener('scroll', fill);
			removeEventListener('load', later);
			clearTimeout(waiting);
			film.stop();
		};
	});

	/** A press on a chapter's name takes the film to the start of its scene. */
	function seek(event: MouseEvent, i: number) {
		if (!scroller || !stage || view.reduced) return;
		event.preventDefault();
		const top = scroller.getBoundingClientRect().top + scrollY;
		go(top + fieldTime(i) * (scroller.offsetHeight - stage.offsetHeight));
	}
</script>

{#snippet opening()}
	<h1 class="opening">
		<span class="wide">
			{#each OPENING.wide as row (row)}<span>{row}</span>{/each}
		</span>
		<span class="small">
			{#each OPENING.small as row (row)}<span>{row}</span>{/each}
		</span>
	</h1>
{/snippet}

{#if view.reduced}
	<section class="plain" id="top">
		<div class="first" data-tone="film">
			<picture>
				<source media="(max-aspect-ratio: 1/1)" srcset={still(TALL, 0)} />
				<img src={still(WIDE, 0)} alt={SCENES[0]} />
			</picture>
			<div class="shade"></div>
			<div class="words">{@render opening()}</div>
		</div>
		<ol class="scenes">
			{#each lines as line, i (line.text)}
				<li>
					<picture>
						<source media="(max-aspect-ratio: 1/1)" srcset={still(TALL, i + 1)} />
						<img src={still(WIDE, i + 1)} alt={SCENES[i + 1]} loading="lazy" />
					</picture>
					<div>
						<h2>{FIELDS[line.field].name}</h2>
						<p>{line.text}</p>
					</div>
				</li>
			{/each}
		</ol>
	</section>
{:else}
	<section class="film" id="top" data-tone="film" bind:this={scroller} style:--reel={REEL}>
		<div class="stage" bind:this={stage}>
			<div class="frame">
				<picture class="poster">
					<source media="(max-aspect-ratio: 1/1)" srcset={poster(TALL)} />
					<img src={poster(WIDE)} alt={drawn ? '' : SCENES[0]} fetchpriority="high" />
				</picture>
				<div class="screen" role="img" aria-label={SCENES[field]}>
					<canvas bind:this={canvas} class:drawn></canvas>
				</div>
				<div class="shade"></div>
				<div class="words">
					<div class="first">
						{@render opening()}
						<p class="hint">{OPENING.hint}</p>
					</div>
					{#each lines as line, i (line.text)}
						<p class="line" style:--o="var(--o{i + 1}, 0)" style:--f="var(--f{i + 1}, 0)" style:--n={line.words.length}>
							{#each line.words as word, j (j)}<span style:--j={j}>{word}</span>{/each}
						</p>
					{/each}
				</div>
			</div>
			<nav class="chapters" class:over aria-label="영상의 장면">
				<div class="rail"><span></span></div>
				<ol>
					{#each FIELDS as f, i (f.id)}
						<li class:past={i < field} class:here={i === field}>
							<a href="#course-{f.id}" aria-current={i === field ? 'step' : undefined} onclick={(e) => seek(e, i)}>{f.name}</a>
						</li>
					{/each}
				</ol>
			</nav>
		</div>
	</section>
{/if}

<style>
	.film {
		height: calc((1 + var(--reel)) * 100svh);
		background: var(--night);
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		--o0: 1;
		--fill: 0;
	}
	.frame {
		position: relative;
		overflow: hidden;
		background: #5d6f8a;
	}
	.poster,
	.poster img,
	.screen,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.poster img {
		object-fit: cover;
		object-position: 42% 50%;
	}
	canvas {
		opacity: 0;
	}
	canvas.drawn {
		opacity: 1;
	}

	/* The sky is where the words stand: it is drawn a little deeper toward the corner they stand in
	   and under the header. One smooth falloff, no edge. */
	.shade {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background:
			linear-gradient(to bottom, rgb(9 16 27 / 0.5), rgb(9 16 27 / 0) 22%),
			radial-gradient(120% 130% at 0% 22%, rgb(9 16 27 / 0.66) 0%, rgb(9 16 27 / 0.48) 30%, rgb(9 16 27 / 0) 60%);
	}

	.words {
		position: absolute;
		left: var(--gut);
		top: 27%;
		width: min(25.5vw, 480px);
	}
	.first {
		opacity: var(--o0);
	}
	.opening {
		font-size: clamp(2.125rem, 3.7vw, 4.25rem);
		font-weight: 700;
		line-height: 1.2;
		letter-spacing: -0.035em;
	}
	.opening span span {
		display: block;
	}
	.opening .small {
		display: none;
	}
	.hint {
		margin-top: 22px;
		font-size: 1.0625rem;
		font-weight: 500;
		line-height: 1.6;
	}
	.line {
		position: absolute;
		left: 0;
		top: 0;
		/* Less wide than the opening line: while the wall is wrapped the scaffold stands a little
		   wider than the building, and the sentence keeps clear of its poles. */
		width: min(22vw, 420px);
		max-width: 100%;
		opacity: var(--o);
		font-size: clamp(1.25rem, 1.95vw, 2.25rem);
		font-weight: 600;
		line-height: 1.5;
		letter-spacing: -0.02em;
	}
	/* A word is dim until the film reaches it. */
	.line span {
		opacity: calc(0.4 + 0.6 * clamp(0, var(--f) * var(--n) - var(--j), 1));
	}

	/* The lower edge: the film's chapters, which are the fields of the course. The band is the top
	   of the section below, so when the film lets go the cards rise under their own names. */
	.chapters {
		position: relative;
		background: var(--night);
		padding: 0 var(--gut);
	}
	.rail {
		height: 2px;
		background: var(--hair-night);
	}
	.rail span {
		display: block;
		height: 100%;
		background: var(--lamp);
		transform-origin: 0 50%;
		transform: scaleX(var(--fill));
	}
	.chapters ol {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		column-gap: 24px;
	}
	.chapters a {
		display: block;
		padding: 22px 0 24px;
		font-size: 1.0625rem;
		font-weight: 600;
		line-height: 1.4;
		letter-spacing: -0.01em;
		color: var(--mist);
		transition: color 0.25s;
	}
	.chapters .past a {
		color: rgb(243 245 247 / 0.82);
	}
	.chapters .here a {
		color: var(--lamp);
	}
	.chapters.over a {
		color: var(--snow);
	}
	.chapters a:hover {
		color: var(--snow);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
	}

	/* A screen held upright: the film's tall cut. The words stand in the sky above the building,
	   and the lower edge names the chapter the film is in. */
	@media (max-aspect-ratio: 1/1) {
		.poster img {
			object-position: 50% 66%;
		}
		.shade {
			background: linear-gradient(to bottom, rgb(9 16 27 / 0.66), rgb(9 16 27 / 0.46) 26%, rgb(9 16 27 / 0) 50%);
		}
		.words {
			top: calc(var(--head) + 5.5svh);
			right: var(--gut);
			width: auto;
			max-width: 30rem;
		}
		.line {
			width: 100%;
		}
	}
	@media (max-width: 899.98px) {
		.opening {
			font-size: clamp(1.875rem, 8.4vw, 2.75rem);
		}
		.opening .wide {
			display: none;
		}
		.opening .small {
			display: block;
		}
		.hint {
			margin-top: 14px;
			font-size: 0.9375rem;
		}
		.line {
			font-size: clamp(1.1875rem, 5.4vw, 1.5rem);
		}
		.chapters ol {
			display: block;
		}
		.chapters li {
			display: none;
		}
		.chapters li.here {
			display: block;
		}
		.chapters a {
			padding: 14px 0 18px;
			font-size: 1rem;
		}
		/* Five marks on the line, one for each chapter. */
		.rail {
			position: relative;
		}
		.rail::after {
			content: '';
			position: absolute;
			inset: 0;
			background: linear-gradient(to right, transparent calc(100% - 4px), var(--night) 0) 0 0 / 20% 100%;
		}
	}
	/* A landscape screen squarer than 16:10 crops the sides of the picture, and the building stands
	   further left: the sentence takes a slimmer column. */
	@media (min-aspect-ratio: 1/1) and (max-aspect-ratio: 159/100) {
		.line {
			width: min(17.5vw, 100%);
		}
	}
	/* A wide screen that is short of sky beside the building (a small landscape): smaller words. */
	@media (min-aspect-ratio: 1/1) and (max-width: 1099.98px) {
		.words {
			width: min(27vw, 300px);
		}
	}

	/* Less motion: the stills and the sentences, one under another. */
	.plain {
		background: var(--night);
	}
	.plain .first {
		position: relative;
		height: 100svh;
		opacity: 1;
		overflow: hidden;
	}
	.plain .first picture,
	.plain .first img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 42% 50%;
	}
	.scenes {
		display: grid;
		gap: clamp(40px, 7vw, 96px);
		padding: clamp(48px, 8vw, 112px) var(--gut);
	}
	.scenes li {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
		gap: clamp(20px, 4vw, 56px);
		align-items: end;
	}
	.scenes img {
		width: 100%;
		aspect-ratio: 16 / 9;
		object-fit: cover;
	}
	.scenes h2 {
		font-size: clamp(1.5rem, 2.3vw, 2.125rem);
		font-weight: 700;
		line-height: 1.3;
		letter-spacing: -0.03em;
	}
	.scenes p {
		margin-top: 12px;
		font-size: 1.0625rem;
		line-height: 1.7;
		color: rgb(243 245 247 / 0.86);
	}
	@media (max-aspect-ratio: 1/1) {
		.plain .first img {
			object-position: 50% 66%;
		}
		.scenes li {
			grid-template-columns: minmax(0, 1fr);
			align-items: start;
		}
		.scenes img {
			aspect-ratio: 4 / 5;
			object-position: 50% 78%;
		}
	}
</style>
