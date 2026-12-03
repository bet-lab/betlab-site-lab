<script lang="ts">
	// Recent papers on the light paper ground. Each paper is a plate that lies back in perspective
	// and stands up flat as it reaches reading height (Rerun's plates, one at a time). The left
	// column holds a small dark instrument panel: the same dots as the stage, re-forming into the
	// shape of the topic of the paper you are reading.
	import { onMount } from 'svelte';
	import { papers, topics, type TopicId } from '#lib/content.js';
	import TopicGlyph from './TopicGlyph.svelte';
	import { fitted, layoutsFor, seedsFor } from './draw2d.js';
	import { STEP_LAYOUT, type LayoutSet } from './layouts.js';
	import { dotStyle, type Style } from './palette.js';

	let { mode = 'motion' }: { mode?: 'motion' | 'static' } = $props();

	let list: HTMLElement | undefined = $state();
	let panel: HTMLCanvasElement | undefined = $state();
	let t: number[] = $state(papers.map(() => 1));
	let active = $state(0);

	const topicName = (id: string) => topics.find((x) => x.id === id)?.en ?? id;
	const stepOf: Record<TopicId, number> = { probabilistic: 3, ml: 4, network: 5, exergy: 6 };
	const activeTopic = $derived(papers[active].topic);

	onMount(() => {
		const rq = matchMedia('(prefers-reduced-motion: reduce)');
		let raf = 0,
			anim = 0;
		let set: LayoutSet | null = null;
		let w = 0,
			h = 0;
		const pos = new Map<number, Float32Array>();
		const sty = new Map<number, Style[]>();
		let from = stepOf[papers[0].topic],
			to = from,
			t0 = 0;
		const g = panel?.getContext('2d') ?? null;

		const size = () => {
			if (!panel || !g) return;
			w = panel.clientWidth;
			h = panel.clientHeight;
			if (!w || !h) return;
			const dpr = Math.min(devicePixelRatio || 1, 2);
			panel.width = Math.round(w * dpr);
			panel.height = Math.round(h * dpr);
			g.setTransform(dpr, 0, 0, dpr, 0, 0);
			set = layoutsFor(1300, w * 1.4, h);
			pos.clear();
			sty.clear();
			const seeds = seedsFor(set.N);
			for (const s of [3, 4, 5, 6]) {
				pos.set(s, fitted(set, STEP_LAYOUT[s], w, h, 22));
				const a = set.layouts[STEP_LAYOUT[s]];
				sty.set(
					s,
					Array.from({ length: set.N }, (_, i) => dotStyle(s, a[i * 4 + 3], seeds[i]))
				);
			}
		};
		const draw = (now: number) => {
			anim = 0;
			if (!g || !set) return;
			const A = pos.get(from)!,
				B = pos.get(to)!;
			const SA = sty.get(from)!,
				SB = sty.get(to)!;
			const f = rq.matches || mode === 'static' ? 1 : Math.min(1, (now - t0) / 1100);
			g.clearRect(0, 0, w, h);
			for (let i = 0; i < set.N; i++) {
				const d = ((i * 0.618) % 1) * 0.35;
				let e = Math.min(1, Math.max(0, (f - d) / 0.65));
				e = e * e * (3 - 2 * e);
				const o = i * 3;
				const arc = Math.sin(Math.PI * e) * 18 * (((i * 0.37) % 1) - 0.5);
				const x = A[o] + (B[o] - A[o]) * e + arc;
				const y = A[o + 1] + (B[o + 1] - A[o + 1]) * e - arc * 0.4;
				const c = (j: number) => SA[i][j] + (SB[i][j] - SA[i][j]) * e;
				g.fillStyle = `rgba(${(c(0) * 255) | 0},${(c(1) * 255) | 0},${(c(2) * 255) | 0},${c(3).toFixed(2)})`;
				const r = 0.75 * c(4) * (A[o + 2] + (B[o + 2] - A[o + 2]) * e);
				g.beginPath();
				g.arc(x, y, r, 0, Math.PI * 2);
				g.fill();
			}
			if (f < 1) anim = requestAnimationFrame(draw);
		};
		const go = (step: number) => {
			if (step === to) return;
			from = to;
			to = step;
			t0 = performance.now();
			cancelAnimationFrame(anim);
			anim = requestAnimationFrame(draw);
		};

		const update = () => {
			raf = 0;
			if (!list) return;
			const vh = innerHeight;
			let best = 0,
				bestD = Infinity;
			t = Array.from(list.children).map((el, i) => {
				const r = (el as HTMLElement).getBoundingClientRect();
				const dist = Math.abs(r.top + r.height / 2 - vh * 0.45);
				if (dist < bestD) {
					bestD = dist;
					best = i;
				}
				const v = Math.min(1, Math.max(0, (vh * 1.02 - r.top) / (vh * 0.36)));
				return v * v * (3 - 2 * v);
			});
			active = best;
			go(stepOf[papers[best].topic]);
		};
		const on = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		const onResize = () => {
			size();
			draw(performance.now() + 1e6);
			on();
		};
		document.fonts.ready.then(() => {
			size();
			draw(performance.now() + 1e6);
		});
		update();
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', onResize);
		return () => {
			cancelAnimationFrame(raf);
			cancelAnimationFrame(anim);
			removeEventListener('scroll', on);
			removeEventListener('resize', onResize);
		};
	});

	const tv = (i: number) => (mode === 'static' ? 1 : t[i]);
</script>

<section class="papers" id="publications" aria-labelledby="k5-pub-title">
	<div class="side">
		<p class="mark"><span class="n">10</span><span class="rule" aria-hidden="true"></span>Recent papers</p>
		<h2 id="k5-pub-title">What the data turned into.</h2>
		<p class="lede">Recent journal papers. The panel redraws the dots as the topic of the paper you are reading.</p>
		<figure class="panel">
			<canvas bind:this={panel} aria-hidden="true"></canvas>
			<figcaption>
				<span class="live" aria-hidden="true"></span><span>{topicName(activeTopic)}</span>
				<span class="ill">Illustrative</span>
			</figcaption>
		</figure>
		<ul class="key" aria-label="Topic key">
			{#each topics as tp (tp.id)}
				<li class:on={tp.id === activeTopic}><TopicGlyph topic={tp.id} size={36} /><span>{tp.en}</span></li>
			{/each}
		</ul>
	</div>

	<ol class="list" bind:this={list}>
		{#each papers as p, i (p.title)}
			<li class="plate" class:on={i === active} style:--t={tv(i)}>
				<span class="year">{p.year}</span>
				<div class="body">
					<h3>{p.title}</h3>
					<p class="venue">{p.venue}</p>
					{#if p.doi}
						<a class="doi" href="https://doi.org/{p.doi}">doi.org/{p.doi} ↗</a>
					{/if}
				</div>
				<div class="topic">
					<TopicGlyph topic={p.topic} size={52} />
					<span>{topicName(p.topic)}</span>
				</div>
			</li>
		{/each}
	</ol>
</section>

<style>
	.papers {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.45fr);
		gap: 72px;
		padding: 120px var(--k5-gutter) 130px;
		background: var(--k5-paper);
		color: var(--k5-ink);
	}
	.side {
		position: sticky;
		top: 96px;
		align-self: start;
	}
	.mark {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 20px;
		font: 400 11px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: #55554e;
	}
	.mark .n {
		color: var(--k5-ink);
	}
	.mark .rule {
		width: 32px;
		height: 1px;
		background: rgba(13, 15, 16, 0.3);
	}
	h2 {
		margin: 0;
		font: 400 clamp(30px, 3.3vw, 48px) / 1.1 var(--k5-sans);
		letter-spacing: -0.02em;
	}
	.lede {
		margin: 16px 0 24px;
		max-width: 36ch;
		font: 400 15px/1.55 var(--k5-sans);
		color: #46463f;
	}
	.panel {
		margin: 0;
		background: var(--k5-ink);
		border-radius: 10px;
		overflow: hidden;
	}
	.panel canvas {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
	}
	figcaption {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 10px 14px;
		border-top: 1px solid var(--k5-rule);
		font: 400 10.5px/1.3 var(--k5-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--k5-chalk);
	}
	.live {
		flex: none;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--k5-amber);
	}
	.ill {
		margin-left: auto;
		color: var(--k5-mute);
	}
	.key {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 4px 16px;
		margin: 18px 0 0;
		padding: 0;
		list-style: none;
	}
	.key li {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 6px 0;
		border-top: 1px solid rgba(13, 15, 16, 0.12);
		font: 400 12.5px/1.3 var(--k5-sans);
		color: #55554e;
		transition: color 0.3s;
	}
	.key li.on {
		color: var(--k5-ink);
		border-top-color: var(--k5-ink);
	}

	.list {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 12px;
		perspective: 1600px;
	}
	.plate {
		display: grid;
		grid-template-columns: 80px minmax(0, 1fr) 140px;
		gap: 28px;
		align-items: start;
		padding: 22px 24px;
		background: rgba(247, 245, 239, 0.7);
		border: 1px solid rgba(13, 15, 16, 0.12);
		border-radius: 10px;
		box-shadow: 0 calc((1 - var(--t)) * 40px + 1px) calc((1 - var(--t)) * 50px + 4px) -12px rgba(13, 15, 16, 0.16);
		transform-origin: 50% 100%;
		transform: rotateX(calc((1 - var(--t)) * 62deg)) translateY(calc((1 - var(--t)) * 40px));
		opacity: calc(0.2 + var(--t) * 0.8);
		transition:
			background 0.3s,
			border-color 0.3s;
	}
	.plate.on {
		background: #fbfaf6;
		border-color: rgba(13, 15, 16, 0.32);
	}
	.year {
		font: 300 34px/1 var(--k5-sans);
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}
	h3 {
		margin: 0;
		font: 400 clamp(17px, 1.3vw, 20px) / 1.35 var(--k5-sans);
		letter-spacing: -0.005em;
		text-wrap: pretty;
	}
	.venue {
		margin: 10px 0 0;
		font: 400 11.5px/1.4 var(--k5-mono);
		letter-spacing: 0.02em;
		color: #4a4a44;
	}
	.doi {
		display: inline-block;
		margin-top: 6px;
		font: 400 11.5px/1.4 var(--k5-mono);
		color: #8a2a0c;
		text-underline-offset: 3px;
	}
	.doi:focus-visible {
		outline: 2px solid var(--k5-ink);
		outline-offset: 3px;
	}
	.topic {
		display: grid;
		gap: 8px;
		justify-items: start;
		font: 400 10px/1.4 var(--k5-mono);
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: #4a4a44;
	}

	@media (max-width: 900px) {
		.papers {
			grid-template-columns: 1fr;
			gap: 40px;
			padding: 100px var(--k5-gutter) 110px;
		}
		.side {
			position: static;
		}
		.panel canvas {
			aspect-ratio: 21 / 9;
		}
		.plate {
			grid-template-columns: 1fr;
			gap: 12px;
			padding: 20px;
		}
		.year {
			font-size: 28px;
		}
		.topic {
			grid-auto-flow: column;
			align-items: center;
			justify-content: start;
		}
	}
</style>
