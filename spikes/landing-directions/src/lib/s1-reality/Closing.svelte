<script lang="ts">
	// Join and footer. The opening's flow comes back on the dark ground: dots stream in from the
	// left along braided threads and gather at the Join button. Canvas 2D, runs only while visible.
	import { onMount } from 'svelte';
	import { join, lab, nav } from '#lib/content.js';
	import { gauss, lerp, rng, sstep } from './geom.js';

	let { reduced: reducedProp }: { reduced: boolean } = $props();
	let section: HTMLElement;
	let canvas: HTMLCanvasElement;
	let button: HTMLAnchorElement;

	const credits = [
		'City: K. Trolle, CC BY 4.0, modified',
		'Pipes: J. Buchanan, Pexels',
		'Facade: M. Reding, Pexels',
		'Control desk: D. Ponomarev, Pexels',
		'Cooling towers: K. Miller, Pexels'
	];

	onMount(() => {
		// children mount before the page reads the media query, so check it here as well
		const reduced = reducedProp || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		let w = 0;
		let h = 0;
		let tx = 0;
		let ty = 0;
		const LANES = 7;
		type Dot = { lane: number; s: number; v: number; off: number; size: number; c: string; a: number };
		let dots: Dot[] = [];
		const palette = ['#e0a25e', '#f5f1e8', '#9fb6c9', '#c9874a', '#f0d9b5'];
		const setup = () => {
			const r = section.getBoundingClientRect();
			const b = button.getBoundingClientRect();
			w = r.width;
			h = canvas.getBoundingClientRect().height;
			tx = b.left - r.left + b.width / 2;
			ty = b.top - r.top + b.height / 2;
			if (w < 760) {
				// phones: the text fills the lower half, so the flow gathers above it
				tx = w * 0.94;
				ty = h * 0.3;
			}
			const dpr = Math.min(2, window.devicePixelRatio || 1);
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			const rand = rng(99);
			const n = w < 700 ? 520 : 1100;
			dots = Array.from({ length: n }, () => {
				const big = rand() < 0.3;
				return {
					lane: Math.floor(rand() * LANES),
					s: rand(),
					v: 0.035 + rand() * 0.05,
					off: gauss(rand) * (big ? 0.08 : 0.5),
					size: big ? 2.4 + rand() * 1.8 : 1.1 + rand() * 0.9,
					c: palette[Math.floor(rand() * palette.length)],
					a: big ? 0.95 : 0.5
				};
			});
		};
		const point = (lane: number, s: number, off: number) => {
			const l = lane / (LANES - 1) - 0.5;
			const c = sstep(0.0, 0.95, s);
			const x0 = -w * 0.05;
			const x = lerp(x0, tx, s);
			const spread = lerp(h * 0.5, 2, c);
			const wave = Math.sin(s * 5 + lane) * spread * 0.18 * (1 - c);
			const y = lerp(h * 0.55, ty, c) + l * spread + wave + off * spread * 0.4;
			return { x, y };
		};
		const draw = (dt: number) => {
			ctx.clearRect(0, 0, w, h);
			// threads
			ctx.lineWidth = 0.8;
			for (let l = 0; l < LANES; l++) {
				ctx.strokeStyle = l === 3 ? 'rgba(245,241,232,0.42)' : 'rgba(245,241,232,0.12)';
				ctx.beginPath();
				for (let k = 0; k <= 80; k++) {
					const p = point(l, k / 80, 0);
					if (k) ctx.lineTo(p.x, p.y);
					else ctx.moveTo(p.x, p.y);
				}
				ctx.stroke();
			}
			for (const d of dots) {
				d.s += d.v * dt;
				if (d.s > 1) d.s -= 1;
				const p = point(d.lane, d.s, d.off);
				const fade = sstep(0, 0.06, d.s) * (1 - sstep(0.9, 1, d.s));
				ctx.globalAlpha = d.a * fade;
				ctx.fillStyle = d.c;
				ctx.beginPath();
				ctx.arc(p.x, p.y, d.size / 2, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.globalAlpha = 1;
		};
		setup();
		let raf = 0;
		let last = 0;
		let visible = false;
		const loop = (now: number) => {
			raf = 0;
			const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
			last = now;
			draw(dt);
			if (visible && !document.hidden) raf = requestAnimationFrame(loop);
		};
		const io = new IntersectionObserver((e) => {
			visible = e[0]?.isIntersecting ?? false;
			if (visible && !raf && !reduced) {
				last = 0;
				raf = requestAnimationFrame(loop);
			}
		});
		io.observe(canvas);
		if (reduced) draw(0);
		const onVis = () => {
			if (!document.hidden && visible && !raf && !reduced) {
				last = 0;
				raf = requestAnimationFrame(loop);
			}
		};
		let t = 0;
		const onResize = () => {
			clearTimeout(t);
			t = window.setTimeout(() => {
				setup();
				if (reduced) draw(0);
			}, 150);
		};
		document.addEventListener('visibilitychange', onVis);
		window.addEventListener('resize', onResize);
		return () => {
			io.disconnect();
			cancelAnimationFrame(raf);
			clearTimeout(t);
			document.removeEventListener('visibilitychange', onVis);
			window.removeEventListener('resize', onResize);
		};
	});
</script>

<section class="closing" aria-labelledby="s1-join" bind:this={section}>
	<canvas bind:this={canvas} aria-hidden="true"></canvas>
	<div class="wrap">
		<p class="eyebrow"><span>(09)</span> Join</p>
		<h2 id="s1-join">Bring a question about buildings, cities or energy.</h2>
		<p class="lede">
			Students and collaborators who enjoy data as much as buildings are welcome. Tell us what you would
			like to work on.
		</p>
		<a class="join" id="join" href="#join" bind:this={button}>{join.en}</a>
	</div>
	<footer class="foot">
		<div class="cols">
			<div>
				<p class="mark">{lab.name}</p>
				<p class="addr">
					{lab.fullName}<br />{lab.school}, {lab.university}<br />{lab.city}
				</p>
			</div>
			<nav aria-label="Footer">
				<ul>
					{#each nav as n (n.id)}
						<li><a href="#{n.id}">{n.en}</a></li>
					{/each}
				</ul>
			</nav>
			<div class="credits">
				<p class="k">Temporary stock</p>
				<ul>
					{#each credits as c (c)}
						<li>{c}</li>
					{/each}
				</ul>
			</div>
		</div>
		<!-- the menu's pages do not exist in the spike; these targets keep its fragment links valid -->
		<div class="anchors" aria-hidden="true">
			<span id="people"></span><span id="news"></span><span id="blog"></span><span id="en"></span><span
				id="ko"
			></span>
		</div>
	</footer>
</section>

<style>
	.closing {
		position: relative;
		background: #0b0e14;
		color: var(--cream);
		overflow: hidden;
	}
	canvas {
		position: absolute;
		left: 0;
		top: 0;
		width: 100%;
		height: 100svh;
		pointer-events: none;
	}
	.wrap {
		position: relative;
		max-width: 1296px;
		min-height: 100svh;
		box-sizing: border-box;
		margin: 0 auto;
		padding: 180px max(16px, 4vw) 120px;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		justify-content: center;
		text-align: right;
	}
	.eyebrow {
		margin: 0 0 24px;
		font: 400 12px/1.4 var(--mono);
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: rgba(245, 241, 232, 0.72);
	}
	.eyebrow span {
		color: #e0a25e;
		margin-right: 6px;
	}
	h2 {
		margin: 0;
		max-width: 17ch;
		font: 500 46px/1.06 var(--display);
		letter-spacing: -0.028em;
		text-wrap: balance;
	}
	.lede {
		margin: 24px 0 36px;
		max-width: 40ch;
		font: 400 17px/26px var(--display);
		color: rgba(245, 241, 232, 0.8);
	}
	.join {
		display: inline-flex;
		align-items: center;
		height: 44px;
		padding: 0 30px;
		border-radius: 22px;
		background:
			radial-gradient(50% 100% at 50% 100%, rgba(255, 255, 255, 0.6) 0%, rgba(255, 255, 255, 0) 100%),
			var(--cream);
		color: var(--ink);
		font: 500 16px/1 var(--display);
		text-decoration: none;
		box-shadow:
			0 0 0 6px rgba(224, 162, 94, 0.12),
			0 6px 30px rgba(224, 162, 94, 0.22);
	}
	.join:focus-visible {
		outline: 2px solid var(--cream);
		outline-offset: 4px;
	}
	.foot {
		position: relative;
		border-top: 1px solid rgba(245, 241, 232, 0.14);
		padding: 48px max(16px, 4vw) 72px;
	}
	.cols {
		max-width: 1296px;
		margin: 0 auto;
		display: grid;
		grid-template-columns: 1.2fr 1fr 1.2fr;
		gap: 40px;
	}
	.mark {
		margin: 0 0 12px;
		font: 500 24px/1 var(--display);
		letter-spacing: -0.04em;
	}
	.addr {
		margin: 0;
		font: 400 14px/22px var(--display);
		color: rgba(245, 241, 232, 0.72);
	}
	.foot ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.foot nav li a {
		display: inline-block;
		padding: 3px 0;
		font: 400 15px/24px var(--display);
		color: rgba(245, 241, 232, 0.86);
		text-decoration: none;
	}
	.foot nav li a:hover {
		color: var(--cream);
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	.foot nav a:focus-visible {
		outline: 2px solid var(--cream);
		outline-offset: 2px;
	}
	.credits .k {
		margin: 0 0 10px;
		font: 400 11px/1.4 var(--mono);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: #e0a25e;
	}
	.credits li {
		font: 400 12px/20px var(--mono);
		color: rgba(245, 241, 232, 0.66);
	}
	.anchors {
		height: 0;
		overflow: hidden;
	}
	@media (max-width: 760px) {
		.wrap {
			align-items: flex-start;
			text-align: left;
			justify-content: flex-end;
			padding-bottom: 96px;
		}
		h2 {
			font-size: 32px;
			line-height: 1.08;
		}
		.lede {
			font-size: 16px;
			line-height: 24px;
		}
		.cols {
			grid-template-columns: 1fr;
		}
	}
</style>
