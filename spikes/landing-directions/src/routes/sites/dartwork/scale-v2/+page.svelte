<script lang="ts">
	// dartwork landing — five photographs, each at its own width of view: a pore, a machine, a
	// building, a plant, a city. Each is one field of work. Between them the camera pulls back
	// fast, and a gauge reads the width of the view the whole way.
	// See notes/dartwork/scale-v2.md.
	import '@fontsource-variable/hanken-grotesk/wght.css';
	import '@fontsource-variable/red-hat-mono/wght.css';
	import type { Attachment } from 'svelte/attachments';
	import Header from '#lib/dartwork/scale-v2/Header.svelte';
	import Still from '#lib/dartwork/scale-v2/Still.svelte';
	import { createEngine } from '#lib/dartwork/scale-v2/engine.js';
	import { MEDIA } from '#lib/dartwork/scale-v2/media.js';
	import {
		DECADES,
		LENGTH,
		MINOR,
		S_MIN,
		opening,
		openingAt,
		placeAt,
		readout,
		scenes,
		site,
		scaleAt,
		wordsAt
	} from '#lib/dartwork/scale-v2/score.js';

	/** the still composition replaces the moving one: by preference, or when it cannot be drawn */
	let reduced = $state(false);
	let undrawable = $state(false);
	let ready = $state(false);

	const year = new Date().getFullYear();
	const first = readout(scaleAt(placeAt(0)));

	const page: Attachment<HTMLElement> = () => {
		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		const onMotion = () => (reduced = mq.matches);
		onMotion();
		mq.addEventListener('change', onMotion);
		return () => mq.removeEventListener('change', onMotion);
	};

	const shot: Attachment<HTMLElement> = (root) => {
		const canvas = root.querySelector('canvas')!;
		const track = root.querySelector<HTMLElement>('.track')!;
		const words = root.querySelector<HTMLElement>('.words')!;
		const gauge = root.querySelector<HTMLElement>('.gauge')!;
		const valueEl = root.querySelector<HTMLElement>('.value')!;
		const unitEl = root.querySelector<HTMLElement>('.unit')!;
		const strip = root.querySelector<HTMLElement>('.strip')!;
		const openEl = root.querySelector<HTMLElement>('.opening')!;
		const lineEls = [...root.querySelectorAll<HTMLElement>('.line')];

		const narrow = innerWidth < 720;
		const engine = createEngine(
			canvas,
			narrow,
			() => (ready = true),
			() => (undrawable = true)
		);
		if (!engine) {
			undrawable = true;
			return;
		}

		let decade = 200;
		/** one screen height of scroll, in px */
		let unit = 1;
		const measure = () => {
			engine.resize();
			unit = track.offsetHeight / (LENGTH + 1);
			decade = innerWidth < 720 ? 120 : 208;
			gauge.style.setProperty('--d', `${decade}px`);
		};

		let u = -1;
		let mx = 0;
		let my = 0;
		let tmx = 0;
		let tmy = 0;
		let last = performance.now();
		const t0 = last;
		let raf = 0;
		let shownValue = '';
		let shownUnit = '';

		const show = (el: HTMLElement, o: number) => {
			el.style.opacity = o.toFixed(3);
			el.style.visibility = o < 0.004 ? 'hidden' : 'visible';
		};

		const frame = (now: number) => {
			raf = requestAnimationFrame(frame);
			const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
			last = now;
			const y = scrollY;
			const target = Math.min(LENGTH, y / unit);
			const dim = Math.min(1, Math.max(0, (y - LENGTH * unit) / (unit * 0.75)));
			// the camera follows the scroll with a little weight
			if (u < 0) u = target;
			u += (target - u) * (1 - Math.exp(-dt * 8));
			if (Math.abs(target - u) < 1e-4) u = target;
			mx += (tmx - mx) * (1 - Math.exp(-dt * 3));
			my += (tmy - my) * (1 - Math.exp(-dt * 3));

			const place = placeAt(u);
			engine.draw({ place, time: (now - t0) / 1000, dim, mx, my });

			const s = scaleAt(place);
			const r = readout(s);
			if (r.value !== shownValue) valueEl.textContent = shownValue = r.value;
			if (r.unit !== shownUnit) unitEl.textContent = shownUnit = r.unit;
			strip.style.transform = `translate3d(${(-(s - S_MIN) * decade).toFixed(2)}px,0,0)`;

			const away = 1 - Math.min(1, dim * 1.8);
			show(openEl, openingAt(u) * away);
			for (let i = 0; i < lineEls.length; i++) show(lineEls[i], wordsAt(i, u) * away);
			show(gauge, away);
			words.style.pointerEvents = away < 0.5 ? 'none' : '';
		};

		const onMove = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			tmx = (e.clientX / innerWidth - 0.5) * 2;
			tmy = -(e.clientY / innerHeight - 0.5) * 2;
		};
		// a hidden tab draws nothing
		const onVisible = () => {
			cancelAnimationFrame(raf);
			if (!document.hidden) {
				last = performance.now();
				raf = requestAnimationFrame(frame);
			}
		};

		measure();
		document.fonts?.ready.then(measure);
		addEventListener('resize', measure);
		addEventListener('pointermove', onMove, { passive: true });
		document.addEventListener('visibilitychange', onVisible);
		raf = requestAnimationFrame(frame);

		return () => {
			cancelAnimationFrame(raf);
			removeEventListener('resize', measure);
			removeEventListener('pointermove', onMove);
			document.removeEventListener('visibilitychange', onVisible);
			engine.destroy();
		};
	};
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
	<meta name="theme-color" content="#04060b" />
	<link rel="icon" href="data:," />
</svelte:head>

<div class="sc" id="top" {@attach page}>
	<a class="skip" href="#contact">Skip to contact</a>
	<Header email={site.email} />

	<main lang="en">
		{#if reduced || undrawable}
			<Still />
		{:else}
			<div class="shot" class:ready {@attach shot}>
				<div class="stage">
					<picture>
						<source media="(max-width: 720px)" srcset="{MEDIA}/pore-m.webp" />
						<img class="poster" src="{MEDIA}/pore.webp" alt="" />
					</picture>
					<canvas></canvas>
				</div>

				<div class="words">
					<div class="opening">
						<h1>{opening.title}</h1>
						<p>{opening.text}</p>
					</div>
					{#each scenes as scene (scene.id)}
						<div class="line" style:opacity="0" style:visibility="hidden">
							<h2>{scene.name}</h2>
							<p>{scene.text}</p>
						</div>
					{/each}
				</div>

				<div class="gauge" aria-hidden="true">
					<div class="read">
						<p class="number">
							<span class="value">{first.value}</span><span class="unit">{first.unit}</span>
						</p>
						<p class="what">scale of this scene</p>
					</div>
					<div class="dial">
						<div class="rule"></div>
						<div class="index"></div>
						<div class="window">
							<div class="strip">
								{#each DECADES as d, i (d.s)}
									<span class="major" style:--i={i}><i></i>{d.label}</span>
									{#if i < DECADES.length - 1}
										{#each MINOR as m (m)}
											<span class="minor" style:--i={i + m}></span>
										{/each}
									{/if}
								{/each}
							</div>
						</div>
					</div>
				</div>

				<div class="track" style:--len={LENGTH}></div>
			</div>
		{/if}

		<section class="end" class:still={reduced || undrawable} id="contact">
			<div class="reach">
				<h2>{site.closing}</h2>
				<p class="mail"><a href="mailto:{site.email}">{site.email}</a></p>
				<p class="method">{site.method}</p>
			</div>

			<div class="open" id="open-source">
				<h3>Open source</h3>
				<ul>
					{#each site.open as tool (tool.name)}
						<li>
							<a href={tool.href} rel="noopener">{tool.name}</a>
							<span class="about">{tool.text}</span>
							<span class="licence">{tool.licence}</span>
						</li>
					{/each}
				</ul>
			</div>
		</section>
	</main>

	<footer>
		<span>© {year} dartwork</span>
		<a href="#top">Back to the top</a>
	</footer>
</div>

<style>
	:global(html) {
		background: #04060b;
	}
	:global(body) {
		margin: 0;
	}
	.sc {
		--sc-ink: #eef1f6;
		--sc-soft: rgb(238 241 246 / 0.8);
		--sc-faint: rgb(238 241 246 / 0.62);
		--sc-line: rgb(238 241 246 / 0.28);
		--sc-amber: #ffa53d;
		--sc-pad: 40px;
		--sc-head: 72px;
		--sc-title: clamp(36px, 4.7vw, 72px);
		--sc-read: clamp(64px, 9.4vw, 148px);
		--sc-sans: 'Hanken Grotesk Variable', system-ui, sans-serif;
		--sc-mono: 'Red Hat Mono Variable', ui-monospace, monospace;
		position: relative;
		min-height: 100vh;
		background: #04060b;
		color: var(--sc-ink);
		font-family: var(--sc-sans);
		font-weight: 400;
		-webkit-font-smoothing: antialiased;
		-webkit-text-size-adjust: 100%;
		overflow-x: clip;
	}
	.sc :global(*) {
		box-sizing: border-box;
	}
	.skip {
		position: fixed;
		z-index: 30;
		top: 12px;
		left: 12px;
		padding: 10px 14px;
		background: var(--sc-ink);
		color: #04060b;
		font-size: 15px;
		transform: translateY(-200%);
	}
	.skip:focus {
		transform: none;
	}

	/* the moving picture: fixed behind the page from the first screen to the last */
	.stage {
		position: fixed;
		inset: 0 0 auto 0;
		height: 100vh;
		height: 100lvh;
		overflow: hidden;
		background: #04060b;
	}
	.poster,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.poster {
		object-fit: cover;
		transform: scale(1.09);
		filter: brightness(0.7);
	}
	canvas {
		opacity: 0;
		transition: opacity 0.6s ease;
	}
	.ready canvas {
		opacity: 1;
	}
	/* the scroll the pull-back takes, and one more screen for the last one to rise over the city */
	.track {
		height: calc((var(--len) + 1) * 100vh);
		height: calc((var(--len) + 1) * 100lvh);
	}

	/* the words: one place on the screen, one line at a time */
	.words {
		position: fixed;
		z-index: 5;
		left: var(--sc-pad);
		bottom: 104px;
		width: min(38rem, 46vw);
	}
	.words > div {
		position: absolute;
		left: 0;
		bottom: 0;
		width: 100%;
	}
	h1,
	.words h2,
	.reach h2 {
		margin: 0;
		font-size: var(--sc-title);
		font-weight: 500;
		line-height: 1.02;
		letter-spacing: -0.032em;
		text-wrap: balance;
	}
	.words p {
		margin: 18px 0 0;
		max-width: 27em;
		font-size: 19px;
		line-height: 1.5;
		color: var(--sc-soft);
		text-wrap: pretty;
		text-shadow: 0 0 18px rgb(4 6 11 / 0.6);
	}

	/* the gauge: how wide the view is, and where that sits between a nanometre and ten kilometres */
	.gauge {
		position: fixed;
		z-index: 5;
		inset: auto 0 0 0;
		height: 0;
		pointer-events: none;
	}
	.read {
		position: absolute;
		right: var(--sc-pad);
		bottom: 96px;
		text-align: right;
	}
	.number {
		margin: 0;
		font-family: var(--sc-mono);
		font-size: var(--sc-read);
		font-weight: 400;
		line-height: 0.86;
		letter-spacing: -0.055em;
		white-space: pre;
		font-variant-numeric: tabular-nums;
	}
	.unit {
		margin-left: 0.2em;
	}
	.what {
		margin: 14px 0 0;
		font-family: var(--sc-mono);
		font-size: 13px;
		letter-spacing: 0.01em;
		color: var(--sc-soft);
		text-shadow: 0 0 12px rgb(4 6 11 / 0.7);
	}
	.dial {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 22px;
		height: 44px;
	}
	.rule {
		position: absolute;
		left: var(--sc-pad);
		right: var(--sc-pad);
		top: 0;
		height: 7px;
		border-top: 1px solid var(--sc-line);
		border-left: 1px solid var(--sc-line);
		border-right: 1px solid var(--sc-line);
	}
	.index {
		position: absolute;
		left: 50%;
		top: -12px;
		width: 1px;
		height: 30px;
		background: var(--sc-amber);
	}
	.window {
		position: absolute;
		left: var(--sc-pad);
		right: var(--sc-pad);
		top: 0;
		bottom: 0;
		overflow: hidden;
		-webkit-mask-image: linear-gradient(to right, transparent, #000 9%, #000 91%, transparent);
		mask-image: linear-gradient(to right, transparent, #000 9%, #000 91%, transparent);
	}
	.strip {
		position: absolute;
		left: calc(50vw - var(--sc-pad));
		top: 0;
		will-change: transform;
	}
	.strip span {
		position: absolute;
		top: 0;
		left: calc(var(--i) * var(--d, 208px));
	}
	.major {
		padding-top: 19px;
		font-family: var(--sc-mono);
		font-size: 12px;
		line-height: 1;
		color: var(--sc-soft);
		white-space: nowrap;
		transform: translateX(-0.5px);
	}
	.major i {
		position: absolute;
		left: 0;
		top: 0;
		width: 1px;
		height: 12px;
		background: var(--sc-ink);
	}
	.minor {
		width: 1px;
		height: 5px;
		background: var(--sc-line);
	}

	/* the last screen: the city stays lit behind it */
	.end {
		position: relative;
		z-index: 6;
		min-height: 100vh;
		min-height: 100svh;
		padding: calc(var(--sc-head) + 12vh) var(--sc-pad) 72px;
		display: grid;
		grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
		gap: 64px;
		align-items: end;
	}
	.end.still {
		min-height: 0;
		padding-top: 18vh;
	}
	.mail {
		margin: 36px 0 0;
		font-size: clamp(22px, 2.4vw, 34px);
		font-weight: 500;
		letter-spacing: -0.015em;
	}
	.mail a {
		color: inherit;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		text-decoration-color: var(--sc-amber);
		overflow-wrap: anywhere;
	}
	.mail a:hover {
		color: var(--sc-amber);
	}
	.method {
		margin: 28px 0 0;
		max-width: 26em;
		font-size: 18px;
		line-height: 1.5;
		color: var(--sc-soft);
	}
	.open h3 {
		margin: 0 0 14px;
		font-size: 18px;
		font-weight: 500;
	}
	.open ul {
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--sc-line);
	}
	.open li {
		display: grid;
		grid-template-columns: 9.5em minmax(0, 1fr) auto;
		gap: 20px;
		align-items: baseline;
		padding: 18px 0;
		border-bottom: 1px solid var(--sc-line);
		font-size: 16px;
		line-height: 1.45;
	}
	.open li a {
		font-size: 18px;
		font-weight: 500;
		color: inherit;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		text-decoration-color: var(--sc-faint);
	}
	.open li a:hover {
		color: var(--sc-amber);
		text-decoration-color: var(--sc-amber);
	}
	.about {
		color: var(--sc-soft);
	}
	.licence {
		font-family: var(--sc-mono);
		font-size: 13px;
		color: var(--sc-faint);
	}
	footer {
		position: relative;
		z-index: 6;
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0 var(--sc-pad) 28px;
		font-family: var(--sc-mono);
		font-size: 13px;
		color: var(--sc-faint);
	}
	footer a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: inherit;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25em;
	}
	footer a:hover {
		color: var(--sc-ink);
	}
	.sc a:focus-visible {
		outline: 2px solid var(--sc-amber);
		outline-offset: 4px;
	}

	@media (max-width: 1100px) {
		.sc {
			--sc-read: clamp(60px, 7.6vw, 84px);
			--sc-title: clamp(34px, 4.2vw, 46px);
		}
		.words {
			width: min(30rem, 44vw);
		}
		.words p {
			font-size: 17px;
		}
		.end {
			grid-template-columns: minmax(0, 1fr);
			gap: 56px;
			align-items: start;
			align-content: end;
		}
		.open {
			max-width: 44rem;
		}
	}
	@media (max-width: 720px) {
		.sc {
			--sc-pad: 20px;
			--sc-head: 60px;
			--sc-read: 68px;
		}
		.words {
			bottom: 214px;
			width: calc(100vw - 2 * var(--sc-pad));
		}
		.words p {
			margin-top: 12px;
			font-size: 16px;
		}
		.read {
			bottom: 84px;
		}
		.what {
			margin-top: 10px;
			font-size: 12px;
		}
		.dial {
			bottom: 14px;
		}
		.end {
			grid-template-columns: minmax(0, 1fr);
			gap: 56px;
			padding-bottom: 48px;
		}
		.open li {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 4px 16px;
		}
		.open li .about {
			grid-column: 1 / -1;
			grid-row: 2;
		}
	}
</style>
