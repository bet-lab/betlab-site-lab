<script lang="ts">
	// The pinned specimen room: one WebGL canvas for the specimens and a DOM/SVG layer for the words
	// and the measuring marks. A plain image of the opening frame sits under the canvas, so the page
	// never opens on an empty stage.
	import type { Attachment } from 'svelte/attachments';
	import { lab } from '#lib/content.js';
	import { T, compute, gridCells, narrowCell, type Frame, type Rect, type View } from './layout.js';
	import { createStage } from './stage.js';
	import { explode, families, inspected, specimens } from './specimens.js';

	let { onNoWebgl }: { onNoWebgl?: () => void } = $props();

	const scenes = ['Float', 'Measure', 'Collect', 'Open'];
	const measured = inspected.map((i) => ({ i, ...specimens[i] }));

	/** Grid cells for the label layer; recomputed on resize only. */
	let cells = $state<Rect[]>([]);
	let live = $state(false);

	const bracket = (r: Rect, gap: number, arm: number) => {
		const x0 = r.x - gap;
		const y0 = r.y - gap;
		const x1 = r.x + r.w + gap;
		const y1 = r.y + r.h + gap;
		const a = Math.min(arm, r.w * 0.22);
		return (
			`M${x0} ${y0 + a}V${y0}H${x0 + a}` +
			`M${x1 - a} ${y0}H${x1}V${y0 + a}` +
			`M${x1} ${y1 - a}V${y1}H${x1 - a}` +
			`M${x0 + a} ${y1}H${x0}V${y1 - a}`
		);
	};

	const room: Attachment<HTMLElement> = (root) => {
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		// The moving room is set up once, here. The styles follow the preference by themselves, so a
		// change while the page is open would show a room that was never started (or keep one running
		// unseen): load the page again and let it start in the right mode.
		const reload = () => location.reload();
		reduce.addEventListener('change', reload);
		const forget = () => reduce.removeEventListener('change', reload);
		if (reduce.matches) return forget;
		const canvas = root.querySelector('canvas') as HTMLCanvasElement;
		const stage = createStage(canvas);
		if (!stage) {
			onNoWebgl?.();
			return forget;
		}
		const track = root.parentElement as HTMLElement;
		const one = <E extends Element = HTMLElement>(sel: string) => root.querySelector(sel) as unknown as E;
		const all = <E extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll(sel)] as unknown as E[];
		const hero = one('.hero');
		const where = one('.where');
		const cue = one('.cue');
		const lines = all('.line');
		const cards = all('.card');
		const steps = all('.steps i');
		const stepsBox = one('.steps');
		const reticle = one<SVGPathElement>('.reticle');
		const live_ = one<SVGCircleElement>('.live');
		const ruler = one<SVGPathElement>('.ruler');
		const leaders = one<SVGPathElement>('.leaders');
		const dots = all<SVGCircleElement>('.dot');
		const tagEls = all('.tag');
		const crosses = one<SVGPathElement>('.crosses');
		const gridLabels = one('.cells');
		const cellEls = all('.cell');
		const shelfEls = all('.shelf');
		const partLeaders = one<SVGPathElement>('.part-leaders');
		const partDots = all<SVGCircleElement>('.part-dot');
		const partEls = all('.part');
		const rail = one('.rail');

		let view: View = { w: 1, h: 1, phone: false };
		let px = 0;
		let py = 0;
		let tx = 0;
		let ty = 0;
		let target = 0;
		/** Screens scrolled past the pinned part (the stage is leaving). */
		let release = 0;
		let p = 0;
		let raf = 0;
		let visible = true;
		let last = performance.now();
		let clock = 0;
		let shown = false;
		let scene = -1;
		// Entrance: the camera starts a little further back and glides in once the canvas is up.
		const INTRO = -0.18;
		const introAt = (c: number) => {
			const x = Math.min(1, c / 2.2);
			return INTRO * Math.pow(1 - x, 3);
		};

		function measure() {
			// hidden (the still composition took over): keep the last real size, nothing is drawn anyway
			if (!root.clientWidth || !root.clientHeight) return;
			view = { w: root.clientWidth, h: root.clientHeight, phone: root.clientWidth < 720 };
			stage!.resize(view.w, view.h);
			const g = gridCells(view);
			cells = g.cells;
			// Registration crosses at every cell corner.
			let d = '';
			const first = g.cells[0];
			for (let r = 0; r <= g.rows; r++) {
				for (let c = 0; c <= g.cols; c++) {
					const x = first.x + c * g.cell;
					const y = first.y + r * g.cell;
					d += `M${x - 5} ${y}H${x + 5}M${x} ${y - 5}V${y + 5}`;
				}
			}
			crosses.setAttribute('d', d);
			// Label sizes by cell: under 120 px the names go down to one 8-px line; upright phones under 88 px
			// (320 px wide) break them onto two lines under models drawn smaller (`gridFit`). A phone held
			// sideways has cells too small and too many to a row for any name: the shelf names beside each
			// row label them instead.
			const wrap = narrowCell(view, g.cell);
			gridLabels.classList.toggle('tight', g.cell < 88 && !wrap);
			gridLabels.classList.toggle('narrow', g.cell < 120);
			gridLabels.classList.toggle('wrap', wrap);
			// Family names: beside each row on wide screens, above each column on phones.
			shelfEls.forEach((el, k) => {
				const c = view.phone ? g.cells[k] : g.cells[k * g.cols];
				el.style.left = `${view.phone ? c.x + g.cell / 2 : c.x - 18}px`;
				el.style.top = `${view.phone ? c.y - 15 : c.y + g.cell / 2 - 6}px`;
			});
			// Large, dense screens draw the measured specimen past the 1024-px cut-out: fetch the larger one.
			if (Math.min(view.h * 0.66, view.w * 0.44) * Math.min(devicePixelRatio || 1, 2) > 1100) stage!.upgrade();
			readScroll();
		}

		function readScroll() {
			const top = track.getBoundingClientRect().top;
			target = Math.min(T.end, Math.max(0, -top / view.h));
			release = Math.max(0, -top / view.h - T.end);
		}

		function paint(f: Frame) {
			hero.style.opacity = String(f.heroAlpha);
			hero.style.transform = `translate3d(0,${f.heroShift}px,0)`;
			hero.style.visibility = f.heroAlpha < 0.01 ? 'hidden' : 'visible';
			cue.style.opacity = String(f.heroAlpha);
			where.style.opacity = String(f.heroAlpha);
			where.style.visibility = f.heroAlpha < 0.01 ? 'hidden' : 'visible';
			// The last sentence lets go as the stage scrolls away, before it would pass under the navigation.
			const leaving = 1 - Math.min(1, Math.max(0, (release - 0.06) / 0.24));
			lines.forEach((el, k) => {
				const a = k === 2 ? f.lines[k] * leaving : f.lines[k];
				el.style.opacity = String(a);
				el.style.transform = `translate3d(0,${(1 - a) * 14}px,0)`;
				el.style.visibility = a < 0.01 ? 'hidden' : 'visible';
			});
			let active = 0;
			f.focus.forEach((w, j) => {
				if (w > f.focus[active]) active = j;
				const a = f.cards[j];
				cards[j].style.opacity = String(a);
				cards[j].style.transform = `translate3d(0,${(1 - w) * 18}px,0)`;
				cards[j].style.visibility = a < 0.01 ? 'hidden' : 'visible';
			});
			steps.forEach((el, j) => el.classList.toggle('on', j === active && f.focus[active] > 0.5));
			stepsBox.style.opacity = String(f.lines[0]);

			// Measuring frame.
			const r = f.reticle;
			reticle.style.opacity = String(r.alpha);
			reticle.setAttribute('d', bracket(r.rect, r.gap, view.phone ? 12 : 18));
			live_.style.opacity = String(r.alpha);
			live_.setAttribute('cx', String(r.rect.x - r.gap));
			live_.setAttribute('cy', String(r.rect.y - r.gap));
			// Unlabelled scale along the lower edge of the frame.
			let rd = '';
			const ry = r.rect.y + r.rect.h + r.gap + 10;
			const n = Math.max(4, Math.round(r.rect.w / 14));
			for (let k = 0; k <= n; k++) {
				const x = r.rect.x + (r.rect.w * k) / n;
				rd += `M${x} ${ry}v${k % 5 === 0 ? 7 : 4}`;
			}
			ruler.setAttribute('d', rd);
			ruler.style.opacity = String(r.alpha * (f.scene === 1 ? 0.9 : 0));

			// Leaders of the measured specimen.
			let ld = '';
			let k = 0;
			f.tags.forEach((marks, j) => {
				marks.forEach((m, n2) => {
					const tg = measured[j].tags![n2];
					const reach = view.phone ? 20 : 54;
					const rise = view.phone ? 14 : 22;
					let dir = tg.side === 'left' ? -1 : 1;
					if (view.phone) {
						const need = rise + reach + 86;
						if (m.x + dir * need < 6 || m.x + dir * need > view.w - 6) dir = -dir;
					}
					const ex = m.x + dir * (rise + reach);
					const ey = m.y - rise;
					const el = tagEls[k];
					const dot = dots[k];
					k++;
					dot.setAttribute('cx', String(m.x));
					dot.setAttribute('cy', String(m.y));
					dot.style.opacity = String(m.alpha);
					el.style.opacity = String(m.alpha);
					el.style.visibility = m.alpha < 0.01 ? 'hidden' : 'visible';
					el.style.transform = `translate3d(${ex + dir * 8}px,${ey}px,0) translate(${dir < 0 ? '-100%' : '0'},-50%)`;
					if (m.alpha > 0.01) {
						const grow = m.alpha;
						const hx = m.x + dir * rise + dir * reach * grow;
						ld += `M${m.x} ${m.y}L${m.x + dir * rise} ${ey}H${hx}`;
					}
				});
			});
			leaders.setAttribute('d', ld);

			// Grid marks and labels ride the same camera as the specimens.
			const gc = f.grid.cam;
			const gt = `translate(${gc.x}px,${gc.y}px) scale(${gc.k})`;
			crosses.style.opacity = String(f.grid.alpha * 0.9);
			crosses.style.transform = gt;
			gridLabels.style.opacity = String(f.grid.alpha);
			gridLabels.style.transform = gt;
			gridLabels.style.visibility = f.grid.alpha < 0.01 ? 'hidden' : 'visible';
			if (f.grid.alpha >= 0.01) {
				// Each name follows its specimen when the grid sorts itself.
				for (let i = 0; i < cellEls.length; i++) {
					const c = f.grid.cells[i];
					const at = f.grid.at[i];
					cellEls[i].style.transform = `translate3d(${at.x - c.x}px,${at.y - c.y}px,0)`;
					// a carried specimen has no place yet: its name comes back when it is set down
					cellEls[i].style.opacity = String(1 - f.grid.up[i]);
				}
				for (const el of shelfEls) el.style.opacity = String(f.grid.shelves);
			}

			// Part names on the opened specimen.
			let pd = '';
			// The names let go first when the stage scrolls away (they would pass under the navigation).
			// And they belong to the opened parts: while a part is still missing the unit stays closed,
			// so there is nothing for them to point at.
			const named = stage!.partsReady() ? 1 - Math.min(1, release / 0.14) : 0;
			f.open.parts.forEach((part, n2) => {
				const m = named < 1 ? { ...part, alpha: part.alpha * named } : part;
				// A leader either runs out along an elbow or, on phones, drops straight down.
				const drop = Math.abs(m.ex - m.x) < 1;
				const dir = drop || m.ex >= m.x ? 1 : -1;
				const rise = Math.abs(m.ey - m.y);
				const kx = drop ? m.x : m.x + dir * Math.min(rise, Math.abs(m.ex - m.x));
				partDots[n2].setAttribute('cx', String(m.x));
				partDots[n2].setAttribute('cy', String(m.y));
				partDots[n2].style.opacity = String(m.alpha);
				partEls[n2].style.opacity = String(m.alpha);
				partEls[n2].style.visibility = m.alpha < 0.01 ? 'hidden' : 'visible';
				partEls[n2].style.transform = `translate3d(${m.ex + dir * 8}px,${m.ey}px,0) translate(${dir < 0 ? '-100%' : '0'},-50%)`;
				if (m.alpha > 0.01) {
					pd += drop
						? `M${m.x} ${m.y}V${m.y + (m.ey - m.y) * m.alpha}`
						: `M${m.x} ${m.y}L${kx} ${m.ey}H${kx + (m.ex - kx) * m.alpha}`;
				}
			});
			partLeaders.setAttribute('d', pd);

			if (f.scene !== scene) {
				scene = f.scene;
				rail.dataset.scene = String(scene);
			}
		}

		function tick(now: number) {
			raf = 0;
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			if (shown) clock += dt;
			const k = 1 - Math.exp(-dt * 9);
			p += (target - p) * k;
			if (Math.abs(target - p) < 0.0004) p = target;
			px += (tx - px) * (1 - Math.exp(-dt * 4));
			py += (ty - py) * (1 - Math.exp(-dt * 4));
			if (p > T.first) stage!.preloadParts();
			const f = compute(view, p, clock, px, py, { intro: introAt(clock) });
			stage!.render(f);
			paint(f);
			if (visible && !document.hidden) raf = requestAnimationFrame(tick);
		}
		const start = () => {
			if (!raf && visible && !document.hidden) {
				last = performance.now();
				raf = requestAnimationFrame(tick);
			}
		};

		const onScroll = () => readScroll();
		const onPointer = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			tx = (e.clientX / view.w) * 2 - 1;
			ty = (e.clientY / view.h) * 2 - 1;
		};
		const io = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			start();
		});
		const ro = new ResizeObserver(measure);
		measure();
		p = target;
		io.observe(root);
		ro.observe(root);
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('pointermove', onPointer, { passive: true });
		document.addEventListener('visibilitychange', start);

		// Show the canvas once the specimens are on the GPU (or after a short grace period).
		let gone = false;
		const show = () => {
			if (shown || gone) return;
			shown = true;
			live = true;
		};
		void stage.sharp.then(() => {
			if (!gone) requestAnimationFrame(show);
		});
		const grace = setTimeout(show, 2500);
		// `?poster` renders the entrance frame once and hands it out as an image (used to make the
		// still that sits under the canvas; see notes/o1-objects-v2.md).
		if (new URLSearchParams(location.search).has('poster')) {
			void stage.sharp.then(() => {
				cancelAnimationFrame(raf);
				visible = false;
				stage.render(compute(view, 0, 0, 0, 0, { still: true, intro: INTRO }));
				(window as unknown as { __o1Poster?: string }).__o1Poster = canvas.toDataURL('image/png');
			});
		}
		// The parts of the opened specimen are fetched when the browser is idle, well before they are needed.
		const idle = setTimeout(() => stage.preloadParts(), 3500);
		start();

		return () => {
			gone = true;
			forget();
			cancelAnimationFrame(raf);
			clearTimeout(grace);
			clearTimeout(idle);
			io.disconnect();
			ro.disconnect();
			removeEventListener('scroll', onScroll);
			removeEventListener('pointermove', onPointer);
			document.removeEventListener('visibilitychange', start);
			stage.dispose();
		};
	};
</script>

<section class="track" style:--screens={T.end + 1} aria-label="Specimen room">
	<div class="stage" class:live {@attach room}>
		<picture class="poster">
			<source media="(max-width: 719px)" srcset="media/poster-phone.webp" />
			<img src="media/poster-wide.webp" alt="" fetchpriority="high" decoding="async" />
		</picture>
		<canvas aria-hidden="true"></canvas>

		<svg class="marks" aria-hidden="true">
			<path class="crosses" />
			<path class="reticle" />
			<path class="ruler" />
			<circle class="live" r="3" />
			<path class="leaders" />
			{#each measured as m (m.id)}
				{#each m.tags ?? [] as tg (tg.label)}
					<circle class="dot" r="2.5" />
				{/each}
			{/each}
			<path class="part-leaders" />
			{#each explode.parts as part (part.label)}
				<circle class="part-dot" class:hot={part.hot} r={part.hot ? 4 : 2.5} />
			{/each}
		</svg>

		<div class="hero">
			<p class="eyebrow">{lab.fullName}</p>
			<h1>The energy of buildings, studied one piece at a&nbsp;time.</h1>
		</div>
		<p class="where">{lab.school}<span class="sep">,&nbsp;</span><br />{lab.university}</p>
		<p class="cue mono" aria-hidden="true">Scroll<i></i></p>

		<div class="measure">
			<p class="line">Each one <span class="br">is measured,</span></p>
			<div class="steps" aria-hidden="true">
				{#each measured as m (m.id)}<i></i>{/each}
			</div>
			<div class="cards">
				{#each measured as m (m.id)}
					<div class="card">
						<span class="name">{m.name}</span>
						<span class="mono dim">{m.kind}</span>
					</div>
				{/each}
			</div>
		</div>
		{#each measured as m (m.id)}
			{#each m.tags ?? [] as tg (tg.label)}
				<span class="tag mono">{tg.label}</span>
			{/each}
		{/each}

		<p class="line collect">kept side by side,</p>
		<div class="cells" aria-hidden="true">
			{#each specimens as s, i (s.id)}
				{@const c = cells[i] ?? { x: 0, y: 0, w: 0, h: 0 }}
				<span class="cell mono" style:left="{c.x}px" style:top="{c.y}px" style:width="{c.w}px" style:height="{c.h}px">
					<em>{s.name}</em>
				</span>
			{/each}
			{#each families as name (name)}
				<span class="shelf mono">{name}</span>
			{/each}
		</div>

		<p class="line opened">and opened, to see where the energy goes.</p>
		{#each explode.parts as part (part.label)}
			<span class="part mono" class:hot={part.hot}>{part.label}</span>
		{/each}

		<ol class="rail mono" data-scene="0" aria-hidden="true">
			{#each scenes as s, i (s)}
				<li data-i={i}><span>{s}</span><i></i></li>
			{/each}
		</ol>
	</div>
</section>

<style>
	.track {
		position: relative;
		height: calc(var(--screens) * 100vh);
		height: calc(var(--screens) * 100svh);
		background: var(--o1-stage);
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100svh;
		overflow: hidden;
		background: radial-gradient(120% 110% at 56% 48%, #d6d6d4 0%, #c2c2c0 60%, #b0b0ae 100%);
		color: var(--o1-ink);
	}
	.poster,
	.poster img,
	canvas,
	.marks {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.poster img {
		object-fit: cover;
	}
	canvas {
		opacity: 0;
		transition: opacity 0.5s ease;
	}
	.stage.live canvas {
		opacity: 1;
	}
	.marks {
		pointer-events: none;
		overflow: visible;
	}
	.marks path {
		fill: none;
		stroke: var(--o1-ink);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
		opacity: 0;
	}
	.marks .reticle {
		stroke-width: 1.25;
	}
	.marks .ruler,
	.marks .crosses {
		stroke: rgba(20, 21, 23, 0.5);
	}
	.marks .crosses {
		transform-origin: 0 0;
	}
	.marks .leaders,
	.marks .part-leaders {
		opacity: 1;
		stroke: rgba(20, 21, 23, 0.72);
	}
	.marks circle {
		fill: var(--o1-ink);
		opacity: 0;
	}
	.marks .live {
		fill: var(--o1-amber);
		animation: o1-pulse 1.6s ease-in-out infinite;
	}
	.marks .part-dot.hot {
		fill: var(--o1-amber);
		stroke: var(--o1-ink);
		stroke-width: 1;
	}
	@keyframes o1-pulse {
		0%,
		100% {
			r: 3px;
		}
		50% {
			r: 4.5px;
		}
	}

	.mono {
		font-family: var(--o1-mono);
		font-size: 11px;
		line-height: 1.3;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		font-weight: 450;
	}
	.dim {
		color: var(--o1-ink-2);
	}

	/* Opening */
	.hero {
		position: absolute;
		left: var(--o1-gut);
		bottom: clamp(44px, 7.2vh, 72px);
		max-width: min(37rem, calc(100% - var(--o1-gut) * 2));
		will-change: transform, opacity;
	}
	.eyebrow {
		margin: 0 0 18px;
		font-family: var(--o1-mono);
		font-size: 11px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		font-weight: 450;
		color: var(--o1-ink-2);
		animation: o1-rise 0.9s 0.15s backwards cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	h1 {
		margin: 0;
		font-size: clamp(30px, 3.55vw, 54px);
		font-weight: 400;
		line-height: 1.05;
		letter-spacing: -0.026em;
		text-wrap: balance;
		animation: o1-rise 1s 0.25s backwards cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.where {
		position: absolute;
		right: var(--o1-gut);
		bottom: clamp(44px, 7.2vh, 72px);
		margin: 0;
		text-align: right;
		font-size: 13px;
		line-height: 1.45;
		color: var(--o1-ink-2);
		animation: o1-rise 1s 0.4s backwards cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.sep {
		display: none;
	}
	.cue {
		position: absolute;
		left: 50%;
		bottom: clamp(44px, 7.2vh, 72px);
		margin: 0;
		display: grid;
		justify-items: center;
		gap: 10px;
		transform: translateX(-50%);
		font-size: 10px;
		color: var(--o1-ink-2);
		animation: o1-rise 1s 0.7s backwards cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.cue i {
		position: relative;
		width: 1px;
		height: 30px;
		background: var(--o1-line);
		overflow: hidden;
	}
	.cue i::after {
		content: '';
		position: absolute;
		inset: 0;
		background: var(--o1-ink);
		animation: o1-cue 1.9s cubic-bezier(0.6, 0, 0.3, 1) infinite;
	}
	@keyframes o1-cue {
		0% {
			transform: translateY(-100%);
		}
		60%,
		100% {
			transform: translateY(100%);
		}
	}
	@keyframes o1-rise {
		from {
			opacity: 0;
			transform: translate3d(0, 14px, 0);
		}
	}

	/* Scene sentences */
	.line {
		margin: 0;
		font-size: clamp(24px, 2.5vw, 38px);
		font-weight: 400;
		line-height: 1.08;
		letter-spacing: -0.022em;
		text-wrap: balance;
		opacity: 0;
		visibility: hidden;
		will-change: transform, opacity;
	}
	.br {
		display: block;
	}
	.measure {
		position: absolute;
		left: var(--o1-gut);
		top: 50%;
		width: min(21rem, 30vw);
		transform: translateY(-50%);
	}
	.steps {
		display: flex;
		gap: 6px;
		margin: 44px 0 20px;
	}
	.steps i {
		width: 28px;
		height: 1px;
		background: var(--o1-line);
		transition: background 0.3s, height 0.3s;
	}
	.steps :global(i.on) {
		background: var(--o1-ink);
		height: 2px;
	}
	.cards {
		position: relative;
		height: 92px;
	}
	.card {
		position: absolute;
		inset: 0 auto auto 0;
		display: grid;
		gap: 7px;
		opacity: 0;
		visibility: hidden;
		will-change: transform, opacity;
	}
	.name {
		font-size: 22px;
		font-weight: 400;
		letter-spacing: -0.012em;
		line-height: 1.15;
	}
	.tag,
	.part {
		position: absolute;
		left: 0;
		top: 0;
		white-space: nowrap;
		opacity: 0;
		visibility: hidden;
		will-change: transform, opacity;
	}
	.part.hot::before {
		content: '';
		display: inline-block;
		width: 6px;
		height: 6px;
		margin-right: 7px;
		border-radius: 50%;
		background: var(--o1-amber);
		box-shadow: 0 0 0 1px var(--o1-ink);
		vertical-align: 1px;
	}

	/* Collection */
	.collect {
		position: absolute;
		left: 0;
		right: 0;
		top: clamp(84px, 11vh, 100px);
		text-align: center;
	}
	.cells {
		position: absolute;
		inset: 0;
		transform-origin: 0 0;
		opacity: 0;
		visibility: hidden;
		pointer-events: none;
	}
	.cell {
		position: absolute;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		gap: 8px;
		padding-bottom: 9px;
		font-size: 10px;
		color: var(--o1-ink-2);
	}
	.cell em {
		font-style: normal;
		white-space: nowrap;
	}
	/* Narrow upright phones: one line in a smaller size, so the name never climbs onto the model. */
	.cells:global(.narrow) .cell {
		padding-bottom: 4px;
		font-size: 8px;
		letter-spacing: 0;
	}
	/* The narrowest upright phones: up to two lines, under models drawn smaller and higher. */
	.cells:global(.wrap) .cell em {
		max-width: calc(100% - 10px);
		white-space: normal;
		line-height: 1.12;
		text-align: center;
	}
	/* Cells this small (a phone held sideways) have no room for a name under the model: the shelf
	   names beside each row label them instead. */
	.cells:global(.tight) .cell em {
		display: none;
	}
	.cell {
		will-change: transform;
	}
	/* Family names, shown once the grid has sorted itself. */
	.shelf {
		position: absolute;
		font-size: 10px;
		color: var(--o1-ink-2);
		white-space: nowrap;
		opacity: 0;
		transform: translate(-100%, -50%);
	}
	.shelf::after {
		content: '';
		position: absolute;
		left: calc(100% + 6px);
		top: 50%;
		width: 8px;
		height: 1px;
		background: var(--o1-line);
	}

	/* Opened */
	.opened {
		position: absolute;
		left: var(--o1-gut);
		top: calc(50% - 2.1em);
		width: min(19rem, 26vw);
	}

	/* Scene rail */
	.rail {
		position: absolute;
		right: var(--o1-gut);
		top: 50%;
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 12px;
		transform: translateY(-50%);
		color: var(--o1-ink-2);
	}
	.rail li {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 10px;
	}
	.rail span {
		opacity: 0;
		transform: translateX(6px);
		transition: opacity 0.35s, transform 0.35s;
	}
	.rail i {
		width: 12px;
		height: 1px;
		background: currentColor;
		opacity: 0.55;
		transition: width 0.35s, opacity 0.35s, background 0.35s;
	}
	.rail:global([data-scene='0']) li[data-i='0'] span,
	.rail:global([data-scene='1']) li[data-i='1'] span,
	.rail:global([data-scene='2']) li[data-i='2'] span,
	.rail:global([data-scene='3']) li[data-i='3'] span {
		opacity: 1;
		transform: none;
		color: var(--o1-ink);
	}
	.rail:global([data-scene='0']) li[data-i='0'] i,
	.rail:global([data-scene='1']) li[data-i='1'] i,
	.rail:global([data-scene='2']) li[data-i='2'] i,
	.rail:global([data-scene='3']) li[data-i='3'] i {
		width: 28px;
		opacity: 1;
		background: var(--o1-ink);
	}

	@media (max-width: 719px) {
		.hero {
			bottom: 92px;
		}
		.where {
			left: var(--o1-gut);
			right: auto;
			bottom: 40px;
			text-align: left;
			font-size: 12px;
		}
		.where br {
			display: none;
		}
		.sep {
			display: inline;
		}
		.cue {
			display: none;
		}
		.br {
			display: inline;
		}
		.measure {
			top: auto;
			bottom: 56px;
			width: calc(100% - var(--o1-gut) * 2);
			transform: none;
		}
		.steps {
			margin: 20px 0 14px;
		}
		.cards {
			height: 78px;
		}
		.name {
			font-size: 20px;
		}
		.collect {
			top: 78px;
		}
		.cell {
			gap: 5px;
			padding-bottom: 5px;
			font-size: 9px;
			letter-spacing: 0.03em;
		}
		.shelf {
			font-size: 9px;
			letter-spacing: 0.03em;
			transform: translate(-50%, -100%);
		}
		.shelf::after {
			display: none;
		}
		.opened {
			top: auto;
			bottom: 64px;
			width: calc(100% - var(--o1-gut) * 2);
		}
		.rail {
			display: none;
		}
	}
</style>
