<script lang="ts">
	// The pinned stage: one miniature city, four lenses, then the plan with projects and software.
	// Scrolling never moves the city off screen while the section lasts; it moves the camera and switches the lens.
	// Text chapters flow over the stage in a left column (desktop) or a lower sheet (phone).
	// Reduced motion / no WebGL: nothing is pinned; each chapter shows a still of its lens, then its text.
	import { onMount } from 'svelte';
	import {
		lenses,
		OPEN_END,
		PLAN_A,
		PLAN_LEN,
		TAIL,
		STAGE_SCREENS,
		T_MAX,
		palette,
		stills,
		exergySteps,
		type Weights
	} from './lenses.js';
	import { placeLabels, softwarePins, parcels, learnTargets, learnSource } from './city-data.js';
	import { lab, software } from '#lib/content.js';
	import LitSentence from './LitSentence.svelte';
	import MiniCity from './MiniCity.svelte';
	import Forecast from './Forecast.svelte';
	import type { CityHandle } from './city.js';

	let section: HTMLElement | undefined = $state();
	let canvas: HTMLCanvasElement | undefined = $state();
	let t = $state(0);
	let reduced = $state(false);
	let fallback = $state(false);
	let ready = $state(false);
	let planOn = $state(false);
	let still: Record<string, string> = $state({});

	let labelEls: HTMLElement[] = $state([]);
	let netEls: HTMLElement[] = $state([]);
	let uncEl: HTMLElement | undefined = $state();
	let sourceEl: HTMLElement | undefined = $state();
	let cardEls: HTMLElement[] = $state([]);
	let pinEls: HTMLElement[] = $state([]);
	let parcelEls: HTMLElement[] = $state([]);
	let legendEl: HTMLElement | undefined = $state();

	const targetNames = ['Office tower', 'Hospital', 'Apartments', 'House'];
	const netAnchors: { text: string; at: [number, number, number]; color: string }[] = [
		{ text: 'Heat under the streets', at: [-3.5, 0.15, 0], color: palette.heat },
		{ text: 'Power from the roofs', at: [-2.1, 7.4, 5.4], color: palette.power },
		{ text: 'Ground loop', at: [-10.9, 0.2, 11.4], color: palette.heat }
	];
	const parcelAnchors = parcels.map((p) => [p.x0 + 0.6, 0.1, p.z1 - 0.6] as [number, number, number]);
	const roofOf = (b: { x: number; z: number; h: number; kind: string }) =>
		[b.x, b.h + (b.kind === 'house' ? 1.3 : 0.3), b.z] as [number, number, number];

	const lensP = (a: number) => {
		const v = (t - (a - 0.55)) / 0.8;
		return v < 0 ? 0 : v > 1 ? 1 : v;
	};
	const active = $derived(lenses.findIndex((l) => t >= l.a - 0.15 && t < l.b - 0.05));
	const railOn = $derived(t > OPEN_END - 0.4 && t < PLAN_A + 0.2);
	const fill = (a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));

	const docsUrl = (name: string) => `https://bet-lab.github.io/${name}/`;
	const floor = $derived(Math.max(0, Math.min(1, (t - (T_MAX - 0.45)) / 0.45)));
	const sheetIdx = $derived(lenses.findIndex((l) => t >= l.a - 0.15 && t < l.b - 0.05));
	const colorOf = (id: string) =>
		id === 'exergy' ? palette.exHi : id === 'network' ? palette.heat : id === 'ml' ? palette.learn : palette.unc;
	const static_ = $derived(reduced || fallback);

	onMount(() => {
		const rq = matchMedia('(prefers-reduced-motion: reduce)');
		reduced = rq.matches;
		let city: CityHandle | undefined;
		let raf = 0;
		let scrollRaf = 0;
		let running = false;
		let inView = true;
		let last = performance.now();
		let ts = 0;
		let tRaw = 0;
		let disposed = false;

		const isPhone = () => innerWidth < 900;
		const layout = () => {
			const a = innerWidth / innerHeight;
			if (isPhone()) {
				const fit = Math.max(0.4, Math.min(1, a / 1.0));
				return { ox: 0, oy: -0.4, ox0: 0, oy0: -0.3, fit, fit0: Math.max(0.5, Math.min(1, a / 0.9)) };
			}
			// Short desktop windows: shrink the model so the opening index never sits on it.
			const fit = Math.max(0.5, Math.min(1, a / 1.5)) * Math.min(1, innerHeight / 900);
			return { ox: -0.34, oy: -0.02, ox0: -0.2, oy0: -0.17, fit, fit0: fit * 0.98 };
		};

		const readScroll = () => {
			scrollRaf = 0;
			if (!section) return;
			const r = section.getBoundingClientRect();
			tRaw = Math.max(-1, Math.min(T_MAX + 1, -r.top / innerHeight));
			t = tRaw;
		};
		const onScroll = () => {
			if (!scrollRaf) scrollRaf = requestAnimationFrame(readScroll);
		};

		const place = (el: HTMLElement | undefined, p: { x: number; y: number }, o: number, lift = 0) => {
			if (!el) return;
			el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${(p.y - lift).toFixed(1)}px, 0)`;
			el.style.opacity = o.toFixed(3);
			el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
		};

		const overlay = (w: Weights) => {
			if (!city) return;
			const c = city;
			const phone = isPhone();
			placeLabels.forEach((l, i) => place(labelEls[i], c.project(l.at, w.plan), w.open));
			netAnchors.forEach((l, i) => place(netEls[i], c.project(l.at, w.plan), w.net * Math.min(1, w.pNet * 2.2 - 0.3 * i)));
			place(uncEl, c.project([10, 8.6, 3.5], w.plan), w.unc * Math.min(1, w.pUnc * 2.5));
			place(sourceEl, c.project(roofOf(learnSource), w.plan), w.learn * Math.min(1, w.pLearn * 6));
			learnTargets.forEach((b, i) => {
				const arrive = (1 + 0.3 * i) / 2.6;
				const f = Math.max(0, Math.min(1, (w.pLearn - arrive) / 0.14));
				const show = phone && i > 1 ? 0 : 1;
				const r = roofOf(b);
				place(cardEls[i], c.project([r[0], Math.min(r[1], 7.5), r[2]], w.plan), w.learn * f * show, 18 * f);
			});
			if (legendEl) legendEl.style.opacity = w.ex.toFixed(3);
			softwarePins.forEach((p, i) => {
				const f = Math.max(0, Math.min(1, (w.pPlan - 0.12 - i * 0.07) / 0.15));
				place(pinEls[i], c.project(p.at, w.plan), w.plan * f * (1 - w.recede), 0);
			});
			parcelAnchors.forEach((a, i) => {
				const f = Math.max(0, Math.min(1, (w.pPlan - 0.05 - i * 0.06) / 0.15));
				place(parcelEls[i], c.project(a, w.plan), w.plan * f * (1 - w.recede));
			});
			const on = w.plan > 0.6;
			if (on !== planOn) planOn = on;
		};

		const resize = () => {
			if (!city || !canvas) return;
			city.resize(innerWidth, innerHeight, devicePixelRatio || 1, layout());
		};

		const loop = (now: number) => {
			raf = requestAnimationFrame(loop);
			const dt = Math.min(0.1, (now - last) / 1000);
			last = now;
			ts += (tRaw - ts) * (1 - Math.exp(-dt * 6.5));
			if (Math.abs(tRaw - ts) < 1e-4) ts = tRaw;
			const w = city!.frame(Math.max(0, Math.min(T_MAX, ts)), now / 1000);
			overlay(w);
		};
		const start = () => {
			if (running || !city || static_) return;
			running = true;
			last = performance.now();
			raf = requestAnimationFrame(loop);
		};
		const stop = () => {
			running = false;
			cancelAnimationFrame(raf);
		};
		const sync = () => (inView && !document.hidden ? start() : stop());

		const io = new IntersectionObserver((es) => {
			inView = es[0].isIntersecting;
			sync();
		});

		(async () => {
			try {
				const probe = document.createElement('canvas');
				if (!probe.getContext('webgl2') && !probe.getContext('webgl')) throw new Error('no webgl');
				const { createCity } = await import('./city.js');
				if (disposed) return;
				if (rq.matches) {
					const off = document.createElement('canvas');
					const c = createCity(off, { preserve: true });
					const phone = isPhone();
					const w = phone ? 780 : 1200;
					const h = phone ? 640 : 760;
					const out: Record<string, string> = {};
					for (const s of stills) out[s.key] = c.snapshot(s.t, w, h, { ox: 0, oy: -0.02, ox0: 0, oy0: 0, fit: 1, fit0: 1 });
					c.dispose();
					still = out;
					ready = true;
					return;
				}
				if (!canvas) return;
				city = createCity(canvas);
				resize();
				readScroll();
				ts = tRaw;
				ready = true;
				io.observe(section!);
				sync();
			} catch {
				fallback = true;
			}
		})();

		readScroll();
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', resize);
		document.addEventListener('visibilitychange', sync);
		const onRq = () => location.reload();
		rq.addEventListener('change', onRq);

		return () => {
			disposed = true;
			stop();
			cancelAnimationFrame(scrollRaf);
			io.disconnect();
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', resize);
			document.removeEventListener('visibilitychange', sync);
			rq.removeEventListener('change', onRq);
			city?.dispose();
		};
	});
</script>

<section
	class="stage"
	class:static={static_}
	class:ready
	bind:this={section}
	style:--screens={STAGE_SCREENS}
	style:--open={OPEN_END}
	style:--lens={lenses[0].b - lenses[0].a}
	style:--plan={PLAN_LEN}
	style:--tail={TAIL}
	aria-label="One city, four lenses"
>
	<div class="sticky">
		{#if !static_}
			<canvas bind:this={canvas} aria-hidden="true"></canvas>
			<div class="overlay" aria-hidden="true">
				{#each placeLabels as l, i (l.text)}
					<span class="tag" bind:this={labelEls[i]}>{l.text}</span>
				{/each}
				{#each netAnchors as l, i (l.text)}
					<span class="tag lens-tag" bind:this={netEls[i]} style:--c={l.color}><i></i>{l.text}</span>
				{/each}
				<span class="tag lens-tag" bind:this={uncEl} style:--c={palette.unc}><i></i>one value becomes a spread</span>
				<span class="tag lens-tag" bind:this={sourceEl} style:--c={palette.learn}><i></i>learned here</span>
				{#each learnTargets as b, i (b.id)}
					<span class="fcard" bind:this={cardEls[i]}>
						<span class="fhead"><b>{targetNames[i]}</b><small>model from the school</small></span>
						<Forecast seed={i * 1.7 + 0.4} color={palette.learn} />
						<span class="fkey"><span><i class="k-obs"></i>observed</span><span><i class="k-fc"></i>forecast</span><span><i class="k-band"></i>band</span></span>
					</span>
				{/each}
				{#each parcels as p, i (p.id)}
					<span class="parcel-tag" bind:this={parcelEls[i]}>{p.label}<em>placeholder</em></span>
				{/each}
			</div>
			<div class="pins" inert={!planOn}>
				{#each softwarePins as p, i (p.name)}
					<a class="pin" bind:this={pinEls[i]} href={docsUrl(p.name)} tabindex={planOn ? 0 : -1} style:--stem="{[64, 118, 86, 100][i]}px">
						<span class="pin-label"><small>software</small>{p.name}<span aria-hidden="true"> ↗</span></span>
						<span class="stem" aria-hidden="true"></span>
					</a>
				{/each}
			</div>
			<div class="legend" bind:this={legendEl} aria-hidden="true">
				<span class="lg-title">Quality of energy <span>illustrative</span></span>
				<span class="steps">{#each exergySteps as c (c)}<i style:background={c}></i>{/each}</span>
				<span class="ends"><em>high</em><em>low</em></span>
				<span class="note">Measured from the plant room along the pipes. Rooftop power stays high-grade.</span>
			</div>
			<nav class="rail" class:on={railOn} aria-label="Lenses">
				{#each lenses as l, i (l.id)}
					<a href="#{l.anchor}" class:active={active === i} style:--c={colorOf(l.id)}>
						<span class="n">{l.n}</span>
						<em>{l.label.replace('the ', '').replace(' lens', '')}</em>
						<span class="meter"><span style:transform="scaleX({fill(l.a - 0.3, l.b - 0.3)})"></span></span>
					</a>
				{/each}
			</nav>
			<div class="msheet" class:on={sheetIdx >= 0} aria-hidden="true">
				{#each lenses as l, i (l.id)}
					<div class="mcap" class:on={sheetIdx === i}>
						<p class="kicker"><span class="n">{l.n}</span><em>{l.label}</em><span class="msw" style:background={colorOf(l.id)}></span></p>
						<LitSentence text={l.sentence} p={lensP(l.a)} />
						<p class="topic"><span>Research theme</span>{l.topic}</p>
					</div>
				{/each}
			</div>
			{#if !ready}<div class="loading" aria-hidden="true"></div>{/if}
		{/if}
		<p class="illus" style:opacity={static_ ? 1 : Math.max(0, 1 - floor * 2)}>Illustrative city · not a real place, not lab data</p>
	</div>

	<div class="flow">
		<header class="chapter opening">
			{#if static_}
				<div class="still">
					{#if still.open}<img src={still.open} alt="An illustrative miniature city on a plinth: homes, offices, a school, a hospital, a plant room with storage tanks, rooftop solar panels and a ground loop." />{:else}<MiniCity title="An illustrative miniature city on a plinth" />{/if}
				</div>
			{/if}
			<div class="open-copy">
				<p class="kicker"><span class="sq" aria-hidden="true"></span><em>{lab.fullName}</em></p>
				<h1>One city,<br />seen four ways.</h1>
				<p class="lede">
					betlab improves buildings, cities and energy systems with data science, Bayesian statistics and AI. Scroll, and the same
					city changes lens.
				</p>
			</div>
			<nav class="lens-index" aria-label="The four lenses">
				{#each lenses as l (l.id)}
					<a href="#{l.anchor}">
						<span class="n">{l.n}</span>
						<span class="sw" style:background={l.id === 'exergy' ? `linear-gradient(90deg, ${palette.exHi}, ${palette.exLo})` : l.id === 'network' ? palette.heat : l.id === 'ml' ? palette.learn : palette.unc}></span>
						<span class="t">{l.topic}</span>
					</a>
				{/each}
			</nav>
		</header>

		{#each lenses as l, i (l.id)}
			<article class="chapter lens" id={l.anchor}>
				{#if i === 0}<span id="research" class="anchor" aria-hidden="true"></span>{/if}
				{#if static_}
					<div class="still">
						{#if still[l.id]}<img src={still[l.id]} alt="The same city through {l.label}." />{/if}
					</div>
				{/if}
				<div class="cap">
					<p class="kicker"><span class="n">{l.n}</span><em>{l.label}</em></p>
					<LitSentence tag="h2" text={l.sentence} p={static_ ? 1 : lensP(l.a)} />
					<p class="topic"><span>Research theme</span>{l.topic}</p>
				</div>
			</article>
		{/each}

		<article class="chapter plan" id="projects">
			{#if static_}
				<div class="still">
					{#if still.plan}<img src={still.plan} alt="The city pressed flat into a plan with hatched parcels and pins." />{/if}
				</div>
			{/if}
			<div class="cap plan-cap" id="software" style:opacity={static_ ? 1 : Math.max(0, 1 - floor * 2)}>
				<p class="kicker"><span class="n">05</span><em>projects and software</em></p>
				<h2>Everything we build lands on the same city.</h2>
				<div class="plan-cols">
					<div>
						<h3>Software</h3>
						<ul>
							{#each software as s (s)}
								<li><a href={docsUrl(s)}>{s}<span aria-hidden="true"> ↗</span></a></li>
							{/each}
						</ul>
					</div>
					<div>
						<h3>Projects</h3>
						<ul class="ph">
							{#each parcels as p (p.id)}
								<li>{p.label} <em>placeholder</em></li>
							{/each}
						</ul>
					</div>
				</div>
			</div>
		</article>
		<div class="tail" aria-hidden="true"></div>
	</div>
</section>


<style>
	.stage {
		position: relative;
		height: calc(var(--screens) * 100svh);
	}
	.sticky {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		background: var(--paper);
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.loading {
		position: absolute;
		inset: 0;
		background: var(--paper);
	}
	.flow {
		position: relative;
		margin-top: -100svh;
		pointer-events: none;
	}
	.chapter {
		position: relative;
	}
	.opening {
		height: calc(var(--open) * 100svh);
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: end;
		gap: 32px;
		padding: 0 var(--gutter) 56px;
	}
	.lens {
		display: flow-root;
		height: calc(var(--lens) * 100svh);
		padding: 0 var(--gutter);
	}
	.plan {
		display: flow-root;
		height: calc(var(--plan) * 100svh);
		padding: 0 var(--gutter);
	}
	.tail {
		height: calc(var(--tail) * 100svh);
	}
	.anchor {
		position: absolute;
		top: 0;
	}

	.open-copy {
		pointer-events: auto;
		max-width: 780px;
	}
	.kicker {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 18px;
		font: 400 12px/1 var(--mono);
		color: var(--ink-2);
	}
	.kicker em {
		font: italic 300 20px/1.2 var(--serif);
		letter-spacing: 0;
	}
	.kicker .n {
		display: inline-grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border: 1px solid var(--ink);
		font-weight: 500;
	}
	.sq {
		width: 10px;
		height: 10px;
		background: var(--ink);
	}
	h1 {
		margin: 0;
		font: 400 var(--display) / 0.95 var(--sans);
		letter-spacing: -0.048em;
		color: var(--ink);
	}
	.lede {
		margin: 22px 0 0;
		max-width: 520px;
		font: 400 17px/1.5 var(--sans);
		color: var(--ink-2);
	}
	.lens-index {
		pointer-events: auto;
		display: grid;
		grid-template-columns: 1fr;
		width: 340px;
		border-top: 1px solid var(--line-strong);
	}
	.lens-index a {
		display: grid;
		grid-template-columns: 28px 18px 1fr;
		align-items: center;
		gap: 10px;
		padding: 11px 0;
		border-bottom: 1px solid var(--line);
		color: var(--ink);
		text-decoration: none;
		font: 400 14px/1.3 var(--sans);
		letter-spacing: -0.01em;
	}
	.lens-index a:hover .t {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.lens-index .n {
		font: 500 12px/1 var(--mono);
		color: var(--muted);
	}
	.lens-index .sw {
		width: 14px;
		height: 14px;
	}

	.cap {
		pointer-events: auto;
		position: sticky;
		top: 22svh;
		margin-top: 30svh;
		width: min(440px, 36vw);
		padding: 28px 28px 30px;
		background: color-mix(in srgb, var(--paper) 88%, transparent);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
		border: 1px solid var(--line);
	}
	.cap :global(h2) {
		margin: 0;
		font: 400 var(--lens-size) / 1.16 var(--sans);
		letter-spacing: -0.03em;
		color: var(--ink);
	}
	.topic {
		margin: 26px 0 0;
		padding-top: 14px;
		border-top: 1px solid var(--line);
		font: 500 15px/1.35 var(--sans);
		color: var(--ink);
	}
	.topic span {
		display: block;
		margin-bottom: 4px;
		font: 400 12px/1 var(--mono);
		color: var(--muted);
	}

	.plan-cap {
		width: min(520px, 40vw);
	}
	.plan-cap h2 {
		font-size: clamp(28px, 2.7vw, 40px) !important;
	}
	.plan-cols {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 24px;
		margin-top: 24px;
		padding-top: 16px;
		border-top: 1px solid var(--line);
	}
	.plan-cols h3 {
		margin: 0 0 8px;
		font: 400 12px/1 var(--mono);
		color: var(--muted);
	}
	.plan-cols ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.plan-cols li {
		padding: 6px 0;
		font: 500 15px/1.3 var(--sans);
	}
	.plan-cols a {
		color: var(--ink);
		text-underline-offset: 3px;
	}
	.ph li {
		color: var(--ink-2);
	}
	.ph em,
	.parcel-tag em {
		margin-left: 6px;
		font: italic 400 14px/1 var(--serif);
		color: var(--muted);
	}

	/* ---- overlay on the city */
	.overlay,
	.pins {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.tag,
	.fcard,
	.parcel-tag,
	.pin {
		position: absolute;
		left: 0;
		top: 0;
		visibility: hidden;
		will-change: transform, opacity;
	}
	.tag {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin: -40px 0 0 -6px;
		padding: 3px 7px 4px;
		background: #fbfcfa;
		border: 1px solid var(--ink);
		font: italic 400 14px/1.05 var(--serif);
		letter-spacing: 0.005em;
		color: var(--ink);
		white-space: nowrap;
	}
	.tag::after {
		content: '';
		position: absolute;
		left: 6px;
		top: 100%;
		width: 1px;
		height: 16px;
		background: var(--ink);
	}
	.tag::before {
		content: '';
		position: absolute;
		left: 4px;
		top: calc(100% + 15px);
		width: 5px;
		height: 5px;
		background: var(--ink);
	}
	.tag i {
		width: 7px;
		height: 7px;
	}
	.lens-tag i {
		background: var(--c);
	}
	.fcard {
		display: grid;
		gap: 7px;
		margin: -132px 0 0 -82px;
		padding: 10px 12px 9px;
		background: #fbfcfa;
		border: 1px solid var(--ink);
		color: var(--ink);
	}
	.fhead {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		padding-bottom: 6px;
		border-bottom: 1px solid var(--line);
		font: 500 12px/1 var(--sans);
		letter-spacing: -0.005em;
	}
	.fhead small {
		font: 400 9.5px/1 var(--mono);
		color: var(--muted);
	}
	.fkey {
		display: flex;
		gap: 10px;
		font: 400 9.5px/1 var(--mono);
		color: var(--muted);
	}
	.fkey span {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.fkey i {
		display: inline-block;
		width: 12px;
		height: 0;
		border-top: 1.2px solid var(--ink);
	}
	.fkey .k-fc {
		border-top: 1.4px dashed var(--learn-c);
	}
	.fkey .k-band {
		height: 6px;
		border: 0;
		background: color-mix(in srgb, var(--learn-c) 24%, transparent);
	}
	.parcel-tag {
		margin: -30px 0 0 0;
		padding: 6px 10px;
		background: var(--ink);
		color: var(--paper);
		font: 500 13px/1 var(--sans);
		white-space: nowrap;
	}
	.parcel-tag em {
		color: #b8c2c8;
	}
	.pin {
		pointer-events: auto;
		color: var(--ink);
		text-decoration: none;
	}
	.pin-label {
		position: absolute;
		bottom: var(--stem);
		left: -16px;
		display: grid;
		gap: 3px;
		padding: 8px 12px 9px;
		background: #fbfcfa;
		border: 1px solid var(--ink);
		font: 500 14px/1 var(--sans);
		white-space: nowrap;
	}
	.pin-label small {
		font: 400 10px/1 var(--mono);
		color: var(--muted);
	}
	.pin:hover .pin-label,
	.pin:focus-visible .pin-label {
		background: var(--ink);
		color: var(--paper);
	}
	.pin:focus-visible {
		outline: none;
	}
	.pin:focus-visible .pin-label {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.stem {
		position: absolute;
		left: 0;
		bottom: 0;
		width: 1px;
		height: var(--stem);
		background: var(--ink);
	}
	.stem::after {
		content: '';
		position: absolute;
		left: -4px;
		bottom: -4px;
		width: 9px;
		height: 9px;
		background: var(--ink);
		transform: rotate(45deg) scaleY(0.6);
	}

	.legend {
		position: absolute;
		right: var(--gutter);
		bottom: 56px;
		width: 260px;
		opacity: 0;
		display: grid;
		gap: 6px;
		pointer-events: none;
	}
	.legend {
		padding: 12px 14px 12px;
		background: color-mix(in srgb, var(--paper) 90%, transparent);
		border: 1px solid var(--line);
	}
	.lg-title {
		display: flex;
		justify-content: space-between;
		font: 500 12px/1 var(--sans);
		color: var(--ink);
	}
	.lg-title span {
		font: 400 10px/1 var(--mono);
		color: var(--muted);
	}
	.steps {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 2px;
		margin-top: 4px;
	}
	.steps i {
		height: 9px;
	}
	.legend .ends {
		display: flex;
		justify-content: space-between;
		font: italic 400 14px/1 var(--serif);
		color: var(--ink);
	}
	.legend .note {
		font: 400 11px/1.4 var(--mono);
		color: var(--muted);
	}

	.rail {
		position: absolute;
		right: var(--gutter);
		top: 50%;
		transform: translate(12px, -50%);
		display: grid;
		gap: 2px;
		width: 188px;
		padding: 6px 14px 8px;
		background: color-mix(in srgb, var(--paper) 90%, transparent);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
		border: 1px solid var(--line);
		opacity: 0;
		transition:
			opacity 0.4s,
			transform 0.4s;
	}
	.rail.on {
		opacity: 1;
		transform: translate(0, -50%);
	}
	.rail:not(.on) {
		pointer-events: none;
	}
	.rail a {
		display: grid;
		grid-template-columns: 26px 1fr;
		gap: 4px 6px;
		padding: 8px 0;
		color: var(--muted);
		text-decoration: none;
	}
	.rail a.active {
		color: var(--ink);
	}
	.rail .n {
		font: 500 11px/1.3 var(--mono);
	}
	.rail em {
		font: italic 400 17px/1.1 var(--serif);
	}
	.rail .meter {
		grid-column: 1 / -1;
		height: 2px;
		background: var(--line);
		overflow: hidden;
	}
	.rail .meter span {
		display: block;
		height: 100%;
		background: var(--c);
		transform-origin: 0 50%;
	}

	.illus {
		position: absolute;
		right: var(--gutter);
		top: 80px;
		margin: 0;
		padding: 4px 6px;
		background: color-mix(in srgb, var(--paper) 85%, transparent);
		font: 400 11px/1 var(--mono);
		color: var(--muted);
	}

	.msheet {
		display: none;
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		min-height: 40svh;
		padding: 18px 16px 44px;
		background: color-mix(in srgb, var(--paper) 95%, transparent);
		border-top: 1px solid var(--ink);
		transform: translateY(100%);
		transition: transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.msheet.on {
		transform: none;
	}
	.mcap {
		position: absolute;
		left: 16px;
		right: 16px;
		top: 18px;
		opacity: 0;
		transform: translateY(10px);
		transition:
			opacity 0.35s,
			transform 0.35s;
	}
	.mcap.on {
		opacity: 1;
		transform: none;
	}
	.mcap :global(.lit) {
		margin: 0;
		font: 400 21px/1.2 var(--sans);
		letter-spacing: -0.025em;
		color: var(--ink);
	}
	.mcap .kicker {
		margin-bottom: 12px;
	}
	.msw {
		width: 10px;
		height: 10px;
		margin-left: auto;
	}

	/* The papers chapter rises over the receding city instead of waiting for the stage to release. */
	.stage:not(.static) + :global(.papers) {
		margin-top: -50svh;
		z-index: 2;
	}

	/* ---- static (reduced motion or no WebGL): a plain sequence, nothing pinned */
	.static {
		height: auto;
	}
	.static .sticky {
		position: relative;
		height: auto;
		overflow: visible;
		background: none;
	}
	.static .illus {
		position: static;
		padding: 96px var(--gutter) 0;
	}
	.static .flow {
		margin-top: 0;
		pointer-events: auto;
	}
	.static .opening,
	.static .lens,
	.static .plan {
		height: auto;
		display: block;
		padding: 24px var(--gutter) 72px;
	}
	.static .cap {
		position: static;
		margin-top: 24px;
		width: auto;
		max-width: 640px;
		background: none;
		backdrop-filter: none;
		-webkit-backdrop-filter: none;
		border: 0;
		padding: 0;
	}
	.static .lens-index {
		margin-top: 32px;
	}
	.still img,
	.still :global(svg) {
		display: block;
		width: 100%;
		max-width: 1100px;
		height: auto;
		margin: 0 auto;
	}

	/* ---- phone */
	@media (max-width: 899px) {
		.opening {
			grid-template-columns: 1fr;
			align-content: end;
			padding-bottom: 28px;
			gap: 20px;
		}
		.lens-index {
			width: auto;
			grid-template-columns: 1fr 1fr;
			column-gap: 12px;
		}
		.lens-index a {
			grid-template-columns: 22px 12px 1fr;
			font-size: 12px;
			gap: 6px;
			padding: 8px 0;
		}
		.lens-index .sw {
			width: 10px;
			height: 10px;
		}
		.lede {
			font-size: 15px;
			margin-top: 14px;
		}
		.lens .cap {
			position: absolute;
			width: 1px;
			height: 1px;
			margin: 0;
			padding: 0;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.msheet {
			display: block;
		}
		.cap,
		.plan-cap {
			width: auto;
			top: 50svh;
			margin-top: 50svh;
			padding: 18px 18px 20px;
			background: color-mix(in srgb, var(--paper) 94%, transparent);
		}
		.cap :global(h2) {
			font-size: 21px;
		}
		.topic {
			margin-top: 14px;
			font-size: 13px;
		}
		.plan-cap h2 {
			font-size: 22px !important;
		}
		.plan-cols {
			margin-top: 12px;
			gap: 12px;
		}
		.plan-cols li {
			font-size: 13px;
			padding: 4px 0;
		}
		.rail {
			top: 64px;
			left: 16px;
			right: 16px;
			width: auto;
			transform: translate(0, -8px);
			grid-template-columns: repeat(4, 1fr);
			gap: 8px;
		}
		.rail.on {
			transform: none;
		}
		.rail a {
			grid-template-columns: 1fr;
			padding: 4px 0;
		}
		.rail em {
			font-size: 13px;
		}
		.rail .n {
			display: none;
		}
		.illus {
			top: 104px;
			right: 12px;
			font-size: 10px;
		}
		.legend {
			left: 16px;
			right: auto;
			top: 136px;
			bottom: auto;
			width: 200px;
		}
		.legend .note {
			display: none;
		}
		.tag {
			font-size: 12px;
			padding: 3px 6px 4px;
		}
		.pin-label {
			font-size: 11px;
			padding: 6px 8px;
			bottom: calc(var(--stem) * 0.7);
		}
		.stem {
			height: calc(var(--stem) * 0.7);
		}
		.parcel-tag {
			font-size: 11px;
		}
		.static .illus {
			padding-top: 80px;
		}
	}
</style>
