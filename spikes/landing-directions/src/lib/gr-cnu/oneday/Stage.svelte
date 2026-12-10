<script lang="ts">
	// The day. The stage is pinned while the page scrolls the length of the day under it. The camera
	// does not move: one street seen from one place, from a winter dawn to a summer night. The scroll
	// is the clock — time passes in the runs between the moments, and at each moment the picture leans
	// in on the place where that hour's problem shows itself. The page around the picture takes the
	// colour of the hour. At the end every window goes dark and the closing words come.
	import { onMount } from 'svelte';
	import Lines from './Lines.svelte';
	import { CLOCK, OPENING, REVEAL, SCENES, SITE, clockText } from './copy.js';
	import { LARGE, SMALL, poster } from './media.js';
	import { reel as makeReel, type Reel } from './reel.js';
	import { END, MORNING, PAINT, REST, RUNS, colours, mixPaint, moment, restStart, smooth, words, type Words } from './timeline.js';

	let { onfail }: { onfail: () => void } = $props();

	let root = $state<HTMLElement>();
	let pin = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	let ready = $state(false);
	/** the anchors of the hours stand only where the day can play (without scripts the still day has them) */
	let live = $state(false);
	let small = $state(false);
	let clock = $state(clockText(CLOCK[0][0], CLOCK[0][1]));
	let w = $state<Words>(words(0));
	/** the clock leaves as the stage starts to go up, before it reaches the header */
	let tick = $state(1);

	/** Where each hour stands in the day, for the links from the day band below the stage. */
	const marks = SCENES.map((_, k) => (k === 0 ? 0.7 : restStart(k) + REST * 0.55));

	const show = (o: number) => `opacity:${o.toFixed(3)};transform:translateY(${((1 - o) * 10).toFixed(1)}px)`;

	onMount(() => {
		if (!root || !pin || !canvas) return;
		const stage = root;
		const screen = pin;
		const page = stage.closest<HTMLElement>('.od');
		const html = document.documentElement;
		const was = html.style.background;

		// the large cut when the picture is wide on screen, the small one otherwise
		const box = canvas.getBoundingClientRect();
		const cut = box.width * Math.min(2, devicePixelRatio || 1) > 800 ? LARGE : SMALL;
		small = cut === SMALL;

		let broken = false;
		const fail = () => {
			if (broken) return;
			broken = true;
			onfail();
		};
		live = true;
		const r: Reel = makeReel(canvas, cut, (on) => (ready = on), fail);

		let target = 0;
		let now = -1;
		let raf = 0;
		let last = '';

		const measure = () => {
			const unit = screen.offsetHeight || innerHeight;
			target = -stage.getBoundingClientRect().top / unit;
		};

		const apply = (u: number) => {
			const m = moment(Math.min(Math.max(u, 0), END));
			r.draw(m.f, m.view, m.dim);
			const p = u > END ? mixPaint(PAINT[RUNS], MORNING, smooth(END + 0.2, END + 0.85, u)) : m.paint;
			const c = colours(p);
			const key = c.ground + c.ink;
			if (key !== last && page) {
				last = key;
				page.style.setProperty('--ground', c.ground);
				page.style.setProperty('--ink', c.ink);
				page.style.setProperty('--ink-2', c.ink2);
				page.style.setProperty('--ink-3', c.ink3);
				page.style.setProperty('--rule', c.rule);
				html.style.background = c.ground;
			}
			const t = clockText(m.month, m.minutes);
			if (t !== clock) clock = t;
			w = words(u);
			tick = 1 - smooth(END - 0.04, END + 0.02, u);
		};

		const step = () => {
			raf = 0;
			const d = target - now;
			now = Math.abs(d) < 0.0006 ? target : now + d / 5;
			apply(now);
			if (now !== target) raf = requestAnimationFrame(step);
		};
		const kick = () => {
			measure();
			if (!raf) raf = requestAnimationFrame(step);
		};

		let filled = false;
		const fill = () => {
			if (filled) return;
			filled = true;
			r.fill();
		};
		const onscroll = () => {
			kick();
			fill();
		};

		measure();
		now = target;
		r.fit();
		apply(now);
		r.open();
		if (target > 0.2) fill();
		// the rest of the day is fetched once the reader starts down the page, or after a long rest
		const later = setTimeout(fill, 8000);
		// nothing at all after a long wait: the day is told in stills instead
		const watch = setTimeout(() => {
			if (!r.ready) fail();
		}, 12000);

		const ro = new ResizeObserver(() => {
			r.fit();
			kick();
		});
		ro.observe(canvas);
		addEventListener('scroll', onscroll, { passive: true });
		addEventListener('resize', kick);

		return () => {
			clearTimeout(later);
			clearTimeout(watch);
			if (raf) cancelAnimationFrame(raf);
			ro.disconnect();
			removeEventListener('scroll', onscroll);
			removeEventListener('resize', kick);
			r.stop();
			html.style.background = was;
		};
	});
</script>

<section class="stage" bind:this={root} style="--len:{END + 1}" aria-label="한 동네의 하루">
	{#if live}
		{#each marks as at, k (k)}
			<span class="mark" id="hour-{k + 1}" style="top:calc({at} * 100svh)"></span>
		{/each}
	{/if}
	<div class="pin" bind:this={pin}>
		<div class="frame">
			<img class="poster" class:gone={ready} src={poster(small ? SMALL : LARGE)} alt="" width="640" height="800" />
			<canvas bind:this={canvas} class:on={ready} aria-hidden="true"></canvas>
		</div>
		<div class="text">
			<p class="clock" style="opacity:{tick.toFixed(3)}">{clock}</p>
			<div class="words">
				<div class="block opening" style={show(w.opening)}>
					<h1 class="hero"><Lines lines={OPENING.title} /></h1>
					<p class="lead"><Lines lines={OPENING.lead} /></p>
				</div>
				{#each SCENES as s, k (s.name)}
					<div class="block" style={show(w.scene[k])}>
						<p class="name">{s.name}</p>
						<h2 class="scene"><Lines lines={s.title} /></h2>
						<p class="line">{s.line}</p>
					</div>
				{/each}
				<div class="block reveal" style={show(w.reveal)}>
					<h2 class="closing"><Lines lines={REVEAL.title} /></h2>
					<p class="mark-name">{SITE.name}</p>
					<p class="house">{SITE.house}</p>
				</div>
			</div>
		</div>
	</div>
</section>

<style>
	.stage {
		position: relative;
		height: calc(var(--len) * 100svh);
	}
	.mark {
		position: absolute;
		left: 0;
		width: 1px;
		height: 1px;
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100svh;
		box-sizing: border-box;
		padding: calc(var(--head) + 16px) var(--pad) 24px;
		display: grid;
		/* the picture on the right, as tall as the screen allows; the words on the ground to its left */
		--gap: clamp(32px, 5vw, 96px);
		--col: 340px;
		--fh: min(calc(100svh - var(--head) - 40px), calc((100vw - 2 * var(--pad) - var(--col) - var(--gap)) * 1.25));
		grid-template-columns: 1fr calc(var(--fh) * 0.8);
		grid-template-areas: 'text frame';
		column-gap: var(--gap);
		align-items: center;
		overflow: hidden;
	}
	.frame {
		grid-area: frame;
		position: relative;
		width: calc(var(--fh) * 0.8);
		height: var(--fh);
		background: rgb(0 0 0 / 0.18);
	}
	.frame img,
	.frame canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.poster {
		object-fit: cover;
		transition: opacity 400ms ease;
	}
	.poster.gone {
		opacity: 0;
	}
	canvas {
		opacity: 0;
		transition: opacity 400ms ease;
	}
	canvas.on {
		opacity: 1;
	}
	.text {
		grid-area: text;
		height: var(--fh);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		max-width: 620px;
		min-width: 0;
	}
	.clock {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		font-variant-numeric: tabular-nums;
		letter-spacing: 0.02em;
		color: var(--ink-2);
	}
	.words {
		display: grid;
		align-items: end;
	}
	.block {
		grid-area: 1 / 1;
		will-change: opacity, transform;
	}
	.hero {
		font-size: var(--fs-hero);
	}
	.lead {
		margin-top: 20px;
		color: var(--ink-2);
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

	/* a screen standing upright: the picture on top, the words under it */
	@media (orientation: portrait) {
		.pin {
			--fh: min(calc((100vw - 2 * var(--pad)) * 1.25), calc(100svh - var(--head) - 300px));
			grid-template-columns: calc(var(--fh) * 0.8);
			grid-template-rows: var(--fh) 1fr;
			grid-template-areas: 'frame' 'text';
			justify-content: center;
			align-items: start;
			row-gap: 20px;
			padding-top: calc(var(--head) + 12px);
		}
		.text {
			height: auto;
			justify-content: flex-start;
			gap: 14px;
			max-width: none;
		}
		.words {
			align-items: start;
		}
		.lead {
			margin-top: 14px;
		}
		.name {
			margin-bottom: 8px;
		}
		.line {
			margin-top: 12px;
		}
		.mark-name {
			margin-top: 18px;
		}
	}
	@media (orientation: portrait) and (max-width: 520px) {
		.pin {
			--fh: min(calc((100vw - 2 * var(--pad)) * 1.25), calc(100svh - var(--head) - 290px));
			grid-template-columns: calc(100vw - 2 * var(--pad));
		}
		.frame {
			justify-self: center;
		}
	}
	/* low and wide: the two side by side again, close together */
	@media (orientation: landscape) and (max-height: 520px) {
		.pin {
			--gap: 24px;
			--col: 260px;
			--fh: calc(100svh - var(--head) - 20px);
			padding: calc(var(--head) + 8px) var(--pad) 12px;
		}
		.lead {
			margin-top: 10px;
		}
		.name {
			margin-bottom: 6px;
		}
		.line {
			margin-top: 8px;
		}
		.mark-name {
			margin-top: 12px;
			font-size: 15px;
		}
	}
</style>
