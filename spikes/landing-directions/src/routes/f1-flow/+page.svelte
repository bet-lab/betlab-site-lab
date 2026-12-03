<script lang="ts">
	// F1 — flow lines. One fixed layer of thin streaming lines (WebGL2) runs under the whole page.
	// The opening shows a sharp photograph with lines following its structure; scrolling, the
	// same lines re-route into each theme's figure: four channels, bundled pipes, a forecast that
	// splits into futures, a transfer network between buildings, an exergy band that thins and
	// cools. Below, the lines land on the software cards, run as the rules of the paper list and
	// gather into the Join link. Text scrolls over the layer; annotations are crisp SVG.
	import '@fontsource-variable/public-sans/wght.css';
	import '@fontsource-variable/jetbrains-mono/wght.css';
	import { onMount } from 'svelte';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import Nav from '#lib/f1-flow/Nav.svelte';
	import Marks from '#lib/f1-flow/Marks.svelte';
	import StaticFigure from '#lib/f1-flow/StaticFigure.svelte';
	import { FlowEngine } from '#lib/f1-flow/flow.js';
	import { fieldFromImage, opening, type Field } from '#lib/f1-flow/field.js';
	import {
		exergy,
		intro,
		joinScene,
		ml,
		network,
		papersScene,
		probabilistic,
		work,
		type Boxes
	} from '#lib/f1-flow/scenes.js';
	import { rng, smooth } from '#lib/f1-flow/geom.js';
	import type { BuildCtx, Mark, Rect, Scene } from '#lib/f1-flow/types.js';
	import { lab, papers, software, topics, type TopicId } from '#lib/content.js';

	const PHOTO = '/d2-nature/media/copenhagen-dusk-2400.webp';
	const PHOTO_SMALL = '/d2-nature/media/copenhagen-dusk-1400.webp';

	const copy: Record<TopicId, { line: string; fig: string; build: (c: BuildCtx) => Scene; label: string }> = {
		network: {
			line: 'Ground loops, heat pumps, storage and the buildings they serve form one network. We design it and control it as one.',
			fig: 'Supply and return bundled into pipes. Sources, storage and buildings switch on in turn.',
			build: network,
			label: 'Pipes connect two sources, a storage node and three buildings; supply and return flow in opposite directions.'
		},
		probabilistic: {
			line: 'No forecast is exact. We say how far off it may be, and what that uncertainty means for design and operation.',
			fig: 'One forecast splits into an ensemble of futures; the p10–p90 envelope and the median are drawn over it.',
			build: probabilistic,
			label: 'An observed line splits at the forecast time into many possible futures within a widening envelope.'
		},
		ml: {
			line: 'A model trained on many buildings can forecast a new one that has little data of its own, without sharing anyone’s raw data.',
			fig: 'Five source buildings feed one shared model. What it learned crosses to a new building and becomes that building’s forecast.',
			build: ml,
			label: 'Lines from five source buildings meet in a shared model and continue to a new building, where they trace its forecast.'
		},
		exergy: {
			line: 'Energy is never used up, but its quality is. Exergy shows where the useful part of it is lost.',
			fig: 'A band of useful work cools as it flows. Three losses peel away and the band ends thinner.',
			build: exergy,
			label: 'A warm band narrows from left to right as three loss streams branch off downward; it ends cool and thinner.'
		}
	};

	const projects = topics.slice(0, 3).map((t) => t.en);
	const year = (y: number) => String(y);

	let reduced = $state(false);
	let staticMode = $state(false);
	let mobile = $state(false);
	let ready = $state(false);
	let marks = $state<Mark[][]>([]);
	let groups = $state<(SVGGElement | undefined)[]>([]);
	let canvas = $state<HTMLCanvasElement>();
	let photoEl = $state<HTMLImageElement>();
	let root = $state<HTMLElement>();

	onMount(() => {
		reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		mobile = window.innerWidth < 760;
		if (reduced || !canvas || !root) {
			if (!reduced) console.warn('f1: no canvas', !!canvas, !!root);
			staticMode = true;
			return;
		}
		const engine = new FlowEngine(canvas, mobile ? 900 : 1700, mobile ? 300 : 520);
		if (engine.why) console.warn('f1: webgl', engine.why);
		if (engine.mode === 'none') {
			staticMode = true;
			return;
		}
		const M = 44;
		const host = root;
		const sections = Array.from(host.querySelectorAll<HTMLElement>('[data-scene]'));
		let W = 0;
		let H = 0;
		let starts: number[] = [];
		let maxScroll = 1;
		let field: Field | null = null;
		let anchors: (HTMLElement | null)[] = [];
		const posX = () => (mobile ? 0.3 : 0.5);

		const region = (): Rect =>
			mobile
				? { x: 22, y: Math.round(H * 0.12), w: W - 44, h: Math.round(H * 0.33) }
				: { x: Math.round(W * 0.44), y: Math.round(H * 0.17), w: Math.round(W * 0.56 - 80), h: Math.round(H * 0.64) };

		const boxes = (sel: string, item: string): Boxes => {
			const a = host.querySelector<HTMLElement>(sel);
			if (!a) return { w: W, h: H, boxes: [] };
			const ar = a.getBoundingClientRect();
			const bx = Array.from(a.querySelectorAll<HTMLElement>(item)).map((el) => {
				const r = el.getBoundingClientRect();
				return { x: r.left - ar.left, y: r.top - ar.top, w: r.width, h: r.height };
			});
			return { w: ar.width, h: ar.height, boxes: bx };
		};

		const build = () => {
			W = window.innerWidth;
			H = window.innerHeight;
			mobile = W < 760;
			engine.resize(W, H, Math.min(2, window.devicePixelRatio || 1));
			const F = region();
			const ctx = (seed: number): BuildCtx => ({ L: engine.L, M, W, H, F, mobile, rng: rng(seed) });
			if (photoEl?.complete && photoEl.naturalWidth) field = fieldFromImage(photoEl, W, H, posX());
			const scenes: Scene[] = [
				opening(ctx(11), field),
				intro(ctx(12)),
				network(ctx(13)),
				probabilistic(ctx(14)),
				ml(ctx(15)),
				exergy(ctx(16)),
				work(ctx(17), boxes('.f1-sw', '.card')),
				papersScene(ctx(18), boxes('.f1-papers ol', 'li')),
				joinScene(ctx(19), boxes('.f1-join', '.cta'))
			];
			engine.scenes = scenes;
			anchors = scenes.map((s) => (s.anchor ? host.querySelector<HTMLElement>(s.anchor) : null));
			marks = scenes.map((s) => (s.anchor ? [] : s.marks));
			starts = sections.map((el) => el.getBoundingClientRect().top + window.scrollY);
			maxScroll = Math.max(1, document.documentElement.scrollHeight - H);
		};

		const T0 = () => 0.62 * H;
		const T1 = () => 0.22 * H;
		const prog = (i: number, s: number) => {
			const s0 = i === 0 ? 0 : starts[i] - T1();
			const s1 = i < starts.length - 1 ? starts[i + 1] - T0() : maxScroll;
			return Math.min(1, Math.max(0, (s - s0) / Math.max(1, s1 - s0)));
		};

		let sm = window.scrollY;
		let last = performance.now();
		const t0 = last;
		let raf = 0;
		const off = (i: number): [number, number] => {
			const el = anchors[i];
			if (!el) return [0, 0];
			const r = el.getBoundingClientRect();
			return [r.left, r.top];
		};

		const tick = (now: number) => {
			raf = requestAnimationFrame(tick);
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			const target = window.scrollY;
			sm += (target - sm) * (1 - Math.exp(-dt / 0.1));
			if (Math.abs(target - sm) < 0.5) sm = target;
			const s = sm;
			let k = 0;
			for (let i = 1; i < starts.length; i++) if (s >= starts[i] - T0()) k = i;
			let a = k;
			let b = k;
			let t = 0;
			if (k > 0 && s < starts[k] - T1()) {
				a = k - 1;
				t = (s - (starts[k] - T0())) / (T0() - T1());
			}
			const te = smooth(t);
			// opening: the photograph steps back, then leaves as the lines re-route
			const dim = smooth((s - 0.22 * H) / (0.3 * H));
			const gone = smooth((s - 0.5 * H) / (0.4 * H));
			const shown = smooth((now - t0) / 1100);
			if (photoEl) {
				photoEl.style.opacity = String((1 - 0.5 * dim) * (1 - gone) * shown);
				photoEl.style.transform = `scale(${1 + 0.03 * dim})`;
			}
			const intro = smooth((now - t0) / 1400);
			const gain = (s < 1.4 * H ? 0.62 + 0.38 * dim : 1) * intro;
			engine.frame(dt, {
				a,
				b,
				t,
				pa: prog(a, s),
				pb: prog(b, s),
				offA: off(a),
				offB: off(b),
				gain
			});
			for (let i = 0; i < groups.length; i++) {
				const g = groups[i];
				if (!g) continue;
				const w = (i === a ? (a === b ? 1 : 1 - te) : 0) + (i === b && a !== b ? te : 0);
				g.style.opacity = w.toFixed(3);
				g.style.visibility = w > 0.002 ? 'visible' : 'hidden';
				if (w > 0.002) g.style.setProperty('--p', prog(i, s).toFixed(3));
			}
		};

		let rt = 0;
		let lastW = 0;
		let lastH = 0;
		const onResize = () => {
			clearTimeout(rt);
			rt = window.setTimeout(() => {
				if (window.innerWidth === lastW && Math.abs(window.innerHeight - lastH) < 120) return;
				lastW = window.innerWidth;
				lastH = window.innerHeight;
				build();
			}, 180);
		};
		const onVis = () => {
			cancelAnimationFrame(raf);
			if (!document.hidden) {
				last = performance.now();
				raf = requestAnimationFrame(tick);
			}
		};
		const onPhoto = () => {
			field = photoEl ? fieldFromImage(photoEl, W, H, posX()) : null;
			if (field && engine.scenes.length)
				engine.scenes[0] = opening({ L: engine.L, M, W, H, F: region(), mobile, rng: rng(11) }, field);
		};

		lastW = window.innerWidth;
		lastH = window.innerHeight;
		build();
		ready = true;
		// fonts and late layout change section offsets; measure again once settled
		document.fonts?.ready.then(build);
		const ro = new ResizeObserver(() => {
			starts = sections.map((el) => el.getBoundingClientRect().top + window.scrollY);
			maxScroll = Math.max(1, document.documentElement.scrollHeight - H);
		});
		ro.observe(host);
		photoEl?.addEventListener('load', onPhoto);
		if (photoEl?.complete) onPhoto();
		window.addEventListener('resize', onResize);
		document.addEventListener('visibilitychange', onVis);
		raf = requestAnimationFrame(tick);
		return () => {
			cancelAnimationFrame(raf);
			clearTimeout(rt);
			ro.disconnect();
			photoEl?.removeEventListener('load', onPhoto);
			window.removeEventListener('resize', onResize);
			document.removeEventListener('visibilitychange', onVis);
			engine.dispose();
		};
	});
</script>

<svelte:head>
	<title>betlab · F1 · Flow lines</title>
	<link rel="icon" href="data:," />
	<meta
		name="description"
		content="Direction study F1 for the betlab landing page: thin streaming lines that follow a photograph, then re-route into each research theme's figure."
	/>
</svelte:head>

<div class="f1" class:static={staticMode} class:ready bind:this={root}>
	<Nav />

	{#if !staticMode}
		<div class="layer" aria-hidden="true">
			<img
				class="photo"
				bind:this={photoEl}
				src={PHOTO}
				srcset="{PHOTO_SMALL} 1400w, {PHOTO} 2400w"
				sizes="(max-width: 760px) 1400px, 100vw"
				alt=""
				decoding="async"
			/>
			<div class="shade"></div>
			<canvas bind:this={canvas}></canvas>
			<svg class="overlay">
				{#each marks as m, i (i)}
					<g bind:this={groups[i]} style="opacity:0;visibility:hidden"><Marks marks={m} /></g>
				{/each}
			</svg>
		</div>
	{/if}

	<main id="top">
		<section class="opening" data-scene="open" aria-labelledby="f1-h1">
			{#if staticMode}
				<img class="still-photo" src={PHOTO_SMALL} alt="A harbour city at dusk: lit buildings, a footbridge, water." />
			{/if}
			<div class="open-copy">
				<h1 id="f1-h1">betlab studies how energy flows through buildings and the networks between them.</h1>
				<p class="who">{lab.fullName} · {lab.school}, {lab.university}</p>
			</div>
			<p class="hint" aria-hidden="true">Scroll</p>
			<p class="stock">Temporary stock · K. Trolle, CC BY 4.0, modified</p>
		</section>

		<section id="research" class="sect intro" data-scene="intro" aria-labelledby="f1-research">
			<div class="copy">
				<p class="kicker"><span class="idx">01</span> Research</p>
				<h2 id="f1-research">Four lines of work on one question: how energy moves, and how well.</h2>
				<p class="lede">
					We model building energy systems and the networks around them, forecast what they will need, control them
					with data, and measure the quality of the energy they use.
				</p>
				<ol class="toc">
					{#each topics as t, i (t.id)}
						<li><a href="#{t.id}"><span class="idx">0{i + 2}</span>{t.en}</a></li>
					{/each}
				</ol>
			</div>
			{#if staticMode}
				<StaticFigure build={intro} {mobile} label="Four parallel channels of flowing lines, one per research theme." />
			{/if}
		</section>

		{#each topics as t, i (t.id)}
			{@const c = copy[t.id]}
			{@const p = papers.find((x) => x.topic === t.id)}
			<section id={t.id} class="sect topic" data-scene={t.id} aria-labelledby="f1-{t.id}">
				<div class="copy">
					<p class="kicker"><span class="idx">0{i + 2}</span> Research</p>
					<h2 id="f1-{t.id}">{t.en}</h2>
					<p class="lede">{c.line}</p>
					<p class="fig">{c.fig}</p>
					{#if p}
						<div class="recent">
							<p class="kicker">Recent paper</p>
							{#if p.doi}
								<a href="https://doi.org/{p.doi}">{p.title}</a>
							{:else}
								<span class="ptitle">{p.title}</span>
							{/if}
							<p class="venue">{p.venue} · {p.year}</p>
						</div>
					{/if}
				</div>
				{#if staticMode}
					<StaticFigure build={c.build} {mobile} label={c.label} />
				{/if}
			</section>
		{/each}

		<section id="projects" class="sect work" data-scene="work" aria-labelledby="f1-work">
			<div class="work-head">
				<p class="kicker"><span class="idx">06</span> Projects and software</p>
				<h2 id="f1-work">The research ships as projects and as open tools.</h2>
			</div>
			<div id="software" class="f1-sw">
				{#each software as s (s)}
					<a class="card" href="https://bet-lab.github.io/{s}/">
						<span class="ck">Open source</span>
						<span class="cname">{s}</span>
						<span class="clink">Documentation <span aria-hidden="true">→</span></span>
					</a>
				{/each}
			</div>
			<ul class="projects">
				{#each projects as name, i (name)}
					<li>
						<span class="pidx">P{i + 1}</span>
						<span class="pname">Project title</span>
						<span class="ptopic">{name}</span>
						<span class="tag">placeholder</span>
					</li>
				{/each}
			</ul>
		</section>

		<section id="publications" class="sect f1-papers" data-scene="papers" aria-labelledby="f1-pub">
			<div class="work-head">
				<p class="kicker"><span class="idx">07</span> Publications</p>
				<h2 id="f1-pub">Recent papers</h2>
			</div>
			<ol>
				{#each papers as p (p.title)}
					{@const ti = topics.findIndex((x) => x.id === p.topic)}
					<li>
						<span class="py">{year(p.year)}</span>
						<span class="pt">
							{#if p.doi}<a href="https://doi.org/{p.doi}">{p.title}</a>{:else}{p.title}{/if}
							<span class="pv">{p.venue}</span>
						</span>
						<span class="ptg"><span class="idx">0{ti + 2}</span> {topics[ti].en}</span>
					</li>
				{/each}
			</ol>
		</section>

		<section id="join" class="sect f1-join" data-scene="join" aria-labelledby="f1-join-h">
			<p class="kicker"><span class="idx">08</span> Join</p>
			<h2 id="f1-join-h" class="sr">Join betlab</h2>
			<a class="cta" href="#join">Work with betlab <span aria-hidden="true">→</span></a>
			<p class="join-line">
				Students and researchers interested in building energy, forecasting and control: start here.
			</p>
		</section>
	</main>

	<footer>
		<div class="fcol">
			<p class="fname">{lab.name}</p>
			<p>{lab.fullName}<br />{lab.school}, {lab.university}<br />{lab.city}</p>
			<p class="ko" lang="ko">{lab.nameKo} · {lab.universityKo}</p>
		</div>
		<div class="fcol small">
			<p>Opening photograph: “Aerial view of Copenhagen Harbour at dusk”, K. Trolle, CC BY 4.0, modified. Temporary stock, unrelated to betlab.</p>
			<p>Figures are illustrative drawings, not lab data. Project entries are placeholders.</p>
		</div>
	</footer>
</div>

<SpikeBadge label="F1" />

<style>
	.f1 {
		--ink: #07090b;
		--silver: #c9cdd1;
		--text2: #a9afb5;
		--muted: #8a9096;
		--faint: #787e84;
		--rule: #22272c;
		--rule-strong: #3a4046;
		--ember: #ff9f66;
		--cool: #7ea6d6;
		--sans: 'Public Sans Variable', system-ui, sans-serif;
		--mono: 'JetBrains Mono Variable', ui-monospace, monospace;
		--ease: cubic-bezier(0.25, 0.1, 0.2, 1);
		background: var(--ink);
		color: var(--silver);
		font: 400 16px/24px var(--sans);
		min-height: 100vh;
	}
	:global(html),
	:global(body) {
		margin: 0;
		background: #07090b;
	}
	:global(html) {
		scroll-padding-top: 72px;
	}
	:global(::selection) {
		background: rgba(255, 159, 102, 0.3);
	}
	a {
		color: inherit;
	}
	a:focus-visible {
		outline: 1px solid var(--ember);
		outline-offset: 3px;
	}

	/* ---------- fixed layer ---------- */
	.layer {
		position: fixed;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		overflow: hidden;
	}
	.photo {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 50%;
		opacity: 0;
		transform-origin: 50% 60%;
		will-change: opacity, transform;
	}
		.shade {
		position: absolute;
		inset: 0;
		background:
			linear-gradient(to top, rgba(7, 9, 11, 0.78) 0%, rgba(7, 9, 11, 0.3) 30%, rgba(7, 9, 11, 0) 52%),
			linear-gradient(to bottom, rgba(7, 9, 11, 0.45), rgba(7, 9, 11, 0) 18%);
	}
	canvas,
	.overlay {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.overlay {
		overflow: visible;
	}
	main,
	footer {
		position: relative;
		z-index: 1;
	}

	/* ---------- type ---------- */
	h1,
	h2 {
		margin: 0;
		font-weight: 400;
		color: var(--silver);
		text-wrap: balance;
	}
	h2 {
		font-size: 30px;
		line-height: 1.16;
		letter-spacing: -0.012em;
	}
	.kicker {
		margin: 0 0 18px;
		font: 400 11.5px/1 var(--mono);
		letter-spacing: 0.04em;
		color: var(--muted);
		text-transform: uppercase;
	}
	.idx {
		color: var(--ember);
		font-family: var(--mono);
		margin-right: 10px;
	}
	.lede {
		margin: 18px 0 0;
		color: var(--text2);
		max-width: 38ch;
	}
	.fig {
		margin: 18px 0 0;
		padding-top: 14px;
		border-top: 1px solid var(--rule);
		font: 400 12px/18px var(--mono);
		color: var(--muted);
		max-width: 44ch;
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	/* ---------- opening ---------- */
	.opening {
		position: relative;
		height: 112svh;
	}
	.open-copy {
		position: absolute;
		left: 56px;
		top: calc(100svh - 64px);
		transform: translateY(-100%);
		max-width: 700px;
	}
	h1 {
		font-size: 44px;
		line-height: 1.1;
		letter-spacing: -0.02em;
		color: #e4e6e8;
	}
	.ready h1 {
		animation: rise 1s var(--ease) 0.3s both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}
	.who {
		margin: 20px 0 0;
		font: 400 12px/1.4 var(--mono);
		color: var(--text2);
	}
	.hint {
		position: absolute;
		left: 50%;
		top: calc(100svh - 40px);
		margin: 0;
		transform: translateX(-50%);
		font: 400 11px/1 var(--mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.stock {
		position: absolute;
		right: 16px;
		top: calc(100svh - 28px);
		margin: 0;
		font: 400 10.5px/1.2 var(--mono);
		color: var(--muted);
	}

	/* ---------- research sections ---------- */
	.sect {
		position: relative;
		padding: 0 56px;
	}
	.intro,
	.topic {
		min-height: 130svh;
		padding-top: 26svh;
		box-sizing: border-box;
	}
	.topic[id='ml'],
	.topic[id='exergy'] {
		min-height: 150svh;
	}
	.copy {
		position: sticky;
		top: 26svh;
		width: min(400px, 34vw);
	}
	.toc {
		margin: 26px 0 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--rule);
	}
	.toc li {
		border-bottom: 1px solid var(--rule);
	}
	.toc a {
		display: block;
		padding: 11px 0;
		font-size: 14px;
		color: var(--silver);
		text-decoration: none;
	}
	.toc a:hover {
		color: #fff;
	}
	.recent {
		margin-top: 26px;
	}
	.recent .kicker {
		margin-bottom: 10px;
	}
	.recent a,
	.ptitle {
		display: block;
		font-size: 14.5px;
		line-height: 21px;
		color: var(--silver);
		text-decoration: underline;
		text-decoration-color: var(--rule-strong);
		text-underline-offset: 4px;
	}
	.ptitle {
		text-decoration: none;
	}
	.recent a:hover {
		text-decoration-color: var(--ember);
	}
	.venue {
		margin: 8px 0 0;
		font: 400 11.5px/1.5 var(--mono);
		color: var(--muted);
	}

	/* ---------- projects and software ---------- */
	.work {
		padding-top: 30svh;
		padding-bottom: 12svh;
	}
	.work-head {
		max-width: 620px;
	}
	.projects {
		margin: 56px 0 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--rule);
	}
	.projects li {
		display: grid;
		grid-template-columns: 60px 1fr 1.4fr auto;
		gap: 16px;
		align-items: baseline;
		padding: 16px 0;
		border-bottom: 1px solid var(--rule);
	}
	.pidx,
	.tag {
		font: 400 11.5px/1 var(--mono);
		color: var(--muted);
	}
	.tag {
		color: var(--ember);
	}
	.pname {
		color: var(--silver);
	}
	.ptopic {
		color: var(--text2);
		font-size: 14px;
	}
	.f1-sw {
		margin-top: 30svh;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 16px;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-height: 170px;
		padding: 20px;
		border: 1px solid var(--rule-strong);
		border-radius: 0;
		background: rgba(7, 9, 11, 0.78);
		text-decoration: none;
		transition: border-color 0.25s ease;
	}
	.card:hover {
		border-color: var(--ember);
	}
	.ck {
		font: 400 11px/1 var(--mono);
		color: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.cname {
		font-size: 22px;
		line-height: 1.2;
		color: var(--silver);
		overflow-wrap: anywhere;
	}
	.clink {
		margin-top: auto;
		font-size: 13px;
		color: var(--text2);
	}

	/* ---------- papers ---------- */
	.f1-papers {
		padding-top: 18svh;
		padding-bottom: 10svh;
	}
	.f1-papers ol {
		margin: 40px 0 0;
		padding: 0;
		list-style: none;
	}
	.f1-papers li {
		display: grid;
		grid-template-columns: 80px minmax(0, 1fr) 280px;
		gap: 24px;
		align-items: baseline;
		padding: 15px 0 14px;
		border-bottom: 1px solid #14181b;
	}
	.py {
		font: 400 12px/1 var(--mono);
		color: var(--muted);
	}
	.pt a {
		color: var(--silver);
		text-decoration: none;
	}
	.pt a:hover {
		color: #fff;
		text-decoration: underline;
		text-decoration-color: var(--ember);
		text-underline-offset: 4px;
	}
	.pt {
		font-size: 15.5px;
		line-height: 23px;
	}
	.pv {
		display: block;
		margin-top: 6px;
		font-size: 13px;
		color: var(--muted);
	}
	.ptg {
		font: 400 11px/1.5 var(--mono);
		color: var(--muted);
	}

	/* ---------- join and footer ---------- */
	.f1-join {
		min-height: 80svh;
		padding-top: 26svh;
		padding-bottom: 16svh;
		padding-left: 50%;
	}
	.cta {
		display: inline-block;
		margin-top: 10px;
		font-size: 44px;
		line-height: 1.1;
		letter-spacing: -0.02em;
		color: #e4e6e8;
		text-decoration: none;
	}
	.cta:hover {
		color: var(--ember);
	}
	.join-line {
		margin: 28px 0 0;
		max-width: 46ch;
		color: var(--text2);
	}
	footer {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 32px;
		padding: 40px 56px 64px;
		border-top: 1px solid var(--rule);
		background: var(--ink);
		font-size: 13px;
		line-height: 20px;
		color: var(--text2);
	}
	footer p {
		margin: 0 0 10px;
	}
	.fname {
		font-size: 17px;
		font-weight: 500;
		color: var(--silver);
	}
	.ko {
		color: var(--muted);
	}
	.small {
		font-size: 12px;
		color: var(--muted);
	}

	/* ---------- phone ---------- */
	@media (max-width: 760px) {
		.sect {
			padding-left: 16px;
			padding-right: 16px;
		}
		.open-copy {
			left: 16px;
			right: 16px;
			top: calc(100svh - 72px);
		}
		h1 {
			font-size: 30px;
			line-height: 1.12;
		}
		.who {
			font-size: 11px;
		}
		.stock {
			right: 12px;
			top: calc(100svh - 24px);
			font-size: 9.5px;
		}
		.hint {
			display: none;
		}
		.intro,
		.topic {
			min-height: 150svh;
			padding-top: 54svh;
		}
		.topic[id='ml'],
		.topic[id='exergy'] {
			min-height: 165svh;
		}
		.copy {
			top: 54svh;
			width: auto;
			margin: 0 -16px;
			padding: 18px 16px 20px;
			background: rgba(7, 9, 11, 0.92);
		}
		.toc {
			display: none;
		}
		h2 {
			font-size: 23px;
		}
		.lede {
			margin-top: 12px;
			font-size: 15px;
			line-height: 22px;
		}
		.fig {
			display: none;
		}
		.recent {
			margin-top: 16px;
		}
		.toc a {
			padding: 8px 0;
		}
		.projects li {
			grid-template-columns: 34px 1fr auto;
		}
		.ptopic {
			grid-column: 2 / -1;
		}
		.f1-sw {
			margin-top: 18svh;
			grid-template-columns: 1fr;
			padding-left: 28px;
		}
		.card {
			min-height: 0;
		}
		.f1-papers li {
			grid-template-columns: 1fr;
			gap: 8px;
		}
		.f1-join {
			padding-left: 16px;
		}
		.cta {
			font-size: 32px;
		}
		footer {
			grid-template-columns: 1fr;
			padding: 32px 16px 64px;
		}
	}

	/* ---------- static path: reduced motion or no canvas ---------- */
	.static .opening {
		height: auto;
		padding: 96px 56px 40px;
	}
	.still-photo {
		display: block;
		width: 100%;
		max-height: 64vh;
		object-fit: cover;
	}
	.static .open-copy,
	.static .hint,
	.static .stock {
		position: static;
		transform: none;
		margin-top: 24px;
	}
	.static .intro,
	.static .topic {
		min-height: 0;
		display: grid;
		grid-template-columns: minmax(0, 400px) minmax(0, 1fr);
		gap: 56px;
		align-items: center;
		padding-top: 72px;
		padding-bottom: 72px;
		border-top: 1px solid var(--rule);
	}
	.static .copy {
		position: static;
		width: auto;
		padding-top: 0;
	}
	.static .f1-sw {
		margin-top: 48px;
	}
	.static .f1-papers li {
		border-bottom-color: var(--rule);
	}
	@media (max-width: 760px) {
		.static .opening {
			padding: 80px 16px 32px;
		}
		.static .intro,
		.static .topic {
			grid-template-columns: 1fr;
			gap: 24px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.ready h1 {
			animation: none;
		}
	}
</style>
