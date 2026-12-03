<script lang="ts">
	// The closing scene (Lusion's framed object moving against the type, kept quiet): a mid-size
	// invitation beside a framed instrument where the stage's process replays in miniature —
	// measurements → signals → distribution → forecast → exergy → calm curve. Amber stays in the
	// dots and hairlines. Below: the index footer.
	import { onMount } from 'svelte';
	import { lab, nav, join } from '#lib/content.js';
	import { fitted, layoutsFor, seedsFor } from './draw2d.js';
	import { STEP_LAYOUT, type LayoutSet } from './layouts.js';
	import { dotStyle, type Style } from './palette.js';

	let { mode = 'motion' }: { mode?: 'motion' | 'static' } = $props();

	let section: HTMLElement | undefined = $state();
	let canvas: HTMLCanvasElement | undefined = $state();
	let q = $state(1);
	let phase = $state('Measure');

	const placeholders = new Set(['people', 'news', 'blog']);
	const cycle = [1, 2, 3, 4, 6, 7];
	const names = ['Measure', 'Align', 'Distribute', 'Predict', 'Qualify', 'Operate'];

	onMount(() => {
		const rq = matchMedia('(prefers-reduced-motion: reduce)');
		let raf = 0,
			loop = 0,
			running = false,
			visible = false;
		let set: LayoutSet | null = null;
		let w = 0,
			h = 0;
		let styles: Style[][] = [];
		let pos: Float32Array[] = [];
		const g = canvas?.getContext('2d') ?? null;

		const size = () => {
			if (!canvas || !g) return;
			w = canvas.clientWidth;
			h = canvas.clientHeight;
			const dpr = Math.min(devicePixelRatio || 1, 2);
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			g.setTransform(dpr, 0, 0, dpr, 0, 0);
			set = layoutsFor(w < 600 ? 900 : 1800, w, h);
			const seeds = seedsFor(set.N);
			pos = cycle.map((s) => fitted(set!, STEP_LAYOUT[s], w, h, w < 600 ? 28 : 56));
			styles = cycle.map((s) => {
				const a = set!.layouts[STEP_LAYOUT[s]];
				return Array.from({ length: set!.N }, (_, i) => dotStyle(s, a[i * 4 + 3], seeds[i]));
			});
		};

		const draw = (t: number) => {
			if (!g || !set) return;
			const hold = 1.7,
				move = 1.3,
				per = hold + move;
			const total = per * cycle.length;
			const tt = rq.matches ? per * (cycle.length - 1) : t % total;
			const k = Math.floor(tt / per);
			const f = Math.max(0, (tt - k * per - hold) / move);
			const k2 = (k + 1) % cycle.length;
			phase = names[f > 0.5 ? k2 : k];
			const A = pos[k];
			const B = pos[k2];
			const unit = Math.min(w, h) * 0.18;
			g.clearRect(0, 0, w, h);
			for (let i = 0; i < set.N; i++) {
				const d = ((i * 0.618) % 1) * 0.4;
				let e = Math.min(1, Math.max(0, (f - d) / 0.6));
				e = e * e * (3 - 2 * e);
				const o = i * 3;
				const burst = Math.sin(Math.PI * e) * unit;
				const x = A[o] + (B[o] - A[o]) * e + Math.cos(i * 2.39) * burst;
				const y = A[o + 1] + (B[o + 1] - A[o + 1]) * e + Math.sin(i * 2.39) * burst;
				const kz = A[o + 2] + (B[o + 2] - A[o + 2]) * e;
				const sa = styles[k][i],
					sb = styles[k2][i];
				const c = (j: number) => sa[j] + (sb[j] - sa[j]) * e;
				g.fillStyle = `rgba(${(c(0) * 255) | 0},${(c(1) * 255) | 0},${(c(2) * 255) | 0},${c(3).toFixed(2)})`;
				const r = 1.0 * c(4) * kz;
				g.beginPath();
				g.arc(x, y, r, 0, Math.PI * 2);
				g.fill();
			}
		};
		const frame = (now: number) => {
			raf = 0;
			draw(now / 1000);
			if (running) raf = requestAnimationFrame(frame);
		};
		const start = () => {
			if (running || !visible || document.hidden || rq.matches) {
				if (rq.matches) draw(0);
				return;
			}
			running = true;
			raf = requestAnimationFrame(frame);
		};
		const stop = () => {
			running = false;
			cancelAnimationFrame(raf);
		};
		const io = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			if (visible) start();
			else stop();
		});
		if (canvas) io.observe(canvas);

		const onScroll = () => {
			if (loop) return;
			loop = requestAnimationFrame(() => {
				loop = 0;
				if (!section) return;
				const r = section.getBoundingClientRect();
				const v = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.9)));
				q = v * v * (3 - 2 * v);
			});
		};
		const onResize = () => {
			size();
			if (!running) draw(0);
		};
		const onVis = () => (document.hidden ? stop() : start());
		size();
		draw(0);
		onScroll();
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onResize);
		document.addEventListener('visibilitychange', onVis);
		return () => {
			stop();
			cancelAnimationFrame(loop);
			io.disconnect();
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', onResize);
			document.removeEventListener('visibilitychange', onVis);
		};
	});

	const qq = $derived(mode === 'static' ? 1 : q);
</script>


<section class="closing" id="join" bind:this={section} aria-labelledby="k5-join-title" style:--q={qq}>
	<div class="grid">
		<div class="text">
			<p class="mark"><span class="n">11</span><span class="rule" aria-hidden="true"></span>{join.en}</p>
			<h2 id="k5-join-title">Work with us on data, buildings and energy.</h2>
			<p class="lede">For prospective students and collaborators. Contact details are a placeholder for now.</p>
			<p class="cta">
				<a href="#join">{join.en} {lab.name} <span aria-hidden="true">→</span></a>
				<span class="tag">Placeholder</span>
			</p>
		</div>

		<figure class="frame">
			<canvas bind:this={canvas} aria-hidden="true"></canvas>
			<figcaption>
				<span class="live" aria-hidden="true"></span><span>{phase}</span>
				<span class="ill">Data → decision, on repeat · illustrative</span>
			</figcaption>
		</figure>
	</div>

	<footer class="index">
		<div class="lab">
			<p class="wm">{lab.name}</p>
			<p>{lab.fullName}</p>
			<p>{lab.school}, {lab.university}</p>
			<p>{lab.city}</p>
			<p lang="ko">{lab.nameKo} · {lab.universityKo}</p>
		</div>
		<nav aria-label="Footer">
			<ol>
				{#each nav as item, i (item.id)}
					<li id={placeholders.has(item.id) ? item.id : undefined}>
						<a href="#{item.id}"><span>{String(i + 1).padStart(2, '0')}</span>{item.en}</a>
						{#if placeholders.has(item.id)}<span class="tag">Placeholder</span>{/if}
					</li>
				{/each}
			</ol>
		</nav>
		<div class="util">
			<div class="lang" role="group" aria-label="Language">
				<a href="#top" aria-current="true" lang="en">EN</a> / <a href="#ko" lang="ko" id="ko">KO</a>
			</div>
			<p>Graphics and numbers on this page are illustrative.</p>
			<p>Copy is a proposal, not a claim.</p>
			<a class="top" href="#top">Back to top ↑</a>
		</div>
	</footer>
</section>

<style>
	.closing {
		position: relative;
		padding: 140px var(--k5-gutter) 56px;
		background: var(--k5-ink);
		color: var(--k5-chalk);
		overflow: hidden;
		border-top: 1px solid var(--k5-rule);
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
		gap: 72px;
		align-items: center;
	}
	.text {
		transform: translateY(calc((1 - var(--q)) * 40px));
	}
	.mark {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 20px;
		font: 400 11px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--k5-mute);
	}
	.mark .n {
		color: var(--k5-chalk);
	}
	.mark .rule {
		width: 32px;
		height: 1px;
		background: var(--k5-rule-strong);
	}
	h2 {
		margin: 0;
		max-width: 16ch;
		font: 400 clamp(32px, 3.9vw, 56px) / 1.08 var(--k5-sans);
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.lede {
		margin: 20px 0 0;
		max-width: 38ch;
		font: 400 16px/1.55 var(--k5-sans);
		color: var(--k5-mute);
	}
	.cta {
		display: flex;
		align-items: center;
		gap: 14px;
		margin: 36px 0 0;
	}
	.cta a {
		padding-bottom: 6px;
		border-bottom: 1px solid var(--k5-amber);
		font: 400 20px/1 var(--k5-sans);
		color: var(--k5-chalk);
		text-decoration: none;
		transition: color 0.2s;
	}
	.cta a:hover {
		color: var(--k5-amber);
	}
	.tag {
		display: inline-block;
		padding: 4px 8px;
		border: 1px dashed var(--k5-rule-strong);
		border-radius: 999px;
		font: 400 10px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--k5-mute);
	}
	.frame {
		position: relative;
		margin: 0;
		border: 1px solid rgba(255, 176, 0, 0.28);
		border-radius: 12px;
		overflow: hidden;
		background: #0a0c0d;
		transform: translateY(calc((1 - var(--q)) * 120px)) scale(calc(0.9 + var(--q) * 0.1));
		transform-origin: 50% 0;
	}
	.frame canvas {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 10;
	}
	figcaption {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 12px 16px;
		border-top: 1px solid rgba(255, 176, 0, 0.18);
		font: 400 10.5px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}
	.live {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--k5-amber);
	}
	.ill {
		margin-left: auto;
		color: var(--k5-mute);
	}
	.index {
		display: grid;
		grid-template-columns: 1.1fr 1fr 1fr;
		gap: 40px;
		margin-top: 120px;
		padding-top: 28px;
		border-top: 1px solid var(--k5-rule);
		font: 400 11.5px/1.75 var(--k5-mono);
		letter-spacing: 0.04em;
		color: var(--k5-mute);
	}
	.index p {
		margin: 0;
	}
	.wm {
		margin-bottom: 12px !important;
		font: 500 22px/1 var(--k5-sans);
		letter-spacing: -0.01em;
		color: var(--k5-chalk);
	}
	ol {
		margin: 0;
		padding: 0;
		list-style: none;
		columns: 2;
		column-gap: 24px;
	}
	li {
		display: flex;
		align-items: center;
		gap: 8px;
		break-inside: avoid;
		padding: 3px 0;
		scroll-margin-top: 100px;
	}
	li a {
		color: var(--k5-chalk);
		font: 400 13.5px/1.5 var(--k5-sans);
	}
	li a span {
		margin-right: 10px;
		font: 400 10.5px/1 var(--k5-mono);
		color: var(--k5-mute);
	}
	a {
		color: inherit;
	}
	li a,
	.top,
	.lang a {
		text-decoration: none;
	}
	li a:hover,
	.top:hover,
	.lang a:hover {
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	a:focus-visible {
		outline: 2px solid var(--k5-amber);
		outline-offset: 3px;
	}
	.util {
		display: grid;
		gap: 4px;
		align-content: start;
	}
	.lang {
		margin-bottom: 8px;
		color: var(--k5-chalk);
	}
	.top {
		margin-top: 12px;
		color: var(--k5-chalk);
	}

	@media (max-width: 900px) {
		.closing {
			padding: 96px var(--k5-gutter) 70px;
		}
		.grid {
			grid-template-columns: 1fr;
			gap: 40px;
		}
		.frame canvas {
			aspect-ratio: 4 / 5;
		}
		.ill {
			display: none;
		}
		.index {
			grid-template-columns: 1fr;
			margin-top: 72px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.text,
		.frame {
			transform: none;
		}
	}
</style>
