<script lang="ts">
	// 사업단 소개, read along one building. The page opens on an old public building of the neighbourhood at
	// dusk; as it is scrolled, the building is traced in pencil over the photograph, the photograph goes under
	// tracing paper, and the drawing is cut open into its section. The section then stays beside the page and
	// carries it: the heat leaving the building and why the programme was set up, the two majors' readings of
	// it, the three ways the programme teaches as the layers of a repair drawn on, and the faculty as the parts
	// of the building each one takes on. Under it lies the ground of what the school has done, year by year;
	// then the rooms students work in, and the same building again, repaired.
	import { asset } from '$app/paths';
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { ABOUT, PRIVATE } from '#lib/gr-cnu/e1-drawn-v2/about/facts.js';
	import { MENU, SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import Section from '#lib/gr-cnu/e1-drawn-v2/poc/about-e/Section.svelte';
	import Bars from '#lib/gr-cnu/e1-drawn-v2/poc/about-e/Bars.svelte';
	import Faculty from '#lib/gr-cnu/e1-drawn-v2/poc/about-e/Faculty.svelte';
	import Strata from '#lib/gr-cnu/e1-drawn-v2/poc/about-e/Strata.svelte';
	import Rooms from '#lib/gr-cnu/e1-drawn-v2/poc/about-e/Rooms.svelte';
	import Wipe from '#lib/gr-cnu/e1-drawn-v2/poc/about-e/Wipe.svelte';
	import { PHOTO_H, PW, REGION_WIDE as R, zonesOf, type ZoneKey } from '#lib/gr-cnu/e1-drawn-v2/poc/about-e/building.js';
	import { E, bind } from '#lib/gr-cnu/e1-drawn-v2/poc/about-e/copy.js';

	const file = asset as unknown as (path: string) => string;
	const media = (name: string) => file(`/sites/gr-cnu/e1-drawn-v2/media/about/e/${name}`);

	const P = PRIVATE;
	const S = ABOUT.strategies.items;
	const facultyOn = !!P && P.faculty.length > 0;
	const next = [MENU[1].pages[0], MENU[2].pages[0]];

	/* ---------- the stage: its size, and how far the page has been read ---------- */
	let stageEl: HTMLDivElement | undefined = $state();
	let heroEl: HTMLDivElement | undefined = $state();
	let flowEl: HTMLDivElement | undefined = $state();
	let w = $state(1440);
	let h = $state(828);
	let headH = $state(72);
	/** 0 while the photograph fills the screen, 1 once the drawing has taken its place */
	let p = $state(0);
	let step = $state(0);
	let motion = $state(false);

	const narrow = $derived(w < 820);
	/** a screen too tall for the photograph to fill: the words above, the building at the foot */
	const tall = $derived(w / h < 1.4);
	const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
	const seg = (v: number, a: number, b: number) => clamp((v - a) / (b - a), 0, 1);
	const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
	const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

	/** the text column beside the drawing on a wide screen */
	const pad = $derived(clamp(w * 0.044, 20, 64));
	const col = $derived(clamp(w * 0.36, 300, 540));
	const gap = $derived(clamp(w * 0.03, 20, 48));
	/** the drawing's band at the top of a narrow screen */
	const band = $derived(Math.round(Math.min(h * 0.46, ((w - 32) * R.h) / R.w + 20)));

	type T = { s: number; x: number; y: number };
	/** the photograph at the start: filling a wide screen, or, on a tall one, the building across its width
	 * at the foot of the screen with the dusk sky above it */
	const hero = $derived.by((): T => {
		if (!tall) {
			const s = Math.max(w / PW, h / PHOTO_H);
			return { s, x: (w - PW * s) * 0.7, y: (h - PHOTO_H * s) * 0.5 };
		}
		const s = Math.max(w / PW, Math.min(w / (PW - 400), (0.62 * h) / PHOTO_H));
		// the foot of the photograph (the far side of the street) is let go below the screen's edge
		return { s, x: clamp(w / 2 - 890 * s, w - PW * s, 0), y: h - 712 * s };
	});
	/** the drawing once it has taken its place: beside the text, or in the band at the top */
	const chapter = $derived.by((): T => {
		const a = narrow
			? { x: 16, y: 10, w: w - 32, h: band - 20 }
			: { x: pad + col + gap, y: 24, w: w - (pad + col + gap) - Math.max(16, pad * 0.5), h: h - 48 };
		const s = Math.min(a.w / R.w, a.h / R.h);
		return { s, x: a.x + (a.w - R.w * s) / 2 - R.x * s, y: a.y + (a.h - R.h * s) / 2 - R.y * s };
	});
	const k = $derived(ease(seg(p, 0.56, 1)));
	const t = $derived<T>({ s: lerp(hero.s, chapter.s, k), x: lerp(hero.x, chapter.x, k), y: lerp(hero.y, chapter.y, k) });
	const viewH = $derived(narrow ? lerp(h, band, k) : h);
	/** the names of the parts are set on the drawing only where it is drawn large enough */
	const labels = $derived(!narrow && chapter.s >= 0.55);

	/* ---------- the faculty and the parts ---------- */
	let hoverMember = $state<number | null>(null);
	let pinMember = $state<number | null>(null);
	let pickZone = $state<ZoneKey | null>(null);
	let hoverZone = $state<ZoneKey | null>(null);
	const member = $derived(hoverMember ?? pinMember);
	const zone = $derived(member === null ? (pickZone ?? hoverZone) : null);
	const lit = $derived<ZoneKey[]>(member !== null && P ? zonesOf(P.faculty[member]) : zone ? [zone] : []);

	function pin(i: number) {
		pickZone = null;
		pinMember = pinMember === i ? null : i;
	}
	function pick(z: ZoneKey) {
		pinMember = null;
		hoverMember = null;
		pickZone = pickZone === z ? null : z;
	}
	function clear() {
		pinMember = null;
		pickZone = null;
		hoverMember = null;
	}

	/* ---------- reading the scroll ---------- */
	function measure() {
		if (!stageEl) return;
		w = stageEl.clientWidth;
		h = stageEl.clientHeight;
		headH = parseFloat(getComputedStyle(stageEl).top) || 72;
		read();
	}
	function read() {
		if (!heroEl || !flowEl) return;
		const r = heroEl.getBoundingClientRect();
		p = clamp((headH - r.top) / Math.max(1, r.height - h * 0.45), 0, 1);
		// the step whose panel has crossed the reading line: the middle of the screen, or on a narrow one the
		// middle of what the band leaves
		const line = narrow ? headH + band + (innerHeight - headH - band) * 0.42 : innerHeight * 0.55;
		let s = 0;
		for (const el of flowEl.querySelectorAll<HTMLElement>('[data-step]')) {
			if (el.getBoundingClientRect().top < line) s = Number(el.dataset.step);
		}
		if (s !== step) {
			step = s;
			if (s < 7) clear();
		}
	}

	$effect(() => {
		motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
		let raf = 0;
		const onScroll = () => {
			if (raf) return;
			raf = requestAnimationFrame(() => {
				raf = 0;
				read();
			});
		};
		const ro = new ResizeObserver(measure);
		if (stageEl) ro.observe(stageEl);
		addEventListener('scroll', onScroll, { passive: true });
		measure();
		return () => {
			ro.disconnect();
			removeEventListener('scroll', onScroll);
			cancelAnimationFrame(raf);
		};
	});

	/* the dusk loop plays only while the photograph is on the screen */
	let video: HTMLVideoElement | undefined = $state();
	let playing = $state(false);
	$effect(() => {
		if (!video) return;
		if (p < 0.55) void video.play().catch(() => {});
		else video.pause();
	});
</script>

<svelte:head>
	<title>사업단 소개 — {SITE.name}</title>
	<meta name="description" content={ABOUT.lead} />
</svelte:head>

<div class="pe">
	<section class="story" style:--col="{col}px" style:--band="{band}px" style:--w="{w}px" class:narrow class:tall>
		<div
			class="stage"
			bind:this={stageEl}
			style:--draw={seg(p, 0.04, 0.42)}
			style:--pp={seg(p, 0.3, 0.64)}
			style:--hero={1 - seg(p, 0, 0.32)}
			style:--sw={1.4 / t.s}
			style:--k={1 / t.s}
		>
			<div class="view" style:height="{viewH}px">
				<div class="sky" style:--sky-end="{Math.max(0, t.y) + 40 * t.s}px"></div>
				<div class="plate" style:transform="translate({t.x}px, {t.y}px) scale({t.s})">
					<div class="photo">
						<img src={media('before.webp')} alt={E.photoAlt} width="2720" height="1530" fetchpriority="high" decoding="async" />
						{#if motion}
							<video
								bind:this={video}
								class:on={playing}
								src={media('loop.mp4')}
								muted
								autoplay
								loop
								playsinline
								preload="auto"
								aria-hidden="true"
								onplaying={() => (playing = true)}
							></video>
						{/if}
					</div>
					<div class="drawing">
						<Section {step} {lit} {labels} onpick={pick} onpoint={(z) => (hoverZone = z)} />
					</div>
				</div>
			</div>

			<div class="hero" style:transform="translateY({-p * 80}px)" class:gone={p > 0.4}>
				<div class="tabs"><PartTabs /></div>
				<h1 class="eyebrow">{ABOUT.title.d[0]}</h1>
				<p class="motto"><Lines lines={ABOUT.vision.title} /></p>
				<p class="lead">{bind(ABOUT.lead)}</p>
			</div>
		</div>

		<div class="flow" bind:this={flowEl}>
			<div class="spacer" bind:this={heroEl} aria-hidden="true"></div>

			<article class="panel" data-step="1" aria-labelledby="why-h">
				<h2 id="why-h" class="ph">{ABOUT.why.head}</h2>
				<ol class="why">
					{#each ABOUT.why.lines as l (l.key)}
						<li><span class="key">{l.key}</span><span>{bind(l.line)}</span></li>
					{/each}
				</ol>
				<p class="adds">{E.heatNote}</p>
				{#if !P}<p class="then"><Lines lines={ABOUT.why.then} /></p>{/if}
			</article>

			{#if P}
				<article class="panel" data-step="2" aria-label={P.stats.label}>
					<Bars stats={P.stats} on={step >= 2} />
					<p class="then"><Lines lines={ABOUT.why.then} /></p>
				</article>
			{/if}

			<article class="panel" data-step="3" aria-labelledby="person-h">
				<p class="eyebrow-p">{ABOUT.vision.head}</p>
				<h2 id="person-h" class="ph">{ABOUT.vision.personHead}</h2>
				<p class="body-t">{bind(ABOUT.vision.person)}</p>
				<p class="sub-h">{E.readingsHead}</p>
				<ul class="readings">
					{#each E.readings as r (r.key)}
						<li class={r.key}>
							<span class="swatch" aria-hidden="true"></span>
							<span class="rm">{r.major}</span>
							<span class="rw">{r.word}</span>
							<span class="rp">{bind(r.parts)}</span>
						</li>
					{/each}
				</ul>
			</article>

			{#each S as s, i (s.key)}
				<article class="panel" data-step={4 + i} aria-labelledby="way-{i}">
					<p class="eyebrow-p">{ABOUT.strategies.head} <span class="num">{i + 1}</span></p>
					<h2 id="way-{i}" class="ph big">{s.key}</h2>
					<h3 class="wh">{s.head}</h3>
					<p class="body-t">{bind(s.line)}</p>
					{#if i === 0}
						<div class="studio">
							<p class="sub-h">{E.studioHead}</p>
							<ol>
								{#each E.studio as st, j (st)}<li><span class="num">{j + 1}</span>{bind(st)}</li>{/each}
							</ol>
						</div>
						{#if P}
							<div class="extra">
								<p class="sub-h">{E.openCourses}</p>
								<ul class="chips">
									{#each P.strategies.education.openCourses as c (c)}<li>{c}</li>{/each}
								</ul>
								<p class="fact">{P.strategies.education.allFaculty}</p>
							</div>
						{/if}
					{:else if i === 1 && P}
						<div class="extra">
							<p class="sub-h">{E.partners}</p>
							<ul class="chips">
								{#each P.strategies.industry.partners as c (c)}<li>{c}</li>{/each}
								<li class="soft">{bind(P.strategies.industry.note)}</li>
							</ul>
						</div>
					{:else if i === 2 && P}
						<div class="extra">
							<p class="sub-h">{E.universities}</p>
							<ul class="chips">
								{#each P.strategies.global.universities as c (c)}<li>{c}</li>{/each}
							</ul>
							<p class="fact">{P.strategies.global.cadence}</p>
						</div>
					{/if}
					<p class="adds">{E.adds[(['edu', 'industry', 'global'] as const)[i]]}</p>
				</article>
			{/each}

			{#if facultyOn && P}
				<article class="panel fac" data-step="7" aria-labelledby="fac-h">
					<h2 id="fac-h" class="ph">{ABOUT.facultyHead}</h2>
					<p class="body-t">{bind(ABOUT.facultyLead)}</p>
					<Faculty
						hint={narrow ? E.facultyHint.p : E.facultyHint.d}
						faculty={P.faculty}
						role={P.director.role}
						phone={narrow}
						{member}
						pinned={pinMember}
						zone={pickZone ?? hoverZone}
						onhover={(i) => (hoverMember = i)}
						onpin={pin}
						onclear={clear}
					/>
				</article>
			{/if}
		</div>
	</section>

	{#if P}
		<section class="record" aria-labelledby="rec-h">
			<div class="in">
				<h2 id="rec-h" class="rule-head">{ABOUT.recordHead}</h2>
				<p class="sec-lead">{bind(ABOUT.recordLead)}</p>
				<Strata data={P} />
			</div>
		</section>

		<section class="place" aria-labelledby="place-h">
			<div class="in">
				<h2 id="place-h" class="rule-head">{ABOUT.placeHead}</h2>
				<p class="sec-lead">{bind(ABOUT.placeLead)}</p>
				<Rooms f={P.facilities} />
			</div>
		</section>
	{/if}

	<section class="after" aria-labelledby="after-h">
		<div class="in">
			<p class="eyebrow-d">{E.after.head}</p>
			<h2 id="after-h" class="at"><Lines lines={E.after.title} /></h2>
			<p class="al">{E.after.line}</p>
			<Wipe before={media('before.webp')} after={media('after.webp')} />
			<nav class="next" aria-label={E.after.next}>
				{#each next as n (n.path)}
					<a class="under" href={to(n.path)}><span class="nl">{n.label}</span><span class="ns">{n.line}</span></a>
				{/each}
			</nav>
		</div>
	</section>
</div>

<style>
	.pe {
		--sky: #3b567f;
		--sky-top: #131d2e;
	}

	/* ---------- the story: a sticky stage, and the page's panels running over it ---------- */
	.story {
		position: relative;
		padding-top: var(--head-h);
	}
	.stage {
		position: sticky;
		top: var(--head-h);
		height: calc(100svh - var(--head-h));
		overflow: hidden;
		z-index: 1;
	}
	.view {
		position: absolute;
		inset: 0 0 auto 0;
		overflow: hidden;
		background: var(--paper);
	}
	.sky {
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, var(--sky-top), var(--sky) var(--sky-end));
		opacity: calc(1 - var(--pp));
	}
	.plate {
		position: absolute;
		left: 0;
		top: 0;
		width: 1344px;
		height: 900px;
		transform-origin: 0 0;
		will-change: transform;
	}
	.photo {
		position: absolute;
		inset: 0 0 auto 0;
		height: 756px;
		/* the sky's top edge eases into the dusk above it */
		mask-image: linear-gradient(180deg, transparent 0, #000 64px);
		-webkit-mask-image: linear-gradient(180deg, transparent 0, #000 64px);
	}
	/* the photograph goes under the tracing paper: it fades into the paper behind it */
	.photo {
		opacity: calc(1 - var(--pp));
	}
	.photo img,
	.photo video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.photo video {
		opacity: 0;
		transition: opacity 600ms ease;
	}
	.photo video.on {
		opacity: 1;
	}
	.drawing {
		position: absolute;
		inset: 0;
	}

	/* the opening words over the photograph */
	.hero {
		position: absolute;
		left: var(--pad);
		top: 0;
		bottom: 0;
		width: min(var(--col), 520px);
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 18px;
		color: var(--ink);
		opacity: var(--hero);
		z-index: 2;
		/* PartTabs reads the paper's colours: here they are the dusk's */
		--paper-ink-3: rgb(238 240 242 / 0.72);
		--paper-ink: #fff;
		--paper-rule: rgb(238 240 242 / 0.22);
		--lamp-deep: var(--glow);
		--gap-intro: 0px;
	}
	.hero.gone {
		pointer-events: none;
		visibility: hidden;
	}
	.hero::before {
		content: '';
		position: absolute;
		inset: 0 -40vw 0 calc(-1 * var(--pad));
		z-index: -1;
		background: linear-gradient(90deg, rgb(8 13 22 / 0.78), rgb(8 13 22 / 0.5) 42%, transparent 70%);
		pointer-events: none;
	}
	.hero .tabs {
		position: absolute;
		top: 0;
		left: 0;
		width: calc(var(--w) - 2 * var(--pad));
	}
	.eyebrow {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--glow);
		letter-spacing: 0;
		line-height: 1.5;
	}
	.motto {
		font-size: var(--fs-hero);
		font-weight: var(--fw-head);
		line-height: 1.28;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.lead {
		max-width: 27em;
		color: var(--ink-2);
		text-shadow: 0 1px 10px rgb(0 0 0 / 0.5);
	}

	/* the panels: a column beside the drawing */
	.flow {
		position: relative;
		z-index: 2;
		margin-top: calc(-100svh + var(--head-h));
		pointer-events: none;
	}
	.spacer {
		height: calc((100svh - var(--head-h)) * 1.6);
	}
	.panel {
		pointer-events: auto;
		box-sizing: border-box;
		width: calc(var(--col) + var(--pad));
		min-height: calc(100svh - var(--head-h));
		padding: 96px 0 96px var(--pad);
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 16px;
		color: var(--paper-ink);
	}
	.panel.fac {
		justify-content: flex-start;
		padding-top: 72px;
	}
	.ph {
		font-size: var(--fs-head);
		color: var(--paper-ink);
	}
	.ph.big {
		font-size: var(--fs-hero);
		letter-spacing: -0.02em;
	}
	.wh {
		font-size: 18px;
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
		line-height: 1.45;
	}
	.eyebrow-p,
	.sub-h {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
		line-height: 1.5;
	}
	.sub-h {
		color: var(--paper-ink-3);
		margin-top: 8px;
	}
	.body-t {
		color: var(--paper-ink-2);
		max-width: 32em;
	}
	.why {
		list-style: none;
		margin: 6px 0 0;
		padding: 0;
		display: grid;
		gap: 14px;
	}
	.why li {
		display: grid;
		grid-template-columns: 5.4em minmax(0, 1fr);
		gap: 12px;
		padding-top: 12px;
		border-top: 1px solid var(--paper-rule);
		color: var(--paper-ink-2);
	}
	.key {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: #b04a17;
		padding-top: 2px;
	}
	.then {
		font-size: 20px;
		line-height: 1.5;
		color: var(--paper-ink);
		margin-top: 12px;
	}
	.adds {
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
		margin-top: 6px;
	}
	.readings {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 12px;
	}
	.readings li {
		display: grid;
		grid-template-columns: 28px auto minmax(0, 1fr);
		grid-template-areas: 'sw rm rw' '. rp rp';
		align-items: baseline;
		column-gap: 10px;
	}
	.swatch {
		grid-area: sw;
		align-self: center;
		height: 0;
		border-top: 3px solid currentColor;
	}
	.readings .tech {
		color: #2d4b70;
	}
	.readings .space {
		color: #8d4f27;
	}
	.rm {
		grid-area: rm;
		font-weight: var(--fw-item);
	}
	.rw {
		grid-area: rw;
		font-size: var(--fs-small);
	}
	.rp {
		grid-area: rp;
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
	}
	.studio ol {
		list-style: none;
		margin: 8px 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		border-top: 1.4px solid var(--pencil);
	}
	.studio li {
		position: relative;
		padding: 14px 8px 0 0;
		font-size: var(--fs-small);
		line-height: 1.45;
		color: var(--paper-ink);
		word-break: keep-all;
	}
	.studio li::before {
		content: '';
		position: absolute;
		top: -5px;
		left: 0;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--lamp-deep);
	}
	.studio .num {
		display: block;
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
	}
	.chips {
		list-style: none;
		margin: 6px 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.chips li {
		padding: 5px 10px;
		border: 1px solid var(--paper-ink-3);
		font-size: var(--fs-small);
		color: var(--paper-ink);
		line-height: 1.4;
	}
	.chips li.soft {
		border-style: dashed;
		color: var(--paper-ink-2);
	}
	.fact {
		margin-top: 8px;
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
	}

	/* ---------- a narrow screen: the drawing in a band at the top, the panels passing under it ---------- */
	.narrow .stage {
		z-index: 2;
		pointer-events: none;
	}
	.narrow .view {
		pointer-events: auto;
		box-shadow: 0 1px 0 var(--paper-rule);
	}
	.narrow .flow {
		z-index: 1;
		pointer-events: auto;
	}
	/* a tall screen: the words stand in the dusk sky above the building */
	.tall .hero {
		left: var(--pad);
		right: var(--pad);
		width: auto;
		justify-content: flex-start;
		gap: 14px;
	}
	.tall .hero > :not(.tabs) {
		max-width: 34em;
	}
	.tall .hero .motto {
		max-width: none;
	}
	.tall .hero::before {
		display: none;
	}
	.tall .hero .tabs {
		position: static;
		width: 100%;
		margin-bottom: clamp(8px, 3vh, 36px);
	}
	.narrow .hero {
		pointer-events: auto;
	}
	.narrow .hero.gone {
		pointer-events: none;
	}
	.narrow .panel {
		width: auto;
		min-height: calc(100svh - var(--head-h) - var(--band));
		padding: 36px var(--pad) 56px;
		justify-content: flex-start;
	}
	.narrow .ph.big {
		font-size: 30px;
	}

	/* ---------- below the story ---------- */
	.in {
		max-width: var(--max);
		margin: 0 auto;
		padding: var(--gap-sec) var(--pad);
		box-sizing: border-box;
	}
	.sec-lead {
		max-width: 38em;
		margin: 18px 0 clamp(32px, 3.4vw, 52px);
		font-size: 18px;
		line-height: 1.6;
		color: var(--paper-ink);
	}
	.record .in {
		padding-top: clamp(32px, 4vw, 64px);
	}
	.after {
		background: var(--ground);
		color: var(--ink);
	}
	.eyebrow-d {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--glow);
	}
	.at {
		margin-top: 12px;
		font-size: var(--fs-hero);
		letter-spacing: -0.02em;
		line-height: 1.28;
	}
	.al {
		margin: 16px 0 clamp(28px, 3vw, 44px);
		max-width: 30em;
		color: var(--ink-2);
	}
	.next {
		display: flex;
		flex-wrap: wrap;
		gap: 16px clamp(32px, 4vw, 72px);
		margin-top: clamp(28px, 3vw, 44px);
	}
	.next a {
		display: flex;
		flex-direction: column;
		gap: 2px;
		text-decoration-color: rgb(238 240 242 / 0.4);
		padding: 6px 0;
	}
	.nl {
		font-size: 20px;
		font-weight: var(--fw-ui);
		color: var(--ink);
	}
	.ns {
		font-size: var(--fs-small);
		color: var(--ink-3);
	}
	@media (max-width: 720px) {
		.sec-lead {
			font-size: 16px;
		}
	}
	/* a narrow column: the four steps in two rows, a pencil line over each */
	@media (max-width: 1100px) {
		.studio ol {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: 16px;
			border-top: 0;
		}
		.studio li {
			border-top: 1.4px solid var(--pencil);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.photo video {
			display: none;
		}
	}
</style>
