<script lang="ts">
	// One scene: a place cut in two at one of its real uprights — a downpipe, a column, a mullion, a
	// pole. The design's answer is on the left, the engineering's on the right. The scroll slides the
	// two together until they touch, and the band then grows to the screen's width as one place. The
	// first scene opens the page on the neighbourhood as it stands and comes together by itself; the
	// last carries the closing line, the motto and the name.
	// With less motion, each scene is the joined band, still, with its words.
	import Half from './Half.svelte';
	import Lines from './Lines.svelte';
	import { OPENING, REVEAL, SITE, type Scene } from './copy.js';
	import { beatsOf, clamp, ease, frameOf, modeOf, placeOf, type Frame, type Kind } from './geometry.js';
	import { ask, onframe, view } from './view.svelte.js';

	let { scene, kind, id }: { scene: Scene; kind: Kind; id: string } = $props();

	const open = $derived(kind === 'open');
	const reveal = $derived(kind === 'reveal');
	/** the names over the two captions */
	const tags = $derived(scene.tags ?? ['설계', '공학']);

	let section = $state<HTMLElement>();
	let track = $state<HTMLDivElement>();
	let stage = $state<HTMLDivElement>();
	let title = $state<HTMLDivElement>();
	let hl = $state<HTMLDivElement>();
	let hr = $state<HTMLDivElement>();
	let cl = $state<HTMLElement>();
	let cr = $state<HTMLElement>();
	let caps = $state<HTMLDivElement>();
	let sign = $state<HTMLDivElement>();

	/** the films are loaded (the scene is near), and running (it is on screen) */
	let near = $state(false);
	let run = $state(false);
	/** a place that does not move has no films */
	const films = $derived(near && !scene.still);
	/** the words that wait for a beat */
	let joined = $state(false);
	let swapped = $state(false);
	let grown = $state(false);

	// the first scene's films load at once; the others as they come near
	$effect(() => {
		if (!section) return;
		if (open) near = true;
		const io = new IntersectionObserver(
			(es) => {
				for (const e of es) {
					if (e.isIntersecting) near = true;
					run = e.isIntersecting && e.intersectionRatio > 0;
				}
			},
			{ rootMargin: '0px', threshold: [0, 0.01] }
		);
		const far = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && (near = true), { rootMargin: '25% 0px' });
		io.observe(section);
		far.observe(section);
		return () => {
			io.disconnect();
			far.disconnect();
		};
	});

	// the stage: measured when the screen changes, placed on every frame
	$effect(() => {
		if (view.reduced) return;
		if (!track || !stage || !title || !hl || !hr) return;
		const st = stage;
		const tr = track;
		const tt = title;
		const L = hl;
		const R = hr;
		let f: Frame | null = null;
		let size = '';
		const born = performance.now();

		const measure = () => {
			const mode = modeOf();
			const W = st.clientWidth;
			const H = st.clientHeight;
			const head = parseFloat(getComputedStyle(st).getPropertyValue('--head-h')) || 72;
			const pad = Math.min(64, Math.max(20, 0.044 * W));
			const capw = Math.max(200, Math.min(440, 0.36 * W - 16, W / 2 - pad - 16));
			st.style.setProperty('--capw', `${capw}px`);
			let belowH = 0;
			if (reveal) belowH = mode === 'short' ? 0 : (sign?.offsetHeight ?? 0);
			else if (mode === 'tall') belowH = caps?.offsetHeight ?? 0;
			else if (mode === 'wide') belowH = Math.max(cl?.offsetHeight ?? 0, cr?.offsetHeight ?? 0);
			f = frameOf({ mode, W, H, head, titleH: tt.offsetHeight, belowH });
			st.dataset.mode = mode;
			tt.style.top = `${f.titleTop}px`;
			if (mode === 'tall') {
				for (const [el, left] of [
					[L, 0],
					[R, W / 2]
				] as const) {
					Object.assign(el.style, { left: `${left}px`, right: 'auto', top: `${f.bandTop}px`, width: `${W / 2}px`, height: `${f.hmax}px` });
				}
				if (caps) caps.style.top = `${f.bandTop + f.hmax + f.gapC}px`;
				// the answers stand in the column under the pictures here: drop what the wide layout moved them by
				for (const el of [cl, cr]) if (el) el.style.transform = '';
			} else {
				Object.assign(L.style, { left: `${W / 2 - f.wmax}px`, right: 'auto', top: `${f.cy - f.hmax / 2}px`, width: `${f.wmax}px`, height: `${f.hmax}px` });
				Object.assign(R.style, { left: `${W / 2}px`, right: 'auto', top: `${f.cy - f.hmax / 2}px`, width: `${f.wmax}px`, height: `${f.hmax}px` });
				if (caps) caps.style.top = '0px';
			}
		};

		const place = () => {
			const key = `${st.clientWidth}x${st.clientHeight}x${modeOf()}`;
			if (key !== size || !f) {
				size = key;
				measure();
			}
			if (!f) return;
			const r = tr.getBoundingClientRect();
			const span = Math.max(1, r.height - st.clientHeight);
			const p = clamp(-r.top / span);
			const t = (performance.now() - born - 700) / 1200;
			const auto = open ? ease(clamp(t)) : 0;
			const b = beatsOf(kind, f.mode, p, auto);
			const at = placeOf(f, b.j, b.k);
			L.style.transform = `translate3d(${-at.x}px,0,0) scale(${at.s})`;
			R.style.transform = `translate3d(${at.x}px,0,0) scale(${at.s})`;
			if (f.mode !== 'tall') {
				if (cl) cl.style.transform = `translate3d(${at.capLx}px,${at.capY}px,0)`;
				if (cr) cr.style.transform = `translate3d(${at.capRx}px,${at.capY}px,0)`;
			}
			if (sign) sign.style.transform = `translate3d(${f.pad}px,${f.mode === 'tall' ? f.bandTop + f.hmax + f.gapC : at.capY}px,0)`;
			joined = b.j > 0.995;
			// the opening hands its title to the scene's name, when the scene has one
			swapped = b.swap && !!scene.name;
			grown = f.mode === 'tall' ? b.j > 0.995 : b.k > 0.9;
			// the first scene comes together by itself: keep the frames coming until it has
			if (open && t < 1) ask();
		};

		const ro = new ResizeObserver(() => {
			size = '';
			ask();
		});
		ro.observe(st);
		ro.observe(tt);
		const off = onframe(place);
		void document.fonts?.ready.then(() => {
			size = '';
			ask();
		});
		return () => {
			ro.disconnect();
			off();
		};
	});
</script>

{#snippet answers()}
	<p class="cap l" bind:this={cl}><span class="tag">{tags[0]}</span>{scene.design}</p>
	<p class="cap r" bind:this={cr}><span class="tag">{tags[1]}</span>{scene.engineering}</p>
{/snippet}

{#snippet named()}
	<h2 class="name">{scene.name}</h2>
	<p class="problem">{scene.problem}</p>
{/snippet}

{#snippet signature()}
	<p class="motto"><Lines lines={REVEAL.motto} /></p>
	<p class="mark">{SITE.name}</p>
	<p class="house">{SITE.house}</p>
{/snippet}

{#if view.reduced}
	<section class="calm {kind}" {id} bind:this={section}>
		<div class="words">
			{#if open}<h1 class="hero"><Lines lines={OPENING.title} /></h1>{/if}
			{#if reveal}
				<h2 class="closing"><Lines lines={REVEAL.title} /></h2>
			{:else if scene.name}
				{@render named()}
			{/if}
		</div>
		<div class="band">
			<Half key={scene.key} side="l" alt={scene.altL} flow eager={open} />
			<Half key={scene.key} side="r" alt={scene.altR} flow eager={open} />
		</div>
		{#if reveal}
			<div class="sign">{@render signature()}</div>
		{:else}
			<div class="answers">
				<p class="cap"><span class="tag">{tags[0]}</span>{scene.design}</p>
				<p class="cap"><span class="tag">{tags[1]}</span>{scene.engineering}</p>
			</div>
		{/if}
	</section>
{:else}
	<section class="pinned {kind}" {id} bind:this={section}>
		<div class="track" bind:this={track}>
			<div class="stage" bind:this={stage}>
				<div class="title" bind:this={title}>
					{#if open}
						<h1 class="hero" class:off={swapped}><Lines lines={OPENING.title} /></h1>
						{#if scene.name}<div class="named" class:off={!swapped}>{@render named()}</div>{/if}
					{:else if reveal}
						<h2 class="closing"><Lines lines={REVEAL.title} /></h2>
					{:else}
						<div class="named">{@render named()}</div>
					{/if}
				</div>
				<Half key={scene.key} side="l" alt={scene.altL} film={films} {run} eager={open} bind:el={hl} />
				<Half key={scene.key} side="r" alt={scene.altR} film={films} {run} eager={open} bind:el={hr} />
				{#if reveal}
					<div class="sign" class:on={grown} bind:this={sign}>{@render signature()}</div>
				{:else}
					<div class="caps" class:on={joined} bind:this={caps}>{@render answers()}</div>
				{/if}
			</div>
		</div>
		<div class="after">
			{#if reveal}
				<div>{@render signature()}</div>
			{:else}
				{#if scene.problem}<p class="problem">{scene.problem}</p>{/if}
				<p class="cap"><span class="tag">{tags[0]}</span>{scene.design}</p>
				<p class="cap"><span class="tag">{tags[1]}</span>{scene.engineering}</p>
			{/if}
		</div>
	</section>
{/if}

<style>
	/* ---------- the words, wherever they stand ---------- */
	.hero {
		font-size: var(--fs-hero);
	}
	.name {
		font-size: var(--fs-scene);
	}
	.closing {
		font-size: var(--fs-reveal);
	}
	/* the motto heads the signature under the last band: the programme's own words, then its name */
	.motto {
		margin-bottom: 14px;
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.problem {
		margin-top: 10px;
		max-width: 34em;
		color: var(--ink-2);
	}
	.cap {
		color: var(--ink-2);
		line-height: 1.65;
	}
	.tag {
		color: var(--ink);
		font-weight: var(--fw-ui);
		margin-right: 0.7em;
	}
	.mark {
		font-size: clamp(17px, calc(12px + 0.55vw), 20px);
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
		line-height: 1.35;
	}
	.house {
		margin-top: 2px;
		font-size: var(--fs-small);
		color: var(--ink-3);
	}

	/* ---------- the pinned stage ---------- */
	.track {
		position: relative;
		height: 210svh;
	}
	.open .track {
		height: 220svh;
	}
	.reveal .track {
		height: 220svh;
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.title {
		position: absolute;
		left: var(--pad);
		right: var(--pad);
		/* before the page has measured itself; the script sets the real place */
		top: calc(var(--head-h) + 8svh);
		display: grid;
	}
	.title > :global(*) {
		grid-area: 1 / 1;
	}
	.hero,
	.named {
		transition: opacity 420ms ease;
	}
	.off {
		opacity: 0;
		pointer-events: none;
	}
	.stage :global(.half) {
		transform-origin: 100% 50%;
		will-change: transform;
	}
	.stage :global(.half.r) {
		transform-origin: 0% 50%;
	}
	/* before the script: the arriving spread, near enough to where the script will put it */
	.stage :global(.half) {
		top: calc(var(--head-h) + 30svh);
		width: min(560px, 36vw);
		aspect-ratio: 16 / 9;
	}
	.stage :global(.half.l) {
		left: var(--pad);
	}
	.stage :global(.half.r) {
		right: var(--pad);
	}
	.caps {
		position: absolute;
		inset: 0 0 auto 0;
		opacity: 0;
		transition: opacity 420ms ease;
	}
	.caps.on {
		opacity: 1;
	}
	.caps .cap {
		position: absolute;
		left: 0;
		top: 0;
		width: var(--capw, 400px);
	}
	.stage .sign {
		position: absolute;
		left: 0;
		top: 0;
		opacity: 0;
		transition: opacity 520ms ease;
	}
	.stage .sign.on {
		opacity: 1;
	}
	.after {
		display: none;
	}

	/* a phone or a portrait tablet: the halves come in from the edges; the answers stack under the band */
	@media (max-width: 1024px) and (orientation: portrait) {
		.track {
			height: 165svh;
		}
		.open .track {
			height: 150svh;
		}
		.reveal .track {
			height: 170svh;
		}
		.stage :global(.half) {
			width: 50vw;
			aspect-ratio: auto;
			height: min(66vw, 45svh);
			top: calc(var(--head-h) + 26svh);
		}
		.stage :global(.half.l) {
			left: 0;
			transform: translate3d(-34vw, 0, 0);
		}
		.stage :global(.half.r) {
			right: auto;
			left: 50vw;
			transform: translate3d(34vw, 0, 0);
		}
		.caps {
			left: var(--pad);
			right: var(--pad);
			top: calc(var(--head-h) + 26svh + min(66vw, 45svh) + 16px);
			display: flex;
			flex-direction: column;
			gap: 10px;
		}
		.caps .cap {
			position: static;
			width: auto;
		}
	}
	/* a short screen: the stage keeps the name and the band; the rest of the words follow it */
	@media (max-height: 559px) and (orientation: landscape), (max-height: 559px) and (min-width: 1025px) {
		.stage .problem,
		.caps,
		.stage .sign {
			display: none;
		}
		.after {
			display: flex;
			flex-direction: column;
			gap: 10px;
			max-width: 46em;
			padding: 8px var(--pad) 56px;
		}
		.after .problem {
			margin: 0 0 6px;
			color: var(--ink);
		}
	}

	/* ---------- less motion: the joined band, still ---------- */
	.calm {
		padding: clamp(56px, 8vw, 112px) 0 0;
	}
	.calm.open {
		padding-top: calc(var(--head-h) + clamp(32px, 6vw, 80px));
	}
	.calm .words,
	.calm .answers,
	.calm .sign {
		padding: 0 var(--pad);
	}
	.calm .hero {
		margin-bottom: clamp(32px, 5vw, 64px);
	}
	.calm .band {
		--ar: 16 / 9;
		display: grid;
		grid-template-columns: 1fr 1fr;
		margin-top: clamp(20px, 2.4vw, 32px);
	}
	.calm .answers {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 24px;
		margin-top: 16px;
	}
	.calm .answers .cap {
		max-width: 30em;
	}
	.calm .answers .cap:last-child {
		padding-left: calc(var(--pad) * 0.5);
	}
	.calm .sign {
		margin-top: 16px;
	}
	@media (max-width: 1024px) and (orientation: portrait) {
		.calm .band {
			--ar: 3 / 4;
		}
		.calm .answers {
			grid-template-columns: 1fr;
			gap: 10px;
		}
		.calm .answers .cap:last-child {
			padding-left: 0;
		}
	}
</style>
