<script lang="ts">
	// Recent papers as a dark chapter of plates grouped by the lens they came from. Desktop: the chapter pins and the
	// plates travel sideways, each turning flat as it reaches the middle (planes settling into place).
	// Phone and reduced motion: the plates stack vertically and nothing is pinned.
	import { onMount } from 'svelte';
	import { papers, topics, type TopicId } from '#lib/content.js';
	import { lenses, topicColor, palette } from './lenses.js';
	import LensGlyph from './LensGlyph.svelte';

	const order: TopicId[] = ['network', 'probabilistic', 'ml', 'exergy'];
	const sorted = order.flatMap((id) => papers.filter((p) => p.topic === id).sort((a, b) => b.year - a.year));
	const lensOf = (id: TopicId) => lenses.find((l) => l.id === id)!;
	const topicName = (id: TopicId) => topics.find((t) => t.id === id)!.en;
	const count = (id: TopicId) => papers.filter((p) => p.topic === id).length;
	const firstOf = new Set(order.map((id) => sorted.findIndex((p) => p.topic === id)));
	const years = papers.map((p) => p.year);
	const span = `${Math.min(...years)}–${Math.max(...years)}`;

	let sec: HTMLElement | undefined = $state();
	let viewport: HTMLElement | undefined = $state();
	let track: HTMLElement | undefined = $state();
	let plates: HTMLElement[] = $state([]);
	let pinned = $state(false);
	let extra = $state(0);
	let progress = $state(0);
	let activeTopic: TopicId = $state('network');

	onMount(() => {
		const rq = matchMedia('(prefers-reduced-motion: reduce)');
		let raf = 0;
		let overflow = 0;

		const measure = () => {
			pinned = !rq.matches && innerWidth >= 900;
			if (!pinned || !track || !viewport) {
				extra = 0;
				if (track) track.style.transform = '';
				plates.forEach((el) => el && (el.style.transform = ''));
				return;
			}
			overflow = Math.max(0, track.scrollWidth - viewport.clientWidth + 48);
			extra = overflow;
			update();
		};

		const update = () => {
			raf = 0;
			if (!sec || !track || !pinned) return;
			const r = sec.getBoundingClientRect();
			const total = r.height - innerHeight;
			const p = total > 0 ? Math.max(0, Math.min(1, -r.top / total)) : 0;
			progress = p;
			track.style.transform = `translate3d(${(-p * overflow).toFixed(1)}px,0,0)`;
			const vw = innerWidth;
			let best = Infinity;
			plates.forEach((el, i) => {
				if (!el) return;
				const b = el.getBoundingClientRect();
				const cx = b.left + b.width / 2;
				const rel = (cx - vw * 0.56) / vw;
				const k = Math.max(-1, Math.min(1, rel * 1.6));
				el.style.transform = `perspective(1400px) rotateY(${(-k * 32).toFixed(2)}deg) translateZ(${(-Math.abs(k) * 140).toFixed(1)}px)`;
				el.style.opacity = (1 - Math.abs(k) * 0.45).toFixed(3);
				const d = Math.abs(rel);
				if (d < best) {
					best = d;
					activeTopic = sorted[i].topic;
				}
			});
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};

		// Phone: plates settle from a tilt as they enter.
		const io = new IntersectionObserver(
			(es) => {
				for (const e of es) if (e.isIntersecting) e.target.classList.add('in');
			},
			{ rootMargin: '0px 0px -12% 0px' }
		);
		plates.forEach((el) => el && io.observe(el));

		measure();
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', measure);
		document.fonts?.ready.then(measure);
		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', measure);
		};
	});
</script>

<section class="papers" class:pinned id="publications" bind:this={sec} style:--extra="{extra}px" aria-labelledby="k1-papers-title">
	<div class="pin">
		<div class="head">
			<p class="kicker"><span class="sq" aria-hidden="true"></span><em>recent papers, {span}</em></p>
			<h2 id="k1-papers-title">What the four lenses have written.</h2>
			<ul class="key">
				{#each order as id (id)}
					<li class:on={pinned && activeTopic === id}>
						<span
							class="sw"
							style:background={id === 'exergy' ? `linear-gradient(90deg, ${palette.exHi}, ${palette.exLo})` : topicColor[id]}
						></span>
						<span class="kn">{lensOf(id).n}</span>
						<span class="kt">{topicName(id)}</span>
						<span class="kc">{count(id)}</span>
					</li>
				{/each}
			</ul>
		</div>
		<div class="viewport" bind:this={viewport}>
			<ol class="track" bind:this={track}>
				{#each sorted as p, i (p.title)}
					<li class="plate" class:first={firstOf.has(i)} bind:this={plates[i]} style:--c={topicColor[p.topic]}>
						<div class="glyph-panel">
							<LensGlyph topic={p.topic} uid={String(i)} />
							<span class="lens-name"><em>{lensOf(p.topic).label}</em></span>
						</div>
						<p class="meta"><span>{p.year}</span><span>{p.venue}</span></p>
						<h3>{p.title}</h3>
						{#if p.doi}
							<a class="doi" href="https://doi.org/{p.doi}">doi.org/{p.doi}<span aria-hidden="true"> ↗</span></a>
						{:else}
							<span class="doi none">DOI not listed here</span>
						{/if}
					</li>
				{/each}
			</ol>
		</div>
		<div class="progress" aria-hidden="true"><span style:transform="scaleX({progress})"></span></div>
	</div>
</section>

<style>
	.papers {
		position: relative;
		background: var(--ink);
		color: var(--paper);
		padding: 120px var(--gutter) 120px;
	}
	.papers.pinned {
		height: calc(100svh + var(--extra));
		padding: 0;
	}
	.pin {
		display: grid;
		grid-template-columns: 1fr;
		gap: 48px;
	}
	.pinned .pin {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		grid-template-columns: 360px minmax(0, 1fr);
		gap: 40px;
		align-items: start;
		padding: calc(64px + 8svh) 0 0 var(--gutter);
	}
	.kicker {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 18px;
		padding-top: 14px;
		border-top: 1px solid rgba(237, 240, 235, 0.25);
	}
	.kicker em {
		font: italic 300 20px/1.2 var(--serif);
	}
	.sq {
		width: 10px;
		height: 10px;
		background: var(--paper);
	}
	h2 {
		margin: 0;
		font: 400 clamp(36px, 3.6vw, 54px) / 1.02 var(--sans);
		letter-spacing: -0.04em;
	}
	.key {
		margin: 36px 0 0;
		padding: 0;
		list-style: none;
	}
	.key li {
		display: grid;
		grid-template-columns: 14px 26px 1fr auto;
		gap: 10px;
		align-items: center;
		padding: 10px 0;
		border-bottom: 1px solid rgba(237, 240, 235, 0.14);
		font: 400 14px/1.3 var(--sans);
		color: #b8c2c8;
		transition: color 0.3s;
	}
	.key li.on {
		color: var(--paper);
	}
	.key .sw {
		width: 12px;
		height: 12px;
	}
	.key .kn,
	.key .kc {
		font: 500 11px/1 var(--mono);
	}
	.viewport {
		min-width: 0;
	}
	.pinned .viewport {
		overflow: hidden;
		padding: 40px 0;
		margin: -40px 0;
	}
	.track {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
		gap: 16px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.pinned .track {
		display: flex;
		gap: 20px;
		width: max-content;
		will-change: transform;
	}
	.plate {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 0 0 22px;
		background: #182026;
		border: 1px solid rgba(237, 240, 235, 0.12);
		transform-origin: 50% 50%;
	}
	.pinned .plate {
		width: 330px;
		min-height: 470px;
		will-change: transform, opacity;
	}
	.plate.first {
		margin-left: 0;
	}
	.pinned .plate.first:not(:first-child) {
		margin-left: 36px;
	}
	.glyph-panel {
		position: relative;
		display: grid;
		place-items: center;
		height: 168px;
		background: #121a1f;
		border-bottom: 3px solid var(--c);
	}
	.glyph-panel :global(.glyph) {
		width: 190px;
		height: auto;
	}
	.lens-name {
		position: absolute;
		left: 14px;
		top: 12px;
		font: italic 400 15px/1 var(--serif);
		color: #c9d1d6;
	}
	.meta {
		display: flex;
		gap: 10px;
		margin: 6px 20px 0;
		font: 400 11px/1.4 var(--mono);
		color: #b8c2c8;
	}
	.meta span:first-child {
		color: var(--paper);
		font-weight: 500;
	}
	h3 {
		margin: 0 20px;
		font: 400 19px/1.28 var(--sans);
		letter-spacing: -0.015em;
		color: var(--paper);
	}
	.doi {
		margin: auto 20px 0;
		font: 400 11px/1.4 var(--mono);
		color: #c9d1d6;
		text-underline-offset: 3px;
		word-break: break-all;
	}
	.doi.none {
		color: #9aa6ad;
	}
	.progress {
		display: none;
	}
	.pinned .progress {
		display: block;
		position: absolute;
		left: var(--gutter);
		right: var(--gutter);
		bottom: 40px;
		height: 1px;
		background: rgba(237, 240, 235, 0.18);
	}
	.progress span {
		display: block;
		height: 100%;
		background: var(--paper);
		transform-origin: 0 50%;
	}

	@media (max-width: 899px) {
		.papers {
			padding: 96px 16px 80px;
		}
		.plate {
			transform: perspective(900px) rotateX(18deg) translateY(28px);
			opacity: 0.2;
			transition:
				transform 0.7s cubic-bezier(0.2, 0.7, 0.2, 1),
				opacity 0.7s;
		}
		.plate:global(.in) {
			transform: none;
			opacity: 1;
		}
		.glyph-panel {
			height: 132px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.plate {
			transform: none !important;
			opacity: 1 !important;
			transition: none;
		}
	}
</style>
