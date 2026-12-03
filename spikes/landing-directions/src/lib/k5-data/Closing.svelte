<script lang="ts">
	// The closing poster (Lusion's rounded frame + screen-wide type, on the amber inversion). Inside
	// the frame the stage's process replays in miniature: measurements → signals → distribution →
	// forecast → network → calm curve. Below: a direct join line and the index footer.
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
			set = layoutsFor(w < 600 ? 700 : 1400, w, h);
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
				const r = 1.1 * c(4) * kz;
				g.fillRect(x - r, y - r, r * 2, r * 2);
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

<section class="closing" id="join" bind:this={section} aria-labelledby="k5-join-title">
	<p class="mark"><span class="dot" aria-hidden="true"></span>{join.en} · Prospective students and collaborators</p>

	<div class="frame" style:--q={qq}>
		<canvas bind:this={canvas} aria-hidden="true"></canvas>
		<p class="frame-cap" aria-hidden="true"><span class="live"></span>{phase}</p>
		<p class="frame-note">Data → decision, on repeat · illustrative</p>
	</div>

	<h2 id="k5-join-title" class="giant" style:--q={qq}>
		<span>{join.en}</span> <span>{lab.name}</span>
	</h2>

	<div class="contact">
		<p>Come and work with data, buildings and energy.</p>
		<p class="ph">Contact details <span class="tag">Placeholder</span></p>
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
		padding: 120px var(--k5-gutter) 56px;
		background: var(--k5-amber);
		color: var(--k5-ink);
		overflow: hidden;
	}
	.mark {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 0 0 40px;
		font: 600 12px/1.2 var(--k5-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--k5-ink);
	}
	.frame {
		position: relative;
		width: min(100%, 1240px);
		margin: 0 auto;
		aspect-ratio: 2.3 / 1;
		border-radius: 32px;
		overflow: hidden;
		background: var(--k5-ink);
		transform: translateY(calc((1 - var(--q)) * 140px)) scale(calc(0.86 + var(--q) * 0.14));
		transform-origin: 50% 0;
	}
	.frame canvas {
		display: block;
		width: 100%;
		height: 100%;
	}
	.frame-cap,
	.frame-note {
		position: absolute;
		margin: 0;
		font: 500 11px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--k5-chalk);
	}
	.frame-cap {
		left: 24px;
		top: 22px;
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.live {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--k5-amber);
	}
	.frame-note {
		right: 24px;
		bottom: 22px;
		color: var(--k5-mute);
	}
	.giant {
		margin: 28px 0 0;
		font: 800 clamp(72px, 19.5vw, 340px) / 0.8 var(--k5-sans);
		font-stretch: 75%;
		letter-spacing: -0.045em;
		white-space: nowrap;
		text-align: center;
		transform: translateY(calc((1 - var(--q)) * -60px));
	}
	.contact {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 24px;
		margin-top: 56px;
		padding-bottom: 14px;
		border-bottom: 4px solid var(--k5-ink);
		font: 500 clamp(22px, 2.6vw, 44px) / 1.05 var(--k5-sans);
		letter-spacing: -0.015em;
	}
	.contact p {
		margin: 0;
	}
	.ph {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.tag {
		display: inline-block;
		padding: 4px 9px;
		border: 1px dashed currentColor;
		border-radius: 999px;
		font: 600 10px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		vertical-align: middle;
	}
	.index {
		display: grid;
		grid-template-columns: 1.1fr 1fr 1fr;
		gap: 40px;
		margin-top: 48px;
		font: 500 12px/1.7 var(--k5-mono);
		letter-spacing: 0.04em;
	}
	.index p {
		margin: 0;
	}
	.wm {
		font: 800 30px/1 var(--k5-sans);
		font-stretch: 80%;
		letter-spacing: -0.03em;
		margin-bottom: 12px !important;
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
		text-transform: uppercase;
		scroll-margin-top: 100px;
	}
	li a span {
		margin-right: 8px;
		opacity: 0.6;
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
	}
	a:focus-visible {
		outline: 2px solid var(--k5-ink);
		outline-offset: 3px;
	}
	.util {
		display: grid;
		gap: 4px;
		align-content: start;
	}
	.lang {
		margin-bottom: 8px;
	}
	.top {
		margin-top: 12px;
		text-transform: uppercase;
	}

	@media (max-width: 900px) {
		.closing {
			padding: 90px var(--k5-gutter) 70px;
		}
		.frame {
			aspect-ratio: 4 / 5;
			border-radius: 24px;
		}
		.giant {
			white-space: normal;
			text-align: left;
			font-size: clamp(64px, 27vw, 140px);
		}
		.giant span {
			display: block;
		}
		.contact {
			flex-direction: column;
			align-items: flex-start;
		}
		.index {
			grid-template-columns: 1fr;
		}
	}
</style>
