<script lang="ts">
	import '@fontsource-variable/archivo/wght.css';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import Header from '#lib/dartwork/solver/Header.svelte';
	import Field, { type Track } from '#lib/dartwork/solver/Field.svelte';
	import { CONTACT, EMAIL, FIELDS, HERO, NAV, PATH, WORKS } from '#lib/dartwork/solver/content.js';
	import { MEDIA } from '#lib/dartwork/solver/media.js';
	import { fadeUnderHeader } from '#lib/dartwork/solver/fade.js';
	import type { Kind } from '#lib/dartwork/solver/engine.js';

	// One scene to open, one per field, one to close.
	const kinds: Kind[] = ['sources', ...FIELDS.map((f) => f.kind), 'open'];
	/** Screens of scroll each field gets. */
	const SEG = 0.85;

	// The page stands without the canvas (reduced motion, no WebGL, no script): the same content in
	// order, each field beside a still of itself. The canvas takes over once it has drawn.
	let live = $state(false);
	let drawn = $state(false);
	let failed = $state(false);
	let active = $state(0);
	let root = $state<HTMLElement>();
	let fieldsEl = $state<HTMLElement>();
	let pathEl = $state<HTMLElement>();
	let contactEl = $state<HTMLElement>();
	let footEl = $state<HTMLElement>();
	let footH = $state(0);
	let arrived = -1;
	let fixed = $state<{ scene: number; p: number; frames: number }>();
	let bare = $state(false);

	$effect(() => {
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		const decide = () => (live = !reduce.matches && !failed);
		decide();
		reduce.addEventListener('change', decide);
		return () => reduce.removeEventListener('change', decide);
	});

	$effect(() => {
		if (!import.meta.env.DEV) return;
		// Development only: hold one scene still to make the stills (?shot=scene,progress,frames).
		const query = new URLSearchParams(location.search);
		const shot = query.get('shot');
		if (shot) {
			const [scene, p, frames] = shot.split(',').map(Number);
			fixed = { scene, p: p ?? 1, frames: frames ?? 200 };
		}
		bare = query.has('bare');
	});

	$effect(() => {
		if (root) return fadeUnderHeader(root);
	});

	const clamp = (x: number) => Math.min(1, Math.max(0, x));
	const ease = (x: number) => {
		const t = clamp(x);
		return t * t * (3 - 2 * t);
	};

	function track(portrait: boolean): Track {
		const vh = innerHeight;
		const y = scrollY;
		const head = portrait ? 60 : 72;
		const rest: [number, number] = portrait ? [0.36, 0.54] : [0.3, 0.52];
		if (fixed || !fieldsEl || !pathEl || !contactEl) {
			// A field's own still shows the whole body; the opening keeps the page's framing.
			const whole: [number, number] = [-0.3, -0.2];
			return {
				a: fixed?.scene ?? 0,
				w: 0,
				pa: fixed?.p ?? 0,
				pb: 0,
				gain: 1,
				open: fixed && fixed.scene > 0 ? whole : rest,
				head: fixed && fixed.scene > 0 ? 0 : head,
				foot: 0
			};
		}
		const top = fieldsEl.offsetTop;
		const seg = SEG * vh;
		const n = FIELDS.length;
		const span = 0.34 * vh;
		// Where one scene hands over to the next.
		const bounds = [top - 0.32 * vh];
		for (let k = 1; k < n; k++) bounds.push(top + k * seg);
		bounds.push(contactEl.offsetTop - 0.2 * vh);
		let a = 0;
		while (a < bounds.length && y >= bounds[a] + span / 2) a++;
		const w = a < bounds.length ? ease((y - (bounds[a] - span / 2)) / span) : 0;
		const progress = (scene: number) =>
			scene >= 1 && scene <= n ? clamp((y - (top + (scene - 1) * seg) - 0.1 * seg) / (0.66 * seg)) : 0;
		const now = Math.min(n - 1, Math.max(0, (w < 0.5 ? a : a + 1) - 1));
		if (now !== active) active = now;
		// Past the fields the text takes more of the screen and the field steps back.
		const back =
			ease((y - (pathEl.offsetTop - (portrait ? 1.12 : 0.9) * vh)) / ((portrait ? 0.42 : 0.5) * vh)) *
			(1 - ease((y - (contactEl.offsetTop - 0.3 * vh)) / (0.3 * vh)));
		const open: [number, number] = portrait
			? [rest[0] - 0.6 * back, rest[1] - 0.53 * back]
			: [rest[0] + 0.26 * back, rest[1] + 0.24 * back];
		const gain = portrait ? 1 - 0.76 * back : 1 - 0.3 * back;
		const foot = footEl ? Math.max(0, vh - footEl.getBoundingClientRect().top) : 0;
		// On a phone the list rides up over the field, so it holds back until it is nearly in place.
		const arrive = portrait ? ease((y - (top - 0.3 * vh)) / (0.26 * vh)) : 1;
		if (arrive !== arrived) {
			arrived = arrive;
			root?.style.setProperty('--arrive', arrive.toFixed(3));
		}
		return { a, w, pa: progress(a), pb: progress(a + 1), gain, open, head, foot };
	}

	// A field's name jumps to the middle of its stretch of the scroll.
	function jump(event: MouseEvent, index: number) {
		if (!live || !fieldsEl) return;
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		scrollTo({ top: fieldsEl.offsetTop + (index + 0.55) * SEG * innerHeight });
	}
</script>

<svelte:head>
	<title>dartwork — Engineering problems, whatever field they come from</title>
	<meta
		name="description"
		content="Dartwork does contract research in engineering and science, from an open question to a running system: molecules, heat, inference, learning and control."
	/>
	<meta name="theme-color" content="#0a0c11" />
</svelte:head>

<div class="dw" class:still={!live} class:bare id="top" bind:this={root} style:--n={FIELDS.length} style:--seg={SEG} style:--foot="{footH}px">
	<picture class="poster" class:covered={live && drawn}>
		<source media="(max-width: 859.98px)" srcset="{MEDIA}/open-portrait.webp" />
		<img src="{MEDIA}/open.webp" alt={HERO.alt} width="2160" height="1350" fetchpriority="high" />
	</picture>
	{#if live}
		<div class="canvas" class:drawn>
			<Field {kinds} {track} {fixed} onfail={() => (failed = true)} onlive={() => (drawn = true)} />
		</div>
	{/if}

	<Header />

	<main>
		<section class="hero">
			<div class="copy">
				<h1 data-fade>{HERO.title}</h1>
				<p class="lead" data-fade>{HERO.lead}</p>
				<p class="actions" data-fade>
					<a class="primary" href="mailto:{EMAIL}">{HERO.primary}</a>
					<a class="plain" href="#fields">{HERO.secondary}</a>
				</p>
			</div>
		</section>

		<section class="fields" id="fields" aria-label="Fields" bind:this={fieldsEl}>
			<div class="pin">
				<ul class="names">
					{#each FIELDS as field, i (field.id)}
						<li id="field-{field.id}" class:on={i === active}>
							<div class="say" data-fade>
								<h2>
									<a href="#field-{field.id}" onclick={(event) => jump(event, i)}>{field.name}</a>
								</h2>
								<p aria-hidden={live && i !== active ? 'true' : undefined}>{field.line}</p>
							</div>
							<img
								src="{MEDIA}/{field.kind}.webp"
								alt={field.alt}
								width="1200"
								height="1000"
								loading="lazy"
								decoding="async"
							/>
						</li>
					{/each}
				</ul>
			</div>
		</section>

		<section class="path" id="about" bind:this={pathEl}>
			<div class="col">
				<h2 data-fade>{PATH.title}</h2>
				<p class="method" data-fade>{PATH.method}</p>
				<ol class="steps">
					{#each PATH.steps as step (step.title)}
						<li data-fade>
							<h3>{step.title}</h3>
							<p>{step.line}</p>
						</li>
					{/each}
				</ol>
			</div>
		</section>

		<section class="works" id="works">
			<div class="col">
				<h2 data-fade>{WORKS.title}</h2>
				<ul class="tools">
					{#each WORKS.tools as tool (tool.name)}
						<li data-fade>
							<a href={tool.href}>{tool.name}</a>
							<span>{tool.line}</span>
							<span class="license">{tool.license}</span>
						</li>
					{/each}
				</ul>
			</div>
		</section>

		<section class="contact" id="contact" bind:this={contactEl}>
			<div class="col">
				<h2 data-fade>{CONTACT.lead}<br />{CONTACT.rest}</h2>
				<p class="mail" data-fade><a href="mailto:{EMAIL}">{EMAIL}</a></p>
				<p class="note" data-fade>{CONTACT.note}</p>
			</div>
		</section>
	</main>

	<footer bind:this={footEl} bind:offsetHeight={footH}>
		<a class="home" href="#top"><Wordmark height={16} label="dartwork" /></a>
		<nav aria-label="Footer">
			{#each NAV as link (link.href)}
				<a href={link.href}>{link.label}</a>
			{/each}
			<a href="#contact">Contact</a>
		</nav>
		<p>© 2026 {CONTACT.company} · {CONTACT.place}</p>
	</footer>
</div>

<style>
	:global(html) {
		background: #0a0c11;
		scroll-behavior: smooth;
	}
	:global(body) {
		margin: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		:global(html) {
			scroll-behavior: auto;
		}
	}

	.dw {
		--ground: #0a0c11;
		--text: #f1f3f6;
		--text-2: #b6bcc8;
		--text-3: #838c9c;
		--line: rgb(220 230 255 / 0.12);
		--line-2: rgb(220 230 255 / 0.3);
		--warm: #ffd9a3;
		--bar: 72px;
		--pad: clamp(20px, 4.4vw, 64px);

		position: relative;
		min-height: 100vh;
		overflow-x: clip;
		background: var(--ground);
		color: var(--text);
		font-family: 'Archivo Variable', 'Helvetica Neue', Arial, sans-serif;
		font-size: 16px;
		line-height: 1.5;
		font-synthesis: none;
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
		text-rendering: optimizeLegibility;
	}
	.dw :global(*),
	.dw :global(*::before),
	.dw :global(*::after) {
		box-sizing: border-box;
	}
	.dw :global(::selection) {
		background: rgb(255 217 163 / 0.28);
	}
	a:focus-visible {
		outline: 2px solid var(--warm);
		outline-offset: 4px;
		border-radius: 4px;
	}

	/* The opening picture is in the page from the first byte; the canvas draws over it. */
	.poster {
		position: absolute;
		inset: 0 0 auto 0;
		height: 100svh;
		display: block;
	}
	.poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	/* Stays until the canvas has faded in over it. */
	.poster.covered {
		visibility: hidden;
		transition: visibility 0s 0.5s;
	}
	.canvas {
		opacity: 0;
		transition: opacity 0.35s ease;
	}
	.canvas.drawn {
		opacity: 1;
	}

	main {
		position: relative;
		z-index: 1;
	}
	h1,
	h2,
	h3,
	p {
		margin: 0;
	}

	.hero {
		min-height: 100svh;
		display: flex;
		align-items: center;
		padding: calc(var(--bar) + 16px) var(--pad) 56px;
	}
	.copy {
		width: min(100%, 33rem);
	}
	h1 {
		font-size: clamp(2.25rem, 3.9vw, 3.6rem);
		line-height: 1.03;
		letter-spacing: -0.032em;
		font-weight: 500;
		text-wrap: balance;
	}
	.lead {
		margin-top: 22px;
		max-width: 25em;
		font-size: 1.125rem;
		line-height: 1.5;
		color: var(--text-2);
		text-wrap: pretty;
	}
	.actions {
		margin-top: 34px;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px 26px;
	}
	.primary {
		display: inline-block;
		padding: 13px 22px 14px;
		border-radius: 999px;
		background: var(--text);
		color: var(--ground);
		font-size: 0.9375rem;
		line-height: 1.2;
		font-weight: 500;
		text-decoration: none;
		transition: background-color 0.18s ease;
	}
	.primary:hover {
		background: var(--warm);
	}
	.primary:focus-visible {
		border-radius: 999px;
	}
	.plain {
		color: var(--text);
		font-size: 0.9375rem;
		font-weight: 500;
		text-decoration: underline;
		text-decoration-color: var(--line-2);
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
		transition: text-decoration-color 0.18s ease;
	}
	.plain:hover {
		text-decoration-color: var(--text);
	}

	/* Fields: the list is pinned while the field behind it changes. */
	.fields {
		position: relative;
		height: calc(var(--n) * var(--seg) * 100vh + 100vh);
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100svh;
		display: flex;
		align-items: center;
		padding: var(--bar) var(--pad) 0;
	}
	.names {
		position: relative;
		list-style: none;
		margin: 0;
		padding: 0 0 8.5rem;
		width: min(100%, 23rem);
	}
	.names h2 {
		font-size: clamp(1.6rem, 2.35vw, 2.125rem);
		line-height: 1.32;
		letter-spacing: -0.026em;
		font-weight: 500;
	}
	.names h2 a {
		color: var(--text-3);
		text-decoration: none;
		transition: color 0.3s ease;
	}
	.names h2 a:hover {
		color: var(--text-2);
	}
	.names li.on h2 a {
		color: var(--text);
	}
	.names p {
		position: absolute;
		left: 0;
		top: calc(100% - 6.75rem);
		max-width: 21em;
		font-size: 1.0625rem;
		line-height: 1.5;
		color: var(--text-2);
		text-wrap: pretty;
		opacity: 0;
		transition: opacity 0.3s ease;
	}
	.names li.on p {
		opacity: 1;
	}
	.names img {
		display: none;
	}

	.col {
		width: min(100%, 46rem);
	}
	.path {
		padding: 22vh var(--pad) 0;
	}
	.path h2,
	.contact h2 {
		font-size: clamp(1.9rem, 3.2vw, 3rem);
		line-height: 1.07;
		letter-spacing: -0.03em;
		font-weight: 500;
		text-wrap: balance;
	}
	.method {
		margin-top: 20px;
		max-width: 30em;
		font-size: 1.125rem;
		color: var(--text-2);
	}
	.steps {
		list-style: none;
		margin: 9vh 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 28px;
	}
	.steps li {
		border-top: 1px solid var(--line-2);
		padding-top: 16px;
	}
	.steps h3 {
		font-size: 1.0625rem;
		line-height: 1.35;
		font-weight: 500;
	}
	.steps p {
		margin-top: 8px;
		font-size: 0.9375rem;
		line-height: 1.5;
		color: var(--text-2);
	}

	.works {
		padding: 20vh var(--pad) 0;
	}
	.works h2 {
		max-width: 21em;
		font-size: clamp(1.3rem, 1.9vw, 1.625rem);
		line-height: 1.25;
		letter-spacing: -0.02em;
		font-weight: 500;
		text-wrap: balance;
	}
	.tools {
		list-style: none;
		margin: 30px 0 0;
		padding: 0;
	}
	.tools li {
		display: grid;
		grid-template-columns: 10rem minmax(0, 1fr) auto;
		align-items: baseline;
		gap: 24px;
		padding: 16px 0 17px;
		border-top: 1px solid var(--line);
		color: var(--text-2);
	}
	.tools li:last-child {
		border-bottom: 1px solid var(--line);
	}
	.tools a {
		color: var(--text);
		font-weight: 500;
		text-decoration: underline;
		text-decoration-color: var(--line-2);
		text-decoration-thickness: 1px;
		text-underline-offset: 5px;
		width: fit-content;
		transition: text-decoration-color 0.18s ease;
	}
	.tools a:hover {
		text-decoration-color: var(--text);
	}
	.license {
		font-size: 0.875rem;
		color: var(--text-3);
	}

	.contact {
		/* With the footer, exactly the last screen. */
		min-height: calc(100svh - var(--foot, 0px));
		display: flex;
		align-items: center;
		padding: 18vh var(--pad) 14vh;
	}
	.contact .col {
		width: min(100%, 36rem);
	}
	.mail {
		margin-top: 36px;
		font-size: clamp(1.35rem, 2.1vw, 1.875rem);
		line-height: 1.2;
		letter-spacing: -0.02em;
		font-weight: 500;
	}
	.mail a {
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: var(--line-2);
		text-decoration-thickness: 1px;
		text-underline-offset: 8px;
		transition: text-decoration-color 0.18s ease;
	}
	.mail a:hover {
		text-decoration-color: var(--warm);
	}
	.note {
		margin-top: 14px;
		font-size: 0.9375rem;
		color: var(--text-3);
	}

	footer {
		position: relative;
		z-index: 1;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px 40px;
		padding: 26px var(--pad) 30px;
		border-top: 1px solid var(--line);
		background: var(--ground);
		font-size: 0.875rem;
		color: var(--text-3);
	}
	.home {
		display: inline-flex;
		align-items: center;
		height: 44px;
		color: var(--text);
	}
	footer nav {
		display: flex;
		gap: 26px;
		margin-right: auto;
	}
	footer nav a {
		color: var(--text-2);
		text-decoration: none;
		line-height: 44px;
		transition: color 0.18s ease;
	}
	footer nav a:hover {
		color: var(--text);
	}

	/* Without the canvas: the fields in order, each beside its still. */
	.still .fields {
		height: auto;
		padding: 6vh var(--pad) 0;
	}
	.still .pin {
		position: static;
		height: auto;
		display: block;
		padding: 0;
	}
	.still .names {
		width: auto;
		padding: 0;
		display: grid;
		gap: 9vh;
	}
	.still .names li {
		display: grid;
		grid-template-columns: minmax(0, 23rem) minmax(0, 1fr);
		align-items: center;
		gap: 6vw;
		scroll-margin-top: calc(var(--bar) + 24px);
	}
	.still .names h2 a {
		color: var(--text);
	}
	.still .names p {
		position: static;
		margin-top: 12px;
		opacity: 1;
	}
	.still .names img {
		display: block;
		width: 100%;
		height: auto;
		/* The picture's own ground melts into the page's. */
		mix-blend-mode: lighten;
	}
	/* Pictures scroll under the header here, so the ground closes over them first. */
	.still::before {
		content: '';
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 10;
		height: calc(var(--bar) + 40px);
		background: linear-gradient(var(--ground) 52%, transparent);
		pointer-events: none;
	}
	.still .contact {
		min-height: 0;
		padding-top: 24vh;
		padding-bottom: 20vh;
	}

	.bare :global(.bar),
	.bare main,
	.bare footer {
		visibility: hidden;
	}

	@media (max-width: 859.98px) {
		.dw {
			--bar: 60px;
		}
		.hero {
			align-items: flex-start;
			padding-top: calc(var(--bar) + 3.2vh);
		}
		h1 {
			font-size: clamp(2rem, 8.6vw, 2.5rem);
		}
		.lead {
			margin-top: 16px;
			font-size: 1rem;
		}
		.actions {
			margin-top: 22px;
		}
		.pin {
			align-items: flex-start;
			padding-top: calc(var(--bar) + 3.2vh);
		}
		.names {
			padding: 0;
			width: 100%;
		}
		.dw:not(.still) .names {
			opacity: var(--arrive, 1);
		}
		.dw:not(.still) .names li:not(.on) {
			display: none;
		}
		.dw:not(.still) .names li.on {
			animation: arrive 0.35s ease both;
		}
		.names h2 {
			font-size: 2rem;
			line-height: 1.15;
		}
		.names p {
			position: static;
			margin-top: 12px;
			font-size: 1rem;
		}
		.path {
			padding-top: 16vh;
		}
		.steps {
			grid-template-columns: minmax(0, 1fr);
			gap: 22px;
			margin-top: 6vh;
		}
		.works {
			padding-top: 14vh;
		}
		.tools li {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 4px 16px;
		}
		.tools li span:not(.license) {
			grid-column: 1 / -1;
			grid-row: 2;
		}
		.contact {
			align-items: flex-start;
			padding-top: calc(var(--bar) + 8vh);
		}
		.still .names li {
			grid-template-columns: minmax(0, 1fr);
			gap: 22px;
		}
		footer nav {
			order: 3;
			width: 100%;
			margin: 0;
		}
	}

	@keyframes arrive {
		from {
			opacity: 0;
		}
	}
</style>
