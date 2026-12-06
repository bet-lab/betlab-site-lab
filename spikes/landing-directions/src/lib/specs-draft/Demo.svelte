<script lang="ts">
	import { untrack } from 'svelte';
	// Draft: one looping demo per glossary term. Two stand-in scenes (A: dark sky with a sun, B: pale
	// street with two towers) are reused by every transition, so only the transition differs. The
	// scroll demos draw a small scrollbar on the right: its thumb is the pretend scroll position.
	import {
		axesAt,
		camAt,
		drawDither,
		drawDuotone,
		drawFlyThrough,
		drawGradientWipe,
		drawGrain,
		drawHalftone,
		drawOrbit,
		drawStipple,
		HOLD_SPAN,
		holdProgress,
		holdScrollAt,
		scrollAt,
		seedParticles,
		snapAt,
		stepParticles,
		onScreen,
		ticker,
		typedAt,
		typeTimes,
		WHEEL_MAX,
		wheelAt
	} from './demos.js';

	let { kind }: { kind: string } = $props();

	const SCROLLERS = ['scrub', 'trigger', 'pin', 'parallax', 'scrollytelling', 'hide-on-scroll'];
	const CANVAS_LOOP = ['grain', 'particles', 'flow-field', 'gradient-wipe', 'fly-through', 'orbit'];
	const CANVAS_STILL = ['halftone', 'stippling', 'dithering', 'duotone', 'spot-color'];
	// Driven by time from script (their own paths in demos.ts) rather than by CSS keyframes.
	const TIMED = ['hold', 'smooth-scroll', 'snap', 'typewriter', 'variable-font', 'dolly', 'truck'];
	const live = $derived(SCROLLERS.includes(kind) || CANVAS_LOOP.includes(kind) || TIMED.includes(kind));

	let t = $state(0);
	let canvas: HTMLCanvasElement | undefined = $state();

	// Scroll-triggered: fires once when the thumb passes the mark going down, resets near the top.
	// State, not a plain variable: while it is -1 the derived below never reads `t`, so it must
	// depend on this to wake up when the mark is passed.
	let firedAt = $state(-1);
	let prevP = 0;
	let lastGrain = 0;
	// Hide-on-scroll: the header hides on the way down and comes back on any scroll up.
	let hdrHidden = $state(false);
	// The kind of a demo never changes after it is made; read it once for the particle count.
	const partCount = untrack(() => (kind === 'flow-field' ? 420 : 520));
	const parts = seedParticles(partCount);

	const frame = (s: number) => {
		t = s;
		const pp = scrollAt(s);
		if (prevP < 0.5 && pp >= 0.5 && firedAt < 0) firedAt = s;
		if (pp < 0.12) firedAt = -1;
		if (kind === 'hide-on-scroll') {
			const dp = pp - prevP;
			if (pp < 0.08) hdrHidden = false;
			else if (dp > 0.0006) hdrHidden = true;
			else if (dp < -0.0006) hdrHidden = false;
		}
		prevP = pp;
		if (!canvas) return;
		// Time restarts when the demo starts again (after reduced motion, or off screen): redraw then too.
		if (kind === 'grain' && (s < lastGrain || s - lastGrain > 1 / 24)) {
			lastGrain = s;
			drawGrain(canvas, Math.floor(s * 24));
		} else if (kind === 'particles') stepParticles(canvas, parts, s, false);
		else if (kind === 'flow-field') stepParticles(canvas, parts, s, true);
		else if (kind === 'gradient-wipe') drawGradientWipe(canvas, s);
		else if (kind === 'fly-through') drawFlyThrough(canvas, s);
		else if (kind === 'orbit') drawOrbit(canvas, s);
	};
	const tick = ticker(frame);

	// Reduced motion: every script-driven demo draws one telling moment of its loop and stays still
	// (CSS demos pause on their own below). A list runs those frames in order and stays on the last
	// (a scroll trigger has to see the mark passed before it shows the fired state).
	const STILL_AT: Record<string, number | number[]> = {
		scrub: 2,
		trigger: [1.6, 2.6],
		pin: 2,
		parallax: 2,
		scrollytelling: 2,
		grain: 0.5,
		particles: 2,
		// Trails build up over frames: draw a short run of them from a cleared canvas.
		'flow-field': Array.from({ length: 30 }, (_, i) => 1 + i / 30),
		'gradient-wipe': 1.5,
		hold: 3,
		'smooth-scroll': 2.6,
		snap: 2.2,
		typewriter: 3.5,
		'variable-font': 1.65,
		dolly: 1.9,
		truck: 1.9,
		'hide-on-scroll': 0.2,
		'fly-through': 0.5,
		orbit: 1.5
	};
	let reduced = $state(false);
	let root: HTMLDivElement | undefined = $state();
	$effect(() => {
		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		const on = () => {
			reduced = mq.matches;
			// CSS demos pause under reduced motion (below). Turned on while one runs, it would stop on
			// whatever frame it was at (a fade on black): put each back on its first frame, where a
			// page opened with reduced motion shows it.
			if (reduced) for (const a of root?.getAnimations({ subtree: true }) ?? []) a.currentTime = 0;
		};
		on();
		mq.addEventListener('change', on);
		return () => mq.removeEventListener('change', on);
	});
	const still = $derived(reduced && kind in STILL_AT);
	$effect(() => {
		if (!still) return;
		const at = [STILL_AT[kind]].flat();
		const draw = () =>
			untrack(() => {
				// Start from nothing: the moving demo may have left a trigger fired, a header hidden, a
				// later grain frame, particles moved on, or a picture on the canvas that the still would
				// otherwise keep — so the still is the same however long the demo ran before.
				prevP = 0;
				firedAt = -1;
				hdrHidden = false;
				lastGrain = -1;
				seedParticles(partCount).forEach((q, i) => Object.assign(parts[i], q));
				canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
				at.forEach(frame);
			});
		draw();
		if (!canvas) return;
		const ro = new ResizeObserver(draw);
		ro.observe(canvas);
		return () => ro.disconnect();
	});

	const p = $derived(scrollAt(t));
	const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
	const trigK = $derived(firedAt < 0 || t < firedAt ? 0 : ease((t - firedAt) / 0.9));
	const pct = (x: number) => `${Math.round(x * 100)}%`;

	// Pinning: the page moves 2.2 screens; section B pins at the top for 1 screen of scroll.
	const y = $derived(p * 2.2);
	const pinOff = $derived(Math.min(1, Math.max(0, y - 0.6)));
	const pinned = $derived(y > 0.6 && y < 1.6);
	const q = $derived(pinOff);

	// Scrollytelling: which of three steps is on.
	const step = $derived(p < 0.33 ? 0 : p < 0.72 ? 1 : 2);

	// Hold: the scroll keeps going; the sequence stops for a stretch of it.
	const hp = $derived(holdScrollAt(t));
	const hk = $derived(holdProgress(hp));
	const held = $derived(hp >= HOLD_SPAN[0] && hp <= HOLD_SPAN[1]);

	// Smooth scroll, snap: page positions in screens / sections.
	const wheel = $derived(wheelAt(t));
	const snapPos = $derived(snapAt(t));

	// Typewriter.
	const TYPED = 'Heat moves through rooms';
	const typeAt = typeTimes(TYPED);
	const typed = $derived(typedAt(t, typeAt));

	// Variable font.
	const axes = $derived(axesAt(t));

	// Dolly / truck: one layered street; each layer sits at a depth z (the towers at 4). A dolly
	// moves the camera forward, so a layer grows by z / (z − d): near layers far more than far
	// ones. A zoom scales the picture, so every layer grows alike (matched here to the towers).
	// A truck moves the camera sideways, so a layer shifts by 1 / z; a pan turns the camera, so
	// every layer shifts alike.
	const cam = $derived(camAt(t));
	const DOLLY = 1.1;
	const TRUCK = 56;
	const layerT = (z: number) => {
		const { mode, k } = cam;
		if (kind === 'dolly') return `scale(${mode === 0 ? z / (z - k * DOLLY) : 1 + k * (4 / (4 - DOLLY) - 1)})`;
		return `translateX(${-k * (mode === 0 ? TRUCK / z : TRUCK / 4)}cqi)`;
	};

	// A plain article page (fractions of one screen) for the page-scroll demos.
	const PAGE = [
		{ y: 0.08, k: 'h' },
		{ y: 0.22, k: 'l' },
		{ y: 0.29, k: 'l' },
		{ y: 0.36, k: 's' },
		{ y: 0.48, k: 'img a' },
		{ y: 0.9, k: 'l' },
		{ y: 0.97, k: 'l' },
		{ y: 1.04, k: 's' },
		{ y: 1.16, k: 'img b' },
		{ y: 1.58, k: 'l' },
		{ y: 1.65, k: 'l' },
		{ y: 1.72, k: 's' },
		{ y: 1.84, k: 'l' }
	];

	$effect(() => {
		if (!canvas || !CANVAS_STILL.includes(kind)) return;
		const c = canvas;
		const draw = () => {
			if (kind === 'halftone') drawHalftone(c);
			else if (kind === 'spot-color') drawHalftone(c, '#00727c', '#f3efe6');
			else if (kind === 'stippling') drawStipple(c);
			else if (kind === 'dithering') drawDither(c);
			else if (kind === 'duotone') drawDuotone(c);
		};
		draw();
		const ro = new ResizeObserver(draw);
		ro.observe(c);
		return () => ro.disconnect();
	});

	// Morph: 14 dots from a ring to a wave.
	const dots = Array.from({ length: 14 }, (_, i) => {
		const a = (i / 14) * Math.PI * 2;
		return {
			ax: 50 + 22 * Math.cos(a),
			ay: 50 + 34 * Math.sin(a),
			bx: 12 + (i / 13) * 76,
			by: 50 + 22 * Math.sin((i / 13) * Math.PI * 2)
		};
	});
</script>

{#snippet sceneA(cls = '')}
	<div class="scene sa {cls}"><span class="sun"></span><span class="hill"></span></div>
{/snippet}
{#snippet sceneB(cls = '')}
	<div class="scene sb {cls}"><span class="tw"></span><span class="tw t2"></span><span class="road"></span></div>
{/snippet}
{#snippet scrollbar(mark = false, at = -1, cls = '')}
	<div class="sbar {cls}" aria-hidden="true">
		{#if mark}<span class="mark"></span>{/if}
		<span class="thumb" style:top="{(at < 0 ? p : at) * 70}%"></span>
	</div>
{/snippet}
{#snippet page(pos: number, top = 0)}
	{#each PAGE as it, i (i)}
		<span class="pg {it.k}" style:top="{(top + it.y - pos) * 100}%"></span>
	{/each}
{/snippet}
{#snippet seg(names: string[], on: number)}
	<span class="seg">
		{#each names as nm, i (i)}<span class:on={on === i}>{nm}</span>{/each}
	</span>
{/snippet}
{#snippet street()}
	<div class="scene sb">
		<div class="dl" style:transform={layerT(40)}><span class="dsun"></span></div>
		<div class="dl" style:transform={layerT(10)}><span class="ridge"></span></div>
		<div class="dl" style:transform={layerT(4)}>
			{#each [[-58, 8, 30], [-16, 11, 46], [-3, 7, 30], [30, 9, 38], [62, 7, 26]] as [x, wd, ht], i (i)}
				<span class="dtw" class:t2={i % 2 === 0} style:left="calc(50% + {x}cqi)" style:width="{wd}cqi" style:height="{ht}%"></span>
			{/each}
			<span class="droad"></span>
		</div>
		<div class="dl" style:transform={layerT(1.6)}>
			{#each [-92, -38, 24, 78] as x (x)}<span class="pole" style:left="calc(50% + {x}cqi)"></span>{/each}
			<span class="dground"></span>
		</div>
	</div>
{/snippet}

<div class="demo" data-kind={kind} bind:this={root} {@attach onScreen} {@attach live && !still ? tick : () => {}}>
	{#if kind === 'cut' || kind === 'crossfade' || kind === 'dip'}
		{@render sceneA()}
		{@render sceneB('b-' + kind)}
		{#if kind === 'dip'}<div class="scene black"></div>{/if}
	{:else if kind === 'match-cut'}
		<div class="scene sa"><span class="ring fan"></span><span class="hill"></span></div>
		<div class="scene sb b-cut"><span class="ring wheel"></span><span class="road"></span></div>
	{:else if kind === 'wipe'}
		{@render sceneA()}
		{@render sceneB('b-wipe')}
		<span class="edge"></span>
	{:else if kind === 'mask-reveal'}
		{@render sceneA()}
		{@render sceneB('b-mask')}
	{:else if kind === 'zoom-through'}
		<div class="scene zwrap">
			{@render sceneA()}
			<span class="win"></span>
		</div>
		{@render sceneB('b-zoom')}
	{:else if kind === 'morph'}
		<div class="scene ink">
			{#each dots as d, i (i)}
				<span
					class="mdot"
					style:--ax="{d.ax}%"
					style:--ay="{d.ay}%"
					style:--bx="{d.bx}%"
					style:--by="{d.by}%"
				></span>
			{/each}
		</div>
	{:else if kind === 'easing'}
		<div class="scene paper lanes">
			{#each ['linear', 'ease-in', 'ease-out', 'ease-in-out'] as fn (fn)}
				<div class="lane">
					<span class="lab">{fn}</span>
					<span class="track"><span class="edot" style:animation-timing-function={fn}></span></span>
				</div>
			{/each}
		</div>
	{:else if kind === 'stagger'}
		<div class="scene paper bars">
			{#each Array(8) as _, i (i)}
				<span class="bar" style:animation-delay="{i * 0.09}s" style:height="{30 + ((i * 37) % 50)}%"></span>
			{/each}
		</div>
	{:else if kind === 'loop' || kind === 'ping-pong'}
		<div class="scene sa">
			<div class="strip {kind}">
				{#each Array(2) as _, k (k)}
					<span class="clouds">
						{#each Array(5) as _, i (i)}<span class="cloud" style:left="{i * 20 + 4}%" style:top="{22 + ((i * 29) % 40)}%"></span>{/each}
					</span>
				{/each}
			</div>
			<span class="hill"></span>
		</div>
	{:else if kind === 'draw-on'}
		<div class="scene paper">
			<svg viewBox="0 0 320 200" class="full">
				<path class="draw" pathLength="1" d="M20 150 C 80 150, 90 60, 150 70 S 230 160, 300 50" />
			</svg>
		</div>
	{:else if kind === 'leader-line'}
		<div class="scene photo">
			<span class="obj"></span>
			<svg viewBox="0 0 320 200" class="full">
				<line class="rule" x1="18" y1="64" x2="120" y2="64" />
				<path class="lead" pathLength="1" d="M120 64 L 160 64 L 206 110" />
				<circle class="tip" cx="206" cy="110" r="2.6" />
				<circle class="tipring" cx="206" cy="110" r="3" />
			</svg>
			<span class="llab">Cooling tower fan</span>
		</div>
	{:else if kind === 'text-reveal'}
		<div class="scene ink type">
			{#each ['Heat moves', 'through rooms,', 'streets and grids'] as line, i (i)}
				<span class="lmask"><span class="lin" style:animation-delay="{i * 0.12}s">{line}</span></span>
			{/each}
		</div>
	{:else if kind === 'text-swap'}
		<div class="scene ink type">
			<span class="slot">
				<span class="roll">
					<span>Cooling tower</span><span>Steam</span><span>Exhaust stack</span><span>Cooling tower</span>
				</span>
			</span>
		</div>
	{:else if kind === 'fade-up'}
		<div class="scene ink type">
			<span class="fu">Energy, comfort<br />and the grid</span>
		</div>
	{:else if kind === 'ping'}
		<div class="scene photo">
			<span class="pdot"></span><span class="pring"></span><span class="pring r2"></span>
		</div>
	{:else if CANVAS_STILL.includes(kind) || CANVAS_LOOP.includes(kind)}
		<canvas bind:this={canvas} class="full"></canvas>
	{:else if kind === 'overprint' || kind === 'additive-blend'}
		<div class="scene {kind === 'overprint' ? 'paper' : 'ink'} blend {kind}">
			<span class="disc d1"></span><span class="disc d2"></span><span class="disc d3"></span>
		</div>
	{:else if kind === 'bloom'}
		<div class="scene ink">
			<svg viewBox="0 0 320 200" class="full">
				<path class="glow" d="M20 140 C 90 140, 110 60, 170 70 S 250 130, 300 60" />
				<path class="core" d="M20 140 C 90 140, 110 60, 170 70 S 250 130, 300 60" />
			</svg>
			<span class="toggle"><span>블룸 끔</span><span>블룸 켬</span></span>
		</div>
	{:else if kind === 'dof' || kind === 'rack-focus'}
		<div class="scene sa {kind}">
			<span class="bokeh b1"></span><span class="bokeh b2"></span><span class="bokeh b3"></span>
			<span class="far"></span>
			<span class="near"></span>
		</div>
	{:else if kind === 'cinemagraph'}
		<div class="scene sa still">
			<span class="tower"></span>
			<span class="steam">
				{#each Array(6) as _, i (i)}<span class="puff" style:animation-delay="{i * 0.55}s" style:left="{40 + ((i * 17) % 22)}%"></span>{/each}
			</span>
			<span class="hill"></span>
		</div>
	{:else if kind === 'ken-burns'}
		<div class="scene kb">{@render sceneB()}</div>
	{:else if kind === 'scrim'}
		<div class="scene sbright">
			<span class="sun"></span>
			<span class="scr"></span>
			<span class="stext">Read the research</span>
			<span class="toggle dark"><span>스크림 없음</span><span>스크림 있음</span></span>
		</div>
	{:else if kind === 'printer-marks'}
		<div class="scene paper">
			<svg viewBox="0 0 320 200" class="full marks">
				<rect x="40" y="30" width="240" height="140" class="sheet" />
				<path d="M40 10 V22 M10 30 H32 M280 10 V22 M288 30 H310 M40 178 V190 M10 170 H32 M280 178 V190 M288 170 H310" />
				<g transform="translate(20 100)"><circle r="6" /><path d="M-10 0 H10 M0 -10 V10" /></g>
				<g transform="translate(300 100)"><circle r="6" /><path d="M-10 0 H10 M0 -10 V10" /></g>
				{#each ['#00a0c6', '#d6197a', '#f2c200', '#1d2026', '#00727c', '#9aa0a6'] as c, i (i)}
					<rect x={112 + i * 16} y="180" width="16" height="10" fill={c} stroke="none" />
				{/each}
			</svg>
		</div>
	{:else if kind === 'scrub' || kind === 'trigger'}
		<div class="scene paper vp">
			<span class="track2"><span class="fill" style:width={pct(kind === 'scrub' ? p : trigK)}></span></span>
			<span class="sdot" style:left="calc(10% + {(kind === 'scrub' ? p : trigK) * 72}%)"></span>
			<span class="readout"
				>스크롤 {pct(p)} · 진행 {pct(kind === 'scrub' ? p : trigK)}</span
			>
			{@render scrollbar(kind === 'trigger')}
		</div>
	{:else if kind === 'pin'}
		<div class="scene paper vp pinview">
			<div class="sec a" style:top="{(0 - y) * 100}%">
				<span class="ln"></span><span class="ln s"></span><span class="ln"></span>
			</div>
			<div class="sec b" style:top="{(0.6 - y + pinOff) * 100}%">
				{#each [0, 1, 2] as i (i)}
					<span class="pbar" style:height="{Math.min(1, Math.max(0, q * 3 - i)) * 60 + 6}%"></span>
				{/each}
				{#if pinned}<span class="tag">고정</span>{/if}
			</div>
			<div class="sec c" style:top="{(2.6 - y) * 100}%">
				<span class="ln"></span><span class="ln s"></span>
			</div>
			{@render scrollbar()}
		</div>
	{:else if kind === 'parallax'}
		<div class="scene vp px">
			<span class="layer far" style:transform="translateY({-p * 8}%)"></span>
			<span class="layer mid" style:transform="translateY({-p * 26}%)"></span>
			<span class="layer near" style:transform="translateY({-p * 60}%)"></span>
			{@render scrollbar()}
		</div>
	{:else if kind === 'scrollytelling'}
		<div class="scene paper vp story">
			<div class="cards" style:transform="translateY({-p * 62}%)">
				{#each ['한 건물', '한 구역', '한 도시'] as c, i (i)}
					<span class="card" class:on={step === i}>{c}</span>
				{/each}
			</div>
			<div class="fig s{step}"><span></span><span></span><span></span></div>
			{@render scrollbar()}
		</div>
	{:else if kind === 'fade'}
		{@render sceneA()}
		<div class="scene veil"></div>
	{:else if kind === 'push'}
		{@render sceneA('push-a')}
		{@render sceneB('push-b')}
	{:else if kind === 'typewriter'}
		<div class="scene ink type">
			<span class="typed">{TYPED.slice(0, typed.n)}<span class="caret" class:blink={!typed.active}></span></span>
		</div>
	{:else if kind === 'kinetic-type'}
		<div class="scene ink kin">
			{#each ['ROOMS', 'STREETS', 'GRIDS'] as w, i (i)}
				<span class="kw" style:--d={i % 2 ? -1 : 1} style:animation-delay="{i * 0.12}s">{w}</span>
			{/each}
		</div>
	{:else if kind === 'variable-font'}
		<div class="scene ink vf">
			<span class="vword" style:font-weight={axes.wght} style:font-stretch="{axes.wdth}%">Energy</span>
			<span class="vread">wght {Math.round(axes.wght)} · wdth {Math.round(axes.wdth)}</span>
		</div>
	{:else if kind === 'hold'}
		<div class="scene paper vp">
			<span class="track2"><span class="fill" style:width={pct(hk)}></span></span>
			<span class="sdot" class:held style:left="calc(10% + {hk * 72}%)"></span>
			<span class="readout">스크롤 {pct(hp)} · 진행 {pct(hk)}</span>
			{@render scrollbar(false, hp)}
		</div>
	{:else if kind === 'ambient'}
		<div class="scene sa amb">
			<span class="halo"></span><span class="sun"></span>
			{#each [[16, 26, -4], [30, 34, -20], [22, 42, -31]] as [top, dur, delay], i (i)}
				<span class="drift" style:top="{top}%" style:animation-duration="{dur}s" style:animation-delay="{delay}s"></span>
			{/each}
			<span class="hill"></span>
			{#each [[14, 82], [23, 79], [31, 84], [47, 80], [56, 86], [68, 81], [83, 85]] as [x, y], i (i)}
				<span class="lamp" style:left="{x}%" style:top="{y}%" style:animation-delay="{-i * 0.7}s"></span>
			{/each}
			{@render scrollbar(false, 0.35, 'dual')}
		</div>
	{:else if kind === 'hide-on-scroll'}
		<div class="scene paper vp hide">
			{@render page(p * 0.9, 0.18)}
			<div class="hdr" class:up={hdrHidden}>
				<span class="logo"></span><span class="nav"><span></span><span></span><span></span></span>
			</div>
			{@render scrollbar()}
		</div>
	{:else if kind === 'smooth-scroll'}
		<div class="scene paper ss">
			{#each [wheel.stepped, wheel.smooth] as pos, i (i)}
				<div class="pane">
					{@render page(pos)}
					<span class="plab">{i ? '관성' : '기본'}</span>
					{@render scrollbar(false, pos / WHEEL_MAX)}
				</div>
			{/each}
		</div>
	{:else if kind === 'snap'}
		<div class="scene vp">
			<div class="snsec sa" style:top="{-snapPos * 100}%"><span class="sun"></span><span class="hill"></span></div>
			<div class="snsec sb" style:top="{(1 - snapPos) * 100}%">
				<span class="tw"></span><span class="tw t2"></span><span class="road"></span>
			</div>
			<div class="snsec paper" style:top="{(2 - snapPos) * 100}%">{@render page(0, 0.04)}</div>
			{@render scrollbar(false, snapPos / 2, 'dual')}
		</div>
	{:else if kind === 'dolly' || kind === 'truck'}
		{@render street()}
		{@render seg(kind === 'dolly' ? ['돌리', '줌'] : ['트럭', '팬'], cam.mode)}
	{/if}
</div>

<style>
	.demo {
		position: relative;
		container-type: inline-size;
		aspect-ratio: 16 / 10;
		overflow: hidden;
		background: #11161c;
		isolation: isolate;
	}
	.scene,
	.full {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.paper {
		background: #f1ede4;
	}
	.ink {
		background: #12171d;
	}

	/* ── the two stand-in scenes ── */
	.sa {
		background: linear-gradient(#1c2a3a, #2f4458);
	}
	.sun {
		position: absolute;
		left: 58%;
		top: 26%;
		width: 18%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: #f4e7c8;
	}
	.hill {
		position: absolute;
		inset: 72% -10% -10% -10%;
		background: #0f1720;
		border-radius: 50% 50% 0 0 / 30% 30% 0 0;
	}
	.sb {
		background: linear-gradient(#efe6d6, #d9cdb8);
	}
	.tw {
		position: absolute;
		left: 24%;
		bottom: 18%;
		width: 14%;
		height: 56%;
		background: #2a2f37;
	}
	.tw.t2 {
		left: 44%;
		width: 10%;
		height: 38%;
		background: #4a515c;
	}
	.road {
		position: absolute;
		inset: 82% 0 0 0;
		background: #8b8172;
	}

	/* ── transitions (4.8 s loop: A, change, B, change back) ── */
	.b-cut {
		animation: k-cut 4.8s steps(1, end) infinite;
	}
	@keyframes k-cut {
		0% {
			opacity: 0;
		}
		50% {
			opacity: 1;
		}
		100% {
			opacity: 1;
		}
	}
	.b-crossfade {
		animation: k-xf 4.8s ease-in-out infinite;
	}
	@keyframes k-xf {
		0%,
		30% {
			opacity: 0;
		}
		50%,
		80% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
	.b-dip {
		animation: k-dipb 4.8s steps(1, end) infinite;
	}
	@keyframes k-dipb {
		0% {
			opacity: 0;
		}
		40% {
			opacity: 1;
		}
		90% {
			opacity: 0;
		}
		100% {
			opacity: 0;
		}
	}
	.black {
		background: #000;
		animation: k-dip 4.8s ease-in-out infinite;
	}
	@keyframes k-dip {
		0%,
		30% {
			opacity: 0;
		}
		40% {
			opacity: 1;
		}
		52%,
		80% {
			opacity: 0;
		}
		90% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
	.ring {
		position: absolute;
		left: 50%;
		top: 46%;
		width: 34%;
		aspect-ratio: 1;
		translate: -50% -50%;
		border-radius: 50%;
	}
	.fan {
		border: 3px solid #f4e7c8;
		background: repeating-conic-gradient(#f4e7c8 0 6deg, transparent 6deg 60deg);
		mask: radial-gradient(circle, #000 64%, transparent 65%);
		animation: k-spin 3s linear infinite;
	}
	.wheel {
		border: 6px solid #2a2f37;
		background: radial-gradient(circle, #2a2f37 0 12%, transparent 13%);
	}
	@keyframes k-spin {
		to {
			rotate: 360deg;
		}
	}
	.b-wipe {
		animation: k-wipe 4.8s ease-in-out infinite;
	}
	@keyframes k-wipe {
		0%,
		25% {
			clip-path: inset(0 100% 0 0);
		}
		45%,
		75% {
			clip-path: inset(0 0 0 0);
		}
		95%,
		100% {
			clip-path: inset(0 100% 0 0);
		}
	}
	.edge {
		position: absolute;
		top: 0;
		bottom: 0;
		width: 2px;
		background: #fff;
		animation: k-edge 4.8s ease-in-out infinite;
	}
	@keyframes k-edge {
		0%,
		25% {
			left: 0%;
			opacity: 0;
		}
		27% {
			opacity: 1;
		}
		45% {
			left: 100%;
			opacity: 1;
		}
		46%,
		74% {
			left: 100%;
			opacity: 0;
		}
		76% {
			opacity: 1;
		}
		95% {
			left: 0%;
			opacity: 1;
		}
		100% {
			left: 0%;
			opacity: 0;
		}
	}
	.b-mask {
		animation: k-mask 4.8s cubic-bezier(0.6, 0, 0.3, 1) infinite;
	}
	@keyframes k-mask {
		0%,
		25% {
			clip-path: circle(0% at 62% 40%);
		}
		50%,
		75% {
			clip-path: circle(90% at 62% 40%);
		}
		100% {
			clip-path: circle(0% at 62% 40%);
		}
	}
	.win {
		position: absolute;
		left: 63%;
		top: 40%;
		width: 9%;
		height: 13%;
		background: #efe6d6;
	}
	.zwrap {
		transform-origin: 67.5% 46.5%;
		animation: k-zoom 4.8s cubic-bezier(0.7, 0, 0.84, 0) infinite;
	}
	@keyframes k-zoom {
		0%,
		15% {
			transform: scale(1);
		}
		48% {
			transform: scale(12);
		}
		100% {
			transform: scale(12);
		}
	}
	.b-zoom {
		animation: k-zoomb 4.8s linear infinite;
	}
	@keyframes k-zoomb {
		0%,
		46% {
			opacity: 0;
		}
		50%,
		88% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}

	/* ── morph ── */
	.mdot {
		position: absolute;
		left: 0;
		top: 0;
		width: 7px;
		height: 7px;
		margin: -3.5px;
		border-radius: 50%;
		background: #e9eef4;
		animation: k-morph 4s ease-in-out infinite;
	}
	@keyframes k-morph {
		0%,
		20% {
			left: var(--ax);
			top: var(--ay);
		}
		50%,
		70% {
			left: var(--bx);
			top: var(--by);
		}
		100% {
			left: var(--ax);
			top: var(--ay);
		}
	}

	/* ── easing ── */
	.lanes {
		display: grid;
		align-content: center;
		gap: 9%;
		padding: 0 6%;
	}
	.lane {
		display: grid;
		grid-template-columns: 5.6em 1fr;
		align-items: center;
		font: 11px/1 ui-monospace, monospace;
		color: #555;
	}
	.track {
		position: relative;
		height: 2px;
		background: #d6d0c4;
	}
	.edot {
		position: absolute;
		top: 50%;
		width: 12px;
		height: 12px;
		margin: -6px 0 0 -6px;
		border-radius: 50%;
		background: #1d2026;
		animation: k-ease 1.8s infinite alternate;
	}
	@keyframes k-ease {
		from {
			left: 0%;
		}
		to {
			left: 100%;
		}
	}

	/* ── stagger ── */
	.bars {
		display: flex;
		align-items: flex-end;
		justify-content: center;
		gap: 4%;
		padding: 12% 10%;
	}
	.bar {
		width: 7%;
		background: #1d2026;
		transform-origin: bottom;
		animation: k-stag 2.6s cubic-bezier(0.2, 0.7, 0.2, 1) infinite;
	}
	@keyframes k-stag {
		0% {
			transform: scaleY(0);
		}
		30%,
		70% {
			transform: scaleY(1);
		}
		90%,
		100% {
			transform: scaleY(0);
		}
	}

	/* ── loop / ping-pong ── */
	.strip {
		position: absolute;
		inset: 0 auto 0 0;
		width: 200%;
		display: flex;
	}
	.clouds {
		position: relative;
		width: 50%;
		height: 100%;
	}
	.cloud {
		position: absolute;
		width: 12%;
		height: 9%;
		border-radius: 999px;
		background: rgb(240 244 248 / 0.7);
	}
	.strip.loop {
		animation: k-loop 6s linear infinite;
	}
	.strip.ping-pong {
		animation: k-loop 3s ease-in-out infinite alternate;
	}
	@keyframes k-loop {
		to {
			transform: translateX(-50%);
		}
	}

	/* ── lines ── */
	.draw {
		fill: none;
		stroke: #1d2026;
		stroke-width: 2;
		stroke-dasharray: 1;
		animation: k-draw 3.6s cubic-bezier(0.6, 0, 0.3, 1) infinite;
	}
	@keyframes k-draw {
		0% {
			stroke-dashoffset: 1;
		}
		40%,
		65% {
			stroke-dashoffset: 0;
		}
		100% {
			stroke-dashoffset: -1;
		}
	}
	.photo {
		background:
			radial-gradient(circle at 70% 60%, #34404c 0 22%, transparent 23%),
			linear-gradient(#1a222b, #27313b);
	}
	.obj {
		position: absolute;
		left: 58%;
		top: 40%;
		width: 26%;
		aspect-ratio: 1;
		border-radius: 50%;
		border: 2px solid #56636f;
	}
	.full line,
	.full path {
		vector-effect: non-scaling-stroke;
	}
	.rule {
		stroke: #f7f5f1;
		stroke-width: 1;
	}
	.lead {
		fill: none;
		stroke: #f7f5f1;
		stroke-width: 1;
		stroke-dasharray: 1;
		animation: k-lead 4s cubic-bezier(0.6, 0, 0.3, 1) infinite;
	}
	@keyframes k-lead {
		0%,
		10% {
			stroke-dashoffset: 1;
		}
		35%,
		85% {
			stroke-dashoffset: 0;
		}
		100% {
			stroke-dashoffset: 1;
		}
	}
	.tip {
		fill: #f7f5f1;
		animation: k-tip 4s steps(1, end) infinite;
	}
	@keyframes k-tip {
		0% {
			opacity: 0;
		}
		35% {
			opacity: 1;
		}
		88% {
			opacity: 0;
		}
	}
	.tipring {
		fill: none;
		stroke: #f7f5f1;
		stroke-width: 1;
		transform-box: fill-box;
		transform-origin: center;
		animation: k-ring 4s ease-out infinite;
	}
	@keyframes k-ring {
		0%,
		35% {
			opacity: 0;
			transform: scale(1);
		}
		36% {
			opacity: 1;
		}
		52%,
		100% {
			opacity: 0;
			transform: scale(4.4);
		}
	}
	.llab {
		position: absolute;
		left: 5.6%;
		top: 21%;
		font: 500 12px/1 'Archivo Variable', system-ui, sans-serif;
		font-stretch: 82%;
		color: #f4f1ec;
	}

	/* ── type ── */
	.type {
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: 0 9%;
		color: #f4f1ec;
		font: 400 clamp(16px, 7cqi, 26px) / 1.18 'Onest Variable', system-ui, sans-serif;
	}
	.lmask {
		display: block;
		overflow: hidden;
	}
	.lin {
		display: block;
		animation: k-rise 3.6s cubic-bezier(0.2, 0.7, 0.2, 1) infinite;
	}
	@keyframes k-rise {
		0% {
			transform: translateY(110%);
		}
		25%,
		75% {
			transform: translateY(0);
		}
		95%,
		100% {
			transform: translateY(-110%);
		}
	}
	.slot {
		display: block;
		height: 1.18em;
		overflow: hidden;
	}
	.roll {
		display: flex;
		flex-direction: column;
		animation: k-roll 6s cubic-bezier(0.7, 0, 0.3, 1) infinite;
	}
	.roll span {
		height: 1.18em;
	}
	@keyframes k-roll {
		0%,
		25% {
			transform: translateY(0);
		}
		33%,
		58% {
			transform: translateY(-1.18em);
		}
		66%,
		91% {
			transform: translateY(-2.36em);
		}
		100% {
			transform: translateY(-3.54em);
		}
	}
	.fu {
		animation: k-fu 3.4s cubic-bezier(0.2, 0.7, 0.2, 1) infinite;
	}
	@keyframes k-fu {
		0% {
			opacity: 0;
			transform: translateY(10px);
		}
		30%,
		70% {
			opacity: 1;
			transform: none;
		}
		100% {
			opacity: 0;
			transform: translateY(-6px);
		}
	}
	.pdot,
	.pring {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 6px;
		height: 6px;
		margin: -3px;
		border-radius: 50%;
		background: #f7f5f1;
	}
	.pring {
		background: none;
		border: 1px solid #f7f5f1;
		animation: k-ping 2s ease-out infinite;
	}
	.pring.r2 {
		animation-delay: 1s;
	}
	@keyframes k-ping {
		from {
			transform: scale(1);
			opacity: 1;
		}
		to {
			transform: scale(7);
			opacity: 0;
		}
	}

	/* ── blends ── */
	.disc {
		position: absolute;
		width: 38%;
		aspect-ratio: 1;
		border-radius: 50%;
		left: 31%;
		top: 12%;
		animation: k-orbit 7s linear infinite;
	}
	.overprint .disc {
		mix-blend-mode: multiply;
	}
	.overprint .d1 {
		background: #00a0c6;
	}
	.overprint .d2 {
		background: #e0388a;
	}
	.overprint .d3 {
		background: #f2c200;
	}
	.additive-blend .disc {
		mix-blend-mode: plus-lighter;
		filter: blur(1px);
	}
	.additive-blend .d1 {
		background: #b0301e;
	}
	.additive-blend .d2 {
		background: #1f8a3a;
	}
	.additive-blend .d3 {
		background: #2148b8;
	}
	.d1 {
		--o: 0deg;
	}
	.d2 {
		--o: 120deg;
	}
	.d3 {
		--o: 240deg;
	}
	@keyframes k-orbit {
		from {
			transform: rotate(var(--o)) translateX(14%) rotate(calc(-1 * var(--o)));
		}
		to {
			transform: rotate(calc(var(--o) + 360deg)) translateX(14%) rotate(calc(-1 * var(--o) - 360deg));
		}
	}

	/* ── glow, focus ── */
	.core,
	.glow {
		fill: none;
		stroke-linecap: round;
	}
	.core {
		stroke: #fff4df;
		stroke-width: 1.6;
	}
	.glow {
		stroke: #ffb060;
		stroke-width: 9;
		filter: blur(6px);
		animation: k-bloom 4s steps(1, end) infinite;
	}
	@keyframes k-bloom {
		0% {
			opacity: 0;
		}
		50% {
			opacity: 1;
		}
		100% {
			opacity: 1;
		}
	}
	.toggle {
		position: absolute;
		left: 4%;
		top: 6%;
		height: 1.3em;
		overflow: hidden;
		font: 11px/1.3 system-ui, sans-serif;
		color: #c7ced6;
	}
	.toggle.dark {
		color: #fff;
	}
	.toggle span {
		display: block;
		animation: k-tog 4s steps(1, end) infinite;
	}
	@keyframes k-tog {
		0% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-100%);
		}
		100% {
			transform: translateY(-100%);
		}
	}
	.bokeh {
		position: absolute;
		width: 16%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: rgb(255 214 160 / 0.32);
		filter: blur(2px);
	}
	.b1 {
		left: 8%;
		top: 14%;
	}
	.b2 {
		left: 70%;
		top: 8%;
		width: 11%;
	}
	.b3 {
		left: 80%;
		top: 40%;
		width: 9%;
	}
	.far {
		position: absolute;
		left: 58%;
		bottom: 26%;
		width: 16%;
		height: 40%;
		background: #9fb0c0;
	}
	.near {
		position: absolute;
		left: 18%;
		bottom: 0;
		width: 22%;
		height: 72%;
		background: #e9ddc6;
	}
	.dof .far {
		filter: blur(4px);
	}
	.rack-focus .far {
		animation: k-rfar 4.4s ease-in-out infinite;
	}
	.rack-focus .near {
		animation: k-rnear 4.4s ease-in-out infinite;
	}
	.rack-focus .bokeh {
		animation: k-rfar 4.4s ease-in-out infinite;
	}
	@keyframes k-rnear {
		0%,
		30% {
			filter: blur(0);
		}
		50%,
		80% {
			filter: blur(5px);
		}
		100% {
			filter: blur(0);
		}
	}
	@keyframes k-rfar {
		0%,
		30% {
			filter: blur(5px);
		}
		50%,
		80% {
			filter: blur(0);
		}
		100% {
			filter: blur(5px);
		}
	}

	/* ── cinemagraph ── */
	.tower {
		position: absolute;
		left: 40%;
		bottom: 22%;
		width: 22%;
		height: 30%;
		background: #121a23;
		clip-path: polygon(12% 0, 88% 0, 100% 100%, 0 100%);
	}
	.steam {
		position: absolute;
		left: 34%;
		bottom: 50%;
		width: 34%;
		height: 46%;
		overflow: hidden;
	}
	.puff {
		position: absolute;
		bottom: -20%;
		width: 34%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: rgb(235 240 245 / 0.5);
		filter: blur(7px);
		animation: k-puff 3.3s linear infinite;
	}
	@keyframes k-puff {
		0% {
			transform: translateY(0) scale(0.6);
			opacity: 0;
		}
		20% {
			opacity: 0.9;
		}
		100% {
			transform: translateY(-260%) scale(1.5);
			opacity: 0;
		}
	}
	.kb > :global(.scene) {
		animation: k-kb 7s ease-in-out infinite alternate;
	}
	@keyframes k-kb {
		from {
			transform: scale(1) translate(0, 0);
		}
		to {
			transform: scale(1.18) translate(-5%, -3%);
		}
	}
	.sbright {
		background: linear-gradient(#cfe0ee, #f4efe4);
	}
	.sbright .sun {
		left: 8%;
		top: 18%;
		background: #fff;
	}
	.scr {
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, rgb(10 16 24 / 0.62), rgb(10 16 24 / 0) 70%);
		animation: k-bloom 4s steps(1, end) infinite;
	}
	.stext {
		position: absolute;
		left: 7%;
		top: 44%;
		color: #fff;
		font: 400 20px/1.1 'Onest Variable', system-ui, sans-serif;
	}
	.marks path,
	.marks circle,
	.sheet {
		fill: none;
		stroke: #1d2026;
		stroke-width: 0.8;
	}
	.sheet {
		stroke: #b8b1a4;
		stroke-dasharray: 3 3;
	}

	/* ── scroll demos ── */
	.vp {
		overflow: hidden;
	}
	.sbar {
		position: absolute;
		right: 6px;
		top: 8px;
		bottom: 8px;
		width: 5px;
		border-radius: 3px;
		background: rgb(0 0 0 / 0.08);
	}
	.thumb {
		position: absolute;
		left: 0;
		right: 0;
		height: 30%;
		border-radius: 3px;
		background: #1d2026;
	}
	.mark {
		position: absolute;
		left: -6px;
		right: -6px;
		top: 50%;
		height: 2px;
		background: #c2410c;
	}
	.track2 {
		position: absolute;
		left: 10%;
		right: 18%;
		top: 50%;
		height: 2px;
		background: #d6d0c4;
	}
	.fill {
		position: absolute;
		inset: 0 auto 0 0;
		background: #1d2026;
	}
	.sdot {
		position: absolute;
		top: 50%;
		width: 14px;
		height: 14px;
		margin: -7px 0 0 -7px;
		border-radius: 50%;
		background: #1d2026;
	}
	.readout {
		position: absolute;
		left: 10%;
		bottom: 12%;
		font: 11px/1 ui-monospace, monospace;
		color: #555;
		font-variant-numeric: tabular-nums;
	}
	.sec {
		position: absolute;
		left: 8%;
		right: 14%;
	}
	.sec.a,
	.sec.c {
		height: 60%;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 10%;
	}
	.ln {
		display: block;
		height: 7%;
		width: 80%;
		background: #cfc8bb;
	}
	.ln.s {
		width: 55%;
	}
	.sec.b {
		height: 100%;
		background: #1d2026;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		gap: 8%;
		padding-bottom: 12%;
	}
	.pbar {
		width: 12%;
		background: #f1ede4;
	}
	.tag {
		position: absolute;
		left: 6%;
		top: 8%;
		font: 11px/1 system-ui, sans-serif;
		color: #f1ede4;
		padding: 3px 6px;
		border: 1px solid rgb(241 237 228 / 0.5);
	}
	.px {
		background: linear-gradient(#2f4458, #1c2a3a);
	}
	.layer {
		position: absolute;
		left: 0;
		right: 0;
		height: 100%;
	}
	.layer.far {
		top: 10%;
		background: radial-gradient(circle at 70% 20%, #f4e7c8 0 7%, transparent 7.5%);
	}
	.layer.mid {
		top: 38%;
		background:
			linear-gradient(#3e5368, #3e5368) 12% 30% / 14% 50% no-repeat,
			linear-gradient(#3e5368, #3e5368) 46% 10% / 10% 70% no-repeat,
			linear-gradient(#3e5368, #3e5368) 74% 40% / 16% 40% no-repeat;
	}
	.layer.near {
		top: 62%;
		background:
			linear-gradient(#0d141c, #0d141c) 0 60% / 100% 60% no-repeat,
			linear-gradient(#0d141c, #0d141c) 30% 0 / 3% 100% no-repeat,
			linear-gradient(#0d141c, #0d141c) 82% 0 / 3% 100% no-repeat;
	}
	.story .cards {
		position: absolute;
		left: 6%;
		top: 30%;
		width: 40%;
		display: flex;
		flex-direction: column;
		gap: 38%;
	}
	.card {
		padding: 8px 10px;
		background: #fff;
		border: 1px solid #ddd6c8;
		font: 12px/1.2 system-ui, sans-serif;
		color: #8b857a;
		transition: color 0.3s;
	}
	.card.on {
		color: #1d2026;
	}
	.fig {
		position: absolute;
		left: 54%;
		right: 14%;
		top: 18%;
		bottom: 18%;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		gap: 8%;
	}
	.fig span {
		width: 22%;
		background: #1d2026;
		transition:
			height 0.6s cubic-bezier(0.2, 0.7, 0.2, 1),
			width 0.6s cubic-bezier(0.2, 0.7, 0.2, 1),
			border-radius 0.6s;
		height: 20%;
	}
	.fig.s0 span:nth-child(1) {
		height: 60%;
	}
	.fig.s0 span:nth-child(n + 2) {
		width: 0;
	}
	.fig.s1 span {
		height: 45%;
	}
	.fig.s2 span:nth-child(1) {
		height: 30%;
	}
	.fig.s2 span:nth-child(2) {
		height: 70%;
	}
	.fig.s2 span:nth-child(3) {
		height: 95%;
	}

	/* ── fade, push ── */
	.veil {
		background: #000;
		animation: k-fade 4.8s ease-in-out infinite;
	}
	@keyframes k-fade {
		0%,
		15% {
			opacity: 0;
		}
		42%,
		58% {
			opacity: 1;
		}
		85%,
		100% {
			opacity: 0;
		}
	}
	.push-a,
	.push-b {
		animation: 4.8s cubic-bezier(0.7, 0, 0.3, 1) infinite;
	}
	.push-a {
		animation-name: k-push-a;
	}
	.push-b {
		animation-name: k-push-b;
	}
	@keyframes k-push-a {
		0%,
		25% {
			transform: translateY(0);
		}
		45%,
		75% {
			transform: translateY(-100%);
		}
		95%,
		100% {
			transform: translateY(0);
		}
	}
	@keyframes k-push-b {
		0%,
		25% {
			transform: translateY(100%);
		}
		45%,
		75% {
			transform: translateY(0);
		}
		95%,
		100% {
			transform: translateY(100%);
		}
	}

	/* ── typewriter, kinetic type, variable font ── */
	.typed {
		max-width: 11em;
	}
	.caret {
		display: inline-block;
		width: 0.07em;
		height: 1em;
		margin-left: 0.06em;
		vertical-align: -0.14em;
		background: #f4f1ec;
	}
	.caret.blink {
		animation: k-blink 1s steps(1, end) infinite;
	}
	@keyframes k-blink {
		50% {
			opacity: 0;
		}
	}
	.kin {
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: 0 8%;
		color: #f4f1ec;
		font: 800 13cqi / 0.94 'Archivo Variable', system-ui, sans-serif;
		font-stretch: 112%;
		letter-spacing: -0.01em;
	}
	.kw {
		display: block;
		transform-origin: 0 60%;
		animation: k-kin 4.8s infinite;
	}
	.kw:nth-child(2) {
		align-self: flex-end;
		transform-origin: 100% 60%;
		color: #f2b45a;
	}
	@keyframes k-kin {
		0% {
			translate: 0 0;
			scale: 1;
			font-weight: 800;
			animation-timing-function: cubic-bezier(0.3, 0, 0.2, 1);
		}
		8% {
			scale: 1.16;
			font-weight: 900;
		}
		18% {
			scale: 1;
			font-weight: 800;
		}
		30% {
			translate: 0 0;
			animation-timing-function: cubic-bezier(0.7, 0, 0.9, 0.4);
		}
		44% {
			translate: calc(var(--d) * -120cqi) 0;
		}
		44.01% {
			translate: calc(var(--d) * 120cqi) 0;
			font-weight: 300;
			animation-timing-function: cubic-bezier(0.15, 0.7, 0.2, 1);
		}
		64% {
			translate: 0 0;
			scale: 1;
			font-weight: 800;
		}
		72% {
			scale: 1.1;
			font-weight: 900;
		}
		80%,
		100% {
			translate: 0 0;
			scale: 1;
			font-weight: 800;
		}
	}
	.vf {
		display: grid;
		place-items: center;
	}
	.vword {
		color: #f4f1ec;
		font-family: 'Archivo Variable', system-ui, sans-serif;
		font-size: 15cqi;
		line-height: 1;
	}
	.vread {
		position: absolute;
		left: 6%;
		bottom: 8%;
		font: 11px/1 ui-monospace, monospace;
		color: #8b95a1;
		font-variant-numeric: tabular-nums;
	}

	/* ── hold, ambient ── */
	.sdot.held {
		background: #c2410c;
	}
	.sbar.dual {
		background: rgb(128 128 128 / 0.28);
	}
	.sbar.dual .thumb {
		box-shadow: 0 0 0 1px rgb(241 237 228 / 0.8);
	}
	.halo {
		position: absolute;
		left: 52%;
		top: 16.5%;
		width: 30%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: radial-gradient(circle, rgb(244 231 200 / 0.4), rgb(244 231 200 / 0) 68%);
		animation: k-breathe 4s ease-in-out infinite alternate;
	}
	@keyframes k-breathe {
		from {
			opacity: 0.35;
			scale: 0.9;
		}
		to {
			opacity: 1;
			scale: 1.12;
		}
	}
	.drift {
		position: absolute;
		left: 0;
		width: 16%;
		height: 7%;
		border-radius: 999px;
		background: rgb(240 244 248 / 0.45);
		filter: blur(2px);
		animation: k-drift 30s linear infinite;
	}
	@keyframes k-drift {
		from {
			translate: -20cqi 0;
		}
		to {
			translate: 104cqi 0;
		}
	}
	.lamp {
		position: absolute;
		width: 3px;
		height: 3px;
		border-radius: 50%;
		background: #f4e7c8;
		animation: k-lamp 2.8s ease-in-out infinite alternate;
	}
	@keyframes k-lamp {
		from {
			opacity: 0.25;
		}
		to {
			opacity: 1;
		}
	}

	/* ── page scrolls: hide-on-scroll, smooth scroll, snap ── */
	.pg {
		position: absolute;
		left: 8%;
		right: 22%;
		height: 3%;
		background: #cfc8bb;
	}
	.pg.s {
		right: 44%;
	}
	.pg.h {
		height: 7%;
		right: 40%;
		background: #1d2026;
	}
	.pg.img {
		height: 34%;
		right: 16%;
	}
	.pg.a {
		background: linear-gradient(#1c2a3a, #2f4458);
	}
	.pg.b {
		background: linear-gradient(#efe6d6, #d9cdb8);
	}
	.hdr {
		position: absolute;
		inset: 0 0 auto 0;
		height: 15%;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 16px 0 8%;
		background: #1d2026;
		transition: transform 0.35s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.hdr.up {
		transform: translateY(-100%);
	}
	.logo {
		width: 9%;
		height: 32%;
		background: #f1ede4;
	}
	.nav {
		display: flex;
		gap: 8px;
	}
	.nav span {
		width: 18px;
		height: 3px;
		background: rgb(241 237 228 / 0.7);
	}
	.hide .sbar {
		z-index: 1;
	}
	.ss {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1px;
		background: #cfc8bb;
	}
	.pane {
		position: relative;
		overflow: hidden;
		background: #f1ede4;
	}
	.pane .pg {
		right: 26%;
	}
	.pane .pg.s {
		right: 46%;
	}
	.pane .pg.img {
		right: 20%;
	}
	.plab {
		position: absolute;
		left: 8%;
		bottom: 6%;
		padding: 2px 5px;
		background: #f1ede4;
		font: 11px/1.2 system-ui, sans-serif;
		color: #1d2026;
	}
	.snsec {
		position: absolute;
		left: 0;
		right: 0;
		height: 100%;
		overflow: hidden;
	}

	/* ── camera: dolly, truck (one layered street) ── */
	.dl {
		position: absolute;
		inset: 0 -60%;
		transform-origin: 50% 50%;
	}
	.dsun {
		position: absolute;
		left: calc(50% + 4cqi);
		top: 12%;
		width: 11cqi;
		aspect-ratio: 1;
		border-radius: 50%;
		background: #fbf6ec;
	}
	.ridge {
		position: absolute;
		inset: 52% 0 -40% 0;
		background: #cdbfa6;
		border-radius: 40% 60% 0 0 / 22% 30% 0 0;
	}
	.dtw {
		position: absolute;
		bottom: 26%;
		translate: -50% 0;
		background: #2a2f37;
	}
	.dtw.t2 {
		background: #4a515c;
	}
	.droad {
		position: absolute;
		inset: 74% 0 -60% 0;
		background: #8b8172;
	}
	.pole {
		position: absolute;
		top: 8%;
		bottom: 0;
		width: 2.4cqi;
		translate: -50% 0;
		background: #1d2026;
	}
	.dground {
		position: absolute;
		inset: 90% 0 -80% 0;
		background: #6f665a;
	}
	.seg {
		position: absolute;
		right: 4%;
		top: 6%;
		display: flex;
		gap: 10px;
		padding: 3px 6px;
		background: #f1ede4;
		font: 11px/1.2 system-ui, sans-serif;
		color: #1d2026;
	}
	.seg span {
		opacity: 0.35;
		transition: opacity 0.2s;
	}
	.seg span.on {
		opacity: 1;
	}

	/* Off screen, CSS demos wait (the script demos stop their frames there too). */
	.demo:global([data-off]) * {
		animation-play-state: paused !important;
	}
	@media (prefers-reduced-motion: reduce) {
		.demo * {
			animation-play-state: paused !important;
		}
		/* The new demos jump to their still moment instead of gliding into it. */
		.hdr,
		.seg span {
			transition: none;
		}
	}
</style>
