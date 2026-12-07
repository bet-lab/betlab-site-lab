<script lang="ts">
	import '@fontsource-variable/archivo/standard.css';
	import '@fontsource-variable/spline-sans-mono';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import Header from '#lib/dartwork/instrument/Header.svelte';
	import { contact, footer, hero, nav, path, site, topics, works } from '#lib/dartwork/instrument/content.js';
	import { START, drive } from '#lib/dartwork/instrument/drive.js';
	import { Sheet, type Readout } from '#lib/dartwork/instrument/stage.js';

	// The first render: the hero's record as plain paths (two cuts, wide and narrow), and the
	// numbers each scene starts with. Both come from the same code the canvas runs.
	const first = new Sheet(false, START);
	const posterWide = first.poster(1344, 560);
	const posterNarrow = new Sheet(true, START).poster(350, 400);
	const topicAt = first.scenes.findIndex((s) => s.kind !== 'hero');

	let readouts = $state<Readout[]>(first.scenes.map((s, i) => first.snapshot(i, s.kind === 'hero' ? 0 : 0.5)));
	let clock = $state(first.clock());

	const run = drive({
		onreadout: (i, rows) => (readouts[i] = rows),
		onclock: (c) => (clock = c)
	});
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
</svelte:head>

<div class="page" id="top" {@attach run}>
	<Header links={nav} />

	<main>
		<div class="stage">
			<canvas class="sheet" aria-hidden="true"></canvas>
			<div class="ticks" aria-hidden="true"></div>
			<div class="cluster" aria-hidden="true">
				<div class="meter" data-meter></div>
				<p class="clock">{clock}</p>
			</div>

			<section class="scene hero" data-scene>
				<canvas class="still" aria-hidden="true"></canvas>
				<div class="body">
					<h1>{hero.title}</h1>
					<p class="lede">{hero.line}</p>
					<p class="actions">
						<a class="primary" href={hero.primary.href}>{hero.primary.name}</a>
						<a class="secondary" href={hero.secondary.href}>{hero.secondary.name}</a>
					</p>
				</div>
				<div class="slot" data-slot="plot" role="img" aria-label={hero.alt}>
					{#each [{ cut: 'wide', rows: posterWide }, { cut: 'narrow', rows: posterNarrow }] as p (p.cut)}
						<svg class="poster {p.cut}" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
							{#each p.rows as row, i (i)}
								<path d={row.d} stroke-opacity={row.alpha} stroke-width={row.width} />
							{/each}
						</svg>
					{/each}
				</div>
			</section>

			{#each topics as t, i (t.id)}
				<section class="scene topic" id={t.id} data-scene style:--i={i}>
					{#if i === 0}<span id="fields"></span>{/if}
					<canvas class="still" aria-hidden="true"></canvas>
					<h2 class="name"><a href="#{t.id}">{t.name}</a></h2>
					<div class="body">
						<p class="line">{t.line}</p>
						<dl class="nums">
							{#each readouts[topicAt + i] as r (r.k)}
								<div>
									<dt>{r.k}</dt>
									<dd>{r.v}</dd>
								</div>
							{/each}
						</dl>
					</div>
					<div class="slot" data-slot="plot" role="img" aria-label={t.alt}></div>
				</section>
			{/each}

			<section class="scene path" id="about" data-scene>
				<canvas class="still" aria-hidden="true"></canvas>
				<div class="body">
					<h2>{path.title}</h2>
					<ol class="steps">
						{#each path.steps as step (step.name)}
							<li>
								<div class="say">
									<h3>{step.name}</h3>
									<p>{step.text}</p>
								</div>
								<div class="slot" data-slot="ch" aria-hidden="true"></div>
							</li>
						{/each}
					</ol>
					<p class="method">{path.method}</p>
				</div>
			</section>

			<section class="scene works" id="works" data-scene>
				<canvas class="still" aria-hidden="true"></canvas>
				<div class="body">
					<h2>{works.title}</h2>
					<ul class="tools">
						{#each works.items as item (item.name)}
							<li>
								<a href={item.href}>{item.name}</a>
								<p>{item.what}</p>
								<p class="license">{item.license}</p>
							</li>
						{/each}
					</ul>
				</div>
				<div class="slot" data-slot="plot" aria-hidden="true"></div>
			</section>

			<section class="scene contact" id="contact" data-scene>
				<canvas class="still" aria-hidden="true"></canvas>
				<div class="body">
					<h2>{contact.title}</h2>
					<p class="lede">{contact.line}</p>
					<p class="mail"><a href="mailto:{contact.email}">{contact.email}</a></p>
					<p class="note">{contact.note}</p>
				</div>
				<div class="slot" data-slot="plot" aria-hidden="true"></div>
				<footer class="foot">
					<a class="home" href="#top"><Wordmark height={16} label="dartwork" /></a>
					<p>© 2026 {footer.company} · {footer.place}</p>
					<nav aria-label="Footer">
						{#each nav as link (link.name)}
							<a href={link.href}>{link.name}</a>
						{/each}
						<a href="#contact">Contact</a>
					</nav>
				</footer>
			</section>
		</div>
	</main>
</div>

<style>
	:global(html) {
		background: #eceeed;
	}
	:global(body) {
		margin: 0;
	}

	.page {
		--paper: #eceeed;
		--ink: #11171c;
		--ink-2: #3f4a53;
		--ink-3: #5b6770;
		--rule: rgba(17, 23, 28, 0.14);
		--rule-2: rgba(17, 23, 28, 0.32);
		--accent: #e2361a;
		--accent-ink: #b62a12;
		--sans: 'Archivo Variable', 'Helvetica Neue', Helvetica, Arial, sans-serif;
		--mono: 'Spline Sans Mono Variable', ui-monospace, 'SF Mono', Menlo, monospace;
		--pad: 48px;
		--bar: 68px;
		--stop: 450px;
		--name: 56px;
		--track-y: calc(var(--bar) + 44px);
		position: relative;
		min-height: 100svh;
		background: var(--paper);
		color: var(--ink);
		font-family: var(--sans);
		font-size: 17px;
		line-height: 1.5;
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
		text-rendering: optimizeLegibility;
	}
	.page :global(*) {
		box-sizing: border-box;
	}

	h1,
	h2,
	h3,
	p,
	ol,
	ul,
	dl,
	dd {
		margin: 0;
		padding: 0;
	}
	ol,
	ul {
		list-style: none;
	}
	a {
		color: inherit;
	}
	.page :global(a:focus-visible) {
		outline: 2px solid var(--accent);
		outline-offset: 4px;
	}

	/* ---- the flat layout: every scene a block of its own (also what shows without script) ---- */

	.stage {
		position: relative;
	}
	canvas.sheet,
	.ticks,
	.cluster {
		display: none;
	}
	.scene {
		position: relative;
		padding: 88px var(--pad) 56px;
		display: flex;
		flex-direction: column;
	}
	.scene + .scene {
		border-top: 1px solid var(--rule);
	}
	canvas.still {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
	.body,
	.name {
		position: relative;
		z-index: 1;
	}
	.slot {
		position: relative;
		flex: none;
		height: 44svh;
		min-height: 300px;
		margin-top: 28px;
	}
	#fields {
		position: absolute;
		top: 0;
	}

	/* hero */
	.hero {
		min-height: 100svh;
		padding-top: calc(var(--bar) + 52px);
		padding-bottom: 36px;
	}
	h1 {
		max-width: 13.6em;
		font-size: clamp(40px, 4.72vw, 70px);
		line-height: 1.03;
		font-weight: 500;
		letter-spacing: -0.032em;
		text-wrap: balance;
	}
	.lede {
		margin-top: 26px;
		max-width: 33em;
		font-size: 19px;
		line-height: 1.5;
		color: var(--ink-2);
	}
	.actions {
		margin-top: 32px;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 28px;
	}
	.primary {
		font-size: 16px;
		line-height: 1;
		font-weight: 550;
		text-decoration: none;
		color: var(--paper);
		background: var(--ink);
		padding: 15px 20px;
		border-radius: 2px;
		transition: background-color 0.16s ease;
	}
	.primary:hover {
		background: var(--accent-ink);
	}
	.secondary {
		font-size: 16px;
		font-weight: 500;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-decoration-color: var(--rule-2);
		text-underline-offset: 6px;
		transition: text-decoration-color 0.16s ease;
	}
	.secondary:hover {
		text-decoration-color: var(--ink);
	}
	.hero .slot {
		flex: 1;
		height: auto;
		min-height: 320px;
		margin-top: 8px;
	}
	.poster {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.poster path {
		fill: none;
		stroke: var(--ink);
		vector-effect: non-scaling-stroke;
	}
	.poster.narrow {
		display: none;
	}
	.page:global([data-live]) .poster {
		display: none;
	}

	/* topics */
	.name {
		font-size: var(--name);
		line-height: 1;
		font-weight: 500;
		letter-spacing: -0.03em;
		white-space: nowrap;
	}
	.name a {
		text-decoration: none;
	}
	.name a:hover {
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 8px;
	}
	.topic .body {
		margin-top: 30px;
	}
	.line {
		max-width: 30em;
		font-size: 19px;
		line-height: 1.5;
		color: var(--ink-2);
	}
	.nums {
		margin-top: 26px;
		display: flex;
		flex-wrap: wrap;
		gap: 16px 48px;
	}
	.nums div {
		display: flex;
		flex-direction: column-reverse;
		min-width: 9.5em;
	}
	.nums dd {
		font-family: var(--mono);
		font-size: 27px;
		line-height: 1.1;
		font-weight: 450;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}
	.nums dt {
		margin-top: 7px;
		font-size: 13px;
		line-height: 1.2;
		font-stretch: 92%;
		color: var(--ink-3);
	}

	/* path */
	.path h2,
	.works h2,
	.contact h2 {
		font-size: clamp(30px, 3.1vw, 46px);
		line-height: 1.08;
		font-weight: 500;
		letter-spacing: -0.028em;
		text-wrap: balance;
	}
	.path h2 {
		max-width: 15em;
	}
	.steps {
		margin-top: 44px;
		display: grid;
	}
	.steps li {
		display: grid;
		grid-template-columns: minmax(0, 340px) minmax(0, 1fr);
		gap: 56px;
		align-items: center;
		border-top: 1px solid var(--rule);
		min-height: 150px;
	}
	.steps h3 {
		font-size: 21px;
		line-height: 1.2;
		font-weight: 560;
		letter-spacing: -0.012em;
	}
	.steps p {
		margin-top: 8px;
		max-width: 23em;
		font-size: 15.5px;
		line-height: 1.5;
		color: var(--ink-2);
	}
	.steps .slot {
		height: 100%;
		min-height: 120px;
		margin: 0;
	}
	.method {
		margin-top: 28px;
		padding-top: 22px;
		border-top: 1px solid var(--rule);
		font-size: 17px;
		font-weight: 500;
	}

	/* works */
	.works h2 {
		max-width: 16em;
	}
	.tools {
		margin-top: 44px;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 400px));
		gap: 28px 72px;
	}
	.tools a {
		font-size: 27px;
		line-height: 1.15;
		font-weight: 500;
		letter-spacing: -0.02em;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-decoration-color: var(--rule-2);
		text-underline-offset: 7px;
		transition: text-decoration-color 0.16s ease;
	}
	.tools a:hover {
		text-decoration-color: var(--ink);
	}
	.tools p {
		margin-top: 12px;
		font-size: 16px;
		color: var(--ink-2);
	}
	.tools .license {
		margin-top: 6px;
		font-family: var(--mono);
		font-size: 13px;
		color: var(--ink-3);
	}

	/* contact */
	.contact {
		min-height: 100svh;
		padding-bottom: 0;
	}
	.contact h2 {
		max-width: 16em;
	}
	.contact .lede {
		margin-top: 16px;
	}
	.mail {
		margin-top: 30px;
	}
	.mail a {
		font-size: clamp(24px, 2.4vw, 34px);
		line-height: 1.1;
		font-weight: 500;
		letter-spacing: -0.02em;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-decoration-color: var(--rule-2);
		text-underline-offset: 8px;
		transition: text-decoration-color 0.16s ease;
	}
	.mail a:hover {
		text-decoration-color: var(--accent);
	}
	.note {
		margin-top: 16px;
		font-size: 15px;
		color: var(--ink-3);
	}
	.contact .slot {
		flex: 1;
		height: auto;
		min-height: 260px;
	}
	.foot {
		position: relative;
		z-index: 1;
		margin: 0 calc(var(--pad) * -1);
		padding: 0 var(--pad);
		min-height: 64px;
		display: flex;
		align-items: center;
		gap: 12px 28px;
		border-top: 1px solid var(--rule);
		font-size: 13.5px;
		color: var(--ink-3);
		background: var(--paper);
	}
	.foot .home {
		display: inline-flex;
		align-items: center;
		height: 44px;
		color: var(--ink);
	}
	.foot nav {
		margin-left: auto;
		display: flex;
		gap: 24px;
	}
	.foot nav a {
		line-height: 44px;
		color: var(--ink-2);
		text-decoration: none;
	}
	.foot nav a:hover {
		color: var(--ink);
	}

	/* ---- the pinned layout: one screen that stays while the page scrolls ---------------------- */

	.page:global(.pinned) main {
		height: calc((var(--len, 6) + 1) * 100svh);
	}
	.page:global(.pinned) .stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.page:global(.pinned) canvas.sheet {
		display: block;
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.page:global(.pinned) canvas.still {
		display: none;
	}
	.page:global(.pinned) .scene {
		position: absolute;
		inset: 0;
		min-height: 0;
		padding: 0;
		border: 0;
		display: block;
		pointer-events: none;
	}
	.page:global(.pinned) .hero {
		--a: 1;
	}
	.page:global(.pinned) .body {
		position: absolute;
		left: var(--pad);
		right: var(--pad);
		opacity: var(--a, 0);
		transform: translate3d(0, var(--y, 0px), 0);
		will-change: opacity, transform;
	}
	.page:global(.pinned) .scene:global([data-on]) .body {
		pointer-events: auto;
	}
	.page:global(.pinned) .slot {
		position: absolute;
		left: var(--pad);
		right: var(--pad);
		height: auto;
		min-height: 0;
		margin: 0;
	}

	.page:global(.pinned) .hero .body {
		top: calc(var(--bar) + 52px);
	}
	.page:global(.pinned) .hero .slot {
		top: max(300px, 34svh);
		bottom: 36px;
	}

	.page:global(.pinned) .name {
		position: absolute;
		top: var(--track-y);
		left: var(--pad);
		color: var(--ink-3);
		/* A name fades as it leaves the index to the left, and before it reaches the right edge. */
		opacity: calc(
			var(--track, 0) * clamp(0, 1.9 - (var(--i) - var(--f, -1)), 1) *
				clamp(0, 1 + (var(--i) - var(--f, -1)) * 5, 1)
		);
		transform: translate3d(calc((var(--i) - var(--f, -1)) * var(--stop)), 0, 0);
		transition: color 0.25s ease;
		pointer-events: auto;
		will-change: transform;
	}
	.page:global(.pinned) .name:global([data-at]) {
		color: var(--ink);
	}
	.page:global(.pinned) .ticks {
		display: block;
		position: absolute;
		left: var(--pad);
		right: var(--pad);
		top: calc(var(--track-y) + var(--name) + 16px);
		height: 12px;
		opacity: calc(var(--track, 0) * 0.5);
		background:
			linear-gradient(var(--ink), var(--ink)) 0 0 / 100% 1px no-repeat,
			repeating-linear-gradient(90deg, var(--ink) 0 1px, transparent 1px 50px) 0 0 / auto 12px repeat-x,
			repeating-linear-gradient(90deg, var(--ink) 0 1px, transparent 1px 10px) 0 0 / auto 6px repeat-x;
		background-position-x:
			0,
			calc(var(--f, 0) * -1 * var(--stop)),
			calc(var(--f, 0) * -1 * var(--stop));
		-webkit-mask-image: linear-gradient(90deg, #000 0, #000 62%, transparent 100%);
		mask-image: linear-gradient(90deg, #000 0, #000 62%, transparent 100%);
	}
	.page:global(.pinned) .ticks::before {
		content: '';
		position: absolute;
		left: 0;
		top: -5px;
		width: 2px;
		height: 22px;
		background: var(--accent);
	}
	.page:global(.pinned) .topic .body {
		top: calc(var(--track-y) + var(--name) + 58px);
		margin: 0;
	}
	.page:global(.pinned) .topic .slot {
		top: calc(var(--track-y) + var(--name) + 212px);
		bottom: 40px;
	}

	.page:global(.pinned) .cluster {
		display: block;
		position: absolute;
		z-index: 2;
		top: calc(var(--bar) + 4px);
		right: var(--pad);
		width: 216px;
		pointer-events: none;
	}
	.meter {
		height: 74px;
	}
	.clock {
		margin-top: 8px;
		text-align: center;
		font-family: var(--mono);
		font-size: 12.5px;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		color: var(--ink-2);
	}

	.page:global(.pinned) .path .body {
		top: calc(var(--bar) + 48px);
		bottom: 40px;
		display: flex;
		flex-direction: column;
	}
	.page:global(.pinned) .steps {
		flex: 1;
		min-height: 0;
		margin-top: 40px;
		grid-template-rows: repeat(3, minmax(0, 1fr));
	}
	.page:global(.pinned) .steps li {
		min-height: 0;
	}
	.page:global(.pinned) .steps .slot {
		position: relative;
		left: auto;
		right: auto;
		height: 100%;
	}

	.page:global(.pinned) .works .body {
		top: calc(var(--bar) + 48px);
	}
	.page:global(.pinned) .works .slot {
		top: max(440px, 52svh);
		bottom: 36px;
	}

	.page:global(.pinned) .contact .body {
		top: calc(var(--bar) + 60px);
	}
	.page:global(.pinned) .contact .slot {
		top: max(370px, 42svh);
		bottom: 72px;
	}
	.page:global(.pinned) .foot {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		margin: 0;
		pointer-events: auto;
		opacity: var(--a, 0);
	}

	/* ---- narrower screens ---------------------------------------------------------------------- */

	@media (max-width: 1000px) {
		.page:global(.pinned) .cluster {
			display: none;
		}
		.steps li {
			grid-template-columns: minmax(0, 260px) minmax(0, 1fr);
			gap: 32px;
		}
	}
	@media (max-width: 760px) {
		.page {
			--pad: 20px;
			--bar: 56px;
			--stop: 250px;
			--name: 38px;
			--track-y: calc(var(--bar) + 26px);
			font-size: 16px;
		}
		.scene {
			padding: 64px var(--pad) 40px;
		}
		.slot {
			height: 36svh;
			min-height: 260px;
			margin-top: 20px;
		}
		.hero {
			padding-top: calc(var(--bar) + 26px);
		}
		h1 {
			letter-spacing: -0.028em;
		}
		.lede {
			margin-top: 18px;
			font-size: 16.5px;
		}
		.actions {
			margin-top: 24px;
		}
		.poster.wide {
			display: none;
		}
		.poster.narrow {
			display: block;
		}
		.page:global([data-live]) .poster.narrow {
			display: none;
		}
		.line {
			font-size: 16.5px;
		}
		.nums {
			margin-top: 18px;
			gap: 12px 28px;
		}
		.nums div {
			min-width: 8.4em;
		}
		.nums dd {
			font-size: 22px;
		}
		.nums dt {
			font-size: 12.5px;
		}
		.steps {
			margin-top: 26px;
		}
		.steps li {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto minmax(0, 1fr);
			gap: 8px;
			padding-top: 14px;
			align-items: start;
		}
		.steps h3 {
			font-size: 18px;
		}
		.steps p {
			margin-top: 4px;
			font-size: 14.5px;
		}
		.steps .slot {
			min-height: 72px;
		}
		.method {
			margin-top: 12px;
			padding-top: 14px;
			font-size: 15.5px;
		}
		.tools {
			margin-top: 30px;
			grid-template-columns: minmax(0, 1fr);
		}
		.tools a {
			font-size: 24px;
		}
		.mail {
			margin-top: 26px;
		}
		.foot {
			flex-wrap: wrap;
			padding-top: 10px;
			padding-bottom: 12px;
			gap: 0 18px;
		}
		.foot p {
			order: 3;
			flex-basis: 100%;
		}
		.foot nav {
			gap: 18px;
		}

		.page:global(.pinned) .hero .body {
			top: calc(var(--bar) + 26px);
		}
		.page:global(.pinned) .hero .slot {
			top: max(420px, 50svh);
			bottom: 22px;
		}
		.page:global(.pinned) .topic .body {
			top: calc(var(--track-y) + var(--name) + 44px);
		}
		.page:global(.pinned) .topic .slot {
			top: calc(var(--track-y) + var(--name) + 212px);
			bottom: 22px;
		}
		.page:global(.pinned) .path .body {
			top: calc(var(--bar) + 22px);
			bottom: 22px;
		}
		.page:global(.pinned) .works .body {
			top: calc(var(--bar) + 26px);
		}
		.page:global(.pinned) .works .slot {
			top: max(440px, 56svh);
			bottom: 22px;
		}
		.page:global(.pinned) .contact .body {
			top: calc(var(--bar) + 30px);
		}
		.page:global(.pinned) .contact .slot {
			top: max(320px, 38svh);
			bottom: 104px;
		}
	}
</style>
