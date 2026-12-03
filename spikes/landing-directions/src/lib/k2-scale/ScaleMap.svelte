<script lang="ts">
	// The zoom laid flat: below the folded stage, the horizontal axis is scale (1 m … 10 km, one
	// column per decade). Projects are points, software are spans, papers stack in their column.
	// One heat-orange thread is drawn down the page as you read, through every pinned item.
	import { line, curveBumpY } from 'd3-shape';
	import {
		projectSlots,
		tools,
		paperColumns,
		scaleLabel,
		scaleName,
		scaleScene,
		type Scale
	} from './work.js';
	import { imageUrl } from './scenes.js';

	let root: HTMLElement | undefined = $state();
	let pathEl: SVGPathElement | undefined = $state();
	let d = $state('');
	let size = $state({ w: 0, h: 0 });
	let total = $state(1);
	let drawn = $state(0);
	let head = $state({ x: 0, y: 0 });
	let pins: { x: number; y: number; passed: boolean }[] = $state([]);

	const xOf = (s: number) => 10 + s * 20; // percent of the frame

	$effect(() => {
		if (!root) return;
		const el = root;
		let raf = 0;
		let samples: { y: number; l: number; x: number }[] = [];

		const layout = () => {
			const r = el.getBoundingClientRect();
			const frame = el.querySelector<HTMLElement>('.frame')!.getBoundingClientRect();
			const phone = innerWidth < 760;
			const rail = el.querySelector<HTMLElement>('.rail')?.getBoundingClientRect();
			const pts: [number, number][] = [];
			pts.push([frame.left - r.left + frame.width * (phone ? 0 : 0.5), 0]);
			if (phone && rail) pts[0][0] = rail.left - r.left;
			const found: { x: number; y: number }[] = [];
			for (const n of el.querySelectorAll<HTMLElement>('[data-scale]')) {
				const b = n.getBoundingClientRect();
				const s = Number(n.dataset.scale);
				const x = phone && rail ? rail.left - r.left : frame.left - r.left + (frame.width * xOf(s)) / 100;
				found.push({ x, y: b.top - r.top + Number(n.dataset.dy ?? 0) });
			}
			found.sort((a, b) => a.y - b.y);
			for (const p of found) pts.push([p.x, p.y]);
			pts.push([phone && rail ? rail.left - r.left : frame.left - r.left + frame.width * 0.62, r.height]);
			size = { w: r.width, h: r.height };
			d = line().curve(curveBumpY)(pts) ?? '';
			pins = found.map((p) => ({ ...p, passed: false }));
			requestAnimationFrame(() => {
				if (!pathEl) return;
				total = pathEl.getTotalLength() || 1;
				samples = [];
				const N = 600;
				for (let i = 0; i <= N; i++) {
					const l = (total * i) / N;
					const p = pathEl.getPointAtLength(l);
					samples.push({ y: p.y, l, x: p.x });
				}
				update();
			});
		};

		const update = () => {
			raf = 0;
			if (!samples.length) return;
			const r = el.getBoundingClientRect();
			const target = innerHeight * 0.62 - r.top;
			let lo = 0;
			let hi = samples.length - 1;
			// samples are monotonic in y (points sorted, bump curves)
			while (lo < hi) {
				const mid = (lo + hi + 1) >> 1;
				if (samples[mid].y <= target) lo = mid;
				else hi = mid - 1;
			}
			const s = samples[lo];
			drawn = target <= 0 ? 0 : s.l;
			head = { x: s.x, y: s.y };
			pins = pins.map((p) => ({ ...p, passed: p.y <= target }));
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		const ro = new ResizeObserver(() => layout());
		ro.observe(el);
		document.fonts?.ready.then(layout);
		addEventListener('scroll', onScroll, { passive: true });
		return () => {
			ro.disconnect();
			cancelAnimationFrame(raf);
			removeEventListener('scroll', onScroll);
		};
	});

	const strip = (s: Scale) => [0, 1, 2, 3, 4].map((i) => i === s);
</script>

<section class="map" bind:this={root} aria-labelledby="k2-map-title">
	<div class="frame">
		<div class="cols" aria-hidden="true">
			{#each scaleLabel as l, s (l)}<i style:left="{xOf(s)}%"></i>{/each}
		</div>
		<div class="rail" aria-hidden="true"></div>

		<header class="intro">
			<p class="eyebrow">The zoom, laid flat</p>
			<h2 id="k2-map-title">Every piece of work sits somewhere on the scale.</h2>
			<p class="sub">
				Projects, software and papers, placed where they act — from one radiator to the city.
				<span class="tag">scale tags · illustrative</span>
			</p>
		</header>

		<div class="axis" aria-hidden="true">
			{#each scaleLabel as l, s (l)}
				<span style:left="{xOf(s)}%"><b>{l}</b>{scaleName[s]}</span>
			{/each}
		</div>

		<!-- projects: points -->
		<div class="group" id="projects">
			<div class="group-head">
				<h3>Projects</h3>
				<span class="ph">placeholder</span>
			</div>
			<ol class="slots">
				{#each projectSlots as p (p.scale)}
					<li class="slot" style:--col={p.scale} style:--row={p.row} data-scale={p.scale}>
						<div class="slot-img">
							<img src={imageUrl(scaleScene[p.scale], true)} alt="" loading="lazy" style:object-position={p.crop} />
							<span class="slot-scale">{scaleLabel[p.scale]}</span>
						</div>
						<p class="mono">Project · placeholder</p>
						<h4>{scaleName[p.scale]}-scale project</h4>
						<p class="desc">Page to come. Nothing here describes real work yet.</p>
						<span class="mini" aria-label="Scale {scaleLabel[p.scale]}">
							{#each strip(p.scale) as on, i (i)}<i class:on></i>{/each}
						</span>
					</li>
				{/each}
			</ol>
		</div>

		<!-- software: spans -->
		<div class="group" id="software">
			<div class="group-head">
				<h3>Software</h3>
				<span class="ph">open source</span>
			</div>
			<ul class="spans">
				{#each tools as t (t.name)}
					<li data-scale={(t.from + t.to) / 2} data-dy="46">
						<a class="tool" href="https://bet-lab.github.io/{t.name}/" style:--from="{xOf(t.from)}%" style:--to="{xOf(t.to)}%">
							<span class="tool-name">{t.name}</span>
							<span class="tool-docs">docs ↗</span>
						</a>
						<span class="bar" class:all={t.all} style:--from="{xOf(t.from)}%" style:--to="{xOf(t.to)}%" aria-hidden="true">
							<i></i>
						</span>
						<span class="span-label" style:--from="{xOf(t.from)}%">
							{t.all ? 'every scale' : `${scaleLabel[Math.round(t.from)]} – ${scaleLabel[Math.round(t.to)]}`}
						</span>
					</li>
				{/each}
			</ul>
		</div>

		<!-- publications: columns -->
		<div class="group" id="publications">
			<div class="group-head">
				<h3>Recent papers</h3>
				<span class="ph">by the scale they work at</span>
			</div>
			<div class="paper-cols">
				{#each paperColumns as c (c.s)}
					<section class="pcol" aria-label="{c.label} · {c.name}">
						<div class="pcol-head" data-scale={c.s}>
							<img src={imageUrl(c.scene, true)} alt="" loading="lazy" />
							<p><b>{c.label}</b> {c.name}</p>
						</div>
						{#if c.items.length}
							<ol>
								{#each c.items as p (p.title)}
									<li>
										<p class="year">{p.year}</p>
										<p class="ptitle">
											{#if p.doi}<a href="https://doi.org/{p.doi}">{p.title}</a>{:else}{p.title}{/if}
										</p>
										<p class="venue">{p.venue}</p>
									</li>
								{/each}
							</ol>
						{:else}
							<p class="empty">No paper pinned here yet.</p>
						{/if}
					</section>
				{/each}
			</div>
		</div>
	</div>

	<svg class="thread" width={size.w} height={size.h} viewBox="0 0 {size.w} {size.h}" aria-hidden="true">
		<path class="ghost" {d} />
		<path bind:this={pathEl} class="live" {d} style:stroke-dasharray="{total} {total}" style:stroke-dashoffset={total - drawn} />
		{#each pins as p, i (i)}
			<circle cx={p.x} cy={p.y} r="5" class:passed={p.passed} />
		{/each}
		{#if drawn > 0}
			<circle class="head" cx={head.x} cy={head.y} r="7" />
		{/if}
	</svg>
</section>

<style>
	.map {
		position: relative;
		z-index: 2;
		margin-top: -40svh;
		background: var(--bone);
		color: var(--bone-ink);
		padding: 120px var(--gutter) 140px;
	}
	.frame {
		position: relative;
		max-width: 1320px;
		margin: 0 auto;
	}
	.cols i {
		position: absolute;
		top: 300px;
		bottom: -140px;
		width: 7px;
		margin-left: -4px;
		border-left: 1px solid var(--rule);
		border-right: 1px solid var(--rule);
	}
	.rail {
		display: none;
	}
	.intro {
		max-width: 860px;
		margin-bottom: 72px;
	}
	.eyebrow,
	.mono,
	.ph,
	.tag {
		font-family: var(--mono);
		font-size: 11.5px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.eyebrow {
		margin: 0 0 18px;
		color: var(--heat-ink);
	}
	h2 {
		margin: 0;
		font-family: var(--display);
		font-variation-settings: 'wdth' 116;
		font-weight: 560;
		font-size: clamp(38px, 5.2vw, 80px);
		line-height: 0.96;
		letter-spacing: -0.035em;
	}
	.sub {
		margin: 24px 0 0;
		max-width: 520px;
		font-size: 17px;
		line-height: 1.5;
		color: var(--bone-ink-2);
	}
	.tag {
		display: inline-block;
		margin-left: 6px;
		padding: 1px 6px;
		border: 1px solid var(--rule-strong);
		font-size: 10.5px;
	}
	.axis {
		position: sticky;
		top: 64px;
		z-index: 3;
		height: 52px;
		margin: 0 calc(-1 * var(--gutter)) 40px;
		padding: 0 var(--gutter);
		background: color-mix(in srgb, var(--bone) 92%, transparent);
		border-top: 1px solid var(--rule-strong);
		border-bottom: 1px solid var(--rule);
	}
	.axis span {
		position: absolute;
		top: 9px;
		transform: translateX(-50%);
		display: flex;
		flex-direction: column;
		align-items: center;
		font-family: var(--mono);
		font-size: 10px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--bone-ink-2);
	}
	.axis b {
		font-size: 14px;
		font-weight: 600;
		letter-spacing: 0;
		text-transform: none;
		color: var(--bone-ink);
	}
	.group {
		position: relative;
		margin-top: 72px;
		scroll-margin-top: 130px;
	}
	.group-head {
		display: flex;
		align-items: baseline;
		gap: 14px;
		margin-bottom: 28px;
	}
	h3 {
		margin: 0;
		font-family: var(--display);
		font-variation-settings: 'wdth' 100;
		font-weight: 620;
		font-size: 28px;
		letter-spacing: -0.02em;
	}
	.ph {
		color: var(--bone-ink-2);
		font-size: 10.5px;
	}

	/* projects */
	.slots {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		column-gap: 20px;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.slot {
		grid-column: calc(var(--col) + 1);
		grid-row: 1;
		margin-top: calc((var(--row) - 1) * 150px);
		position: relative;
		background: var(--bone);
	}
	.slot-img {
		position: relative;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		background: var(--ink);
	}
	.slot-img img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		filter: saturate(0.9);
	}
	.slot-scale {
		position: absolute;
		left: 12px;
		bottom: 10px;
		font-family: var(--display);
		font-variation-settings: 'wdth' 125;
		font-weight: 600;
		font-size: 40px;
		letter-spacing: -0.03em;
		color: var(--bone);
	}
	.slot .mono {
		margin: 14px 0 6px;
		color: var(--bone-ink-2);
		font-size: 10.5px;
	}
	h4 {
		margin: 0;
		font-family: var(--display);
		font-weight: 600;
		font-size: 19px;
		letter-spacing: -0.01em;
	}
	.desc {
		margin: 6px 0 0;
		font-size: 14.5px;
		line-height: 1.45;
		color: var(--bone-ink-2);
	}
	.mini {
		display: none;
	}

	/* software */
	.spans {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 26px;
	}
	.spans li {
		position: relative;
		height: 86px;
	}
	.tool {
		position: absolute;
		left: var(--from);
		top: 0;
		display: inline-flex;
		align-items: baseline;
		gap: 12px;
		color: inherit;
		text-decoration: none;
	}
	.tool-name {
		font-family: var(--display);
		font-variation-settings: 'wdth' 120;
		font-weight: 600;
		font-size: clamp(24px, 2.6vw, 38px);
		letter-spacing: -0.03em;
	}
	.tool-docs {
		font-family: var(--mono);
		font-size: 11px;
		color: var(--heat-ink);
	}
	.tool:hover .tool-name {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 5px;
	}
	.tool:focus-visible {
		outline: 2px solid var(--heat);
		outline-offset: 4px;
	}
	.bar {
		position: absolute;
		left: var(--from);
		width: calc(var(--to) - var(--from));
		top: 50px;
		height: 10px;
		border-left: 1px solid var(--bone-ink);
		border-right: 1px solid var(--bone-ink);
	}
	.bar i {
		position: absolute;
		left: 0;
		right: 0;
		top: 4px;
		height: 2px;
		background: var(--bone-ink);
	}
	.bar.all i {
		background: repeating-linear-gradient(90deg, var(--bone-ink) 0 6px, transparent 6px 11px);
	}
	.span-label {
		position: absolute;
		top: 66px;
		left: var(--from, 0);
		font-family: var(--mono);
		font-size: 10.5px;
		color: var(--bone-ink-2);
	}


	/* papers */
	.paper-cols {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		column-gap: 20px;
		align-items: start;
	}
	.pcol-head {
		position: relative;
		margin-bottom: 22px;
	}
	.pcol-head img {
		display: block;
		width: 100%;
		height: 92px;
		object-fit: cover;
	}
	.pcol-head p {
		margin: 10px 0 0;
		font-family: var(--mono);
		font-size: 10.5px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--bone-ink-2);
	}
	.pcol-head b {
		font-family: var(--display);
		font-variation-settings: 'wdth' 125;
		font-size: 30px;
		font-weight: 600;
		letter-spacing: -0.03em;
		text-transform: none;
		color: var(--bone-ink);
		margin-right: 6px;
	}
	.pcol ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 22px;
	}
	.pcol li {
		padding-top: 12px;
		border-top: 1px solid var(--rule-strong);
		background: var(--bone);
	}
	.year {
		margin: 0;
		font-family: var(--mono);
		font-size: 12px;
		font-weight: 600;
	}
	.ptitle {
		margin: 6px 0 0;
		font-size: 15px;
		line-height: 1.38;
		font-weight: 500;
	}
	.ptitle a {
		color: inherit;
		text-decoration: none;
	}
	.ptitle a:hover {
		text-decoration: underline;
	}
	.ptitle a:focus-visible {
		outline: 2px solid var(--heat);
		outline-offset: 2px;
	}
	.venue {
		margin: 6px 0 0;
		font-family: var(--mono);
		font-size: 11px;
		line-height: 1.4;
		color: var(--bone-ink-2);
	}
	.empty {
		margin: 0;
		padding-top: 12px;
		border-top: 1px dashed var(--rule-strong);
		font-family: var(--mono);
		font-size: 11px;
		color: var(--bone-ink-2);
	}

	/* thread */
	.thread {
		position: absolute;
		left: 0;
		top: 0;
		pointer-events: none;
		overflow: visible;
		z-index: 1;
	}
	.thread path {
		fill: none;
		stroke-linecap: round;
	}
	.ghost {
		stroke: var(--rule);
		stroke-width: 1px;
		stroke-dasharray: 2 5;
	}
	.live {
		stroke: var(--heat);
		stroke-width: 3px;
	}
	.thread circle {
		fill: var(--bone);
		stroke: var(--rule-strong);
		stroke-width: 1.5px;
	}
	.thread circle.passed {
		fill: var(--heat);
		stroke: var(--heat);
	}
	.thread circle.head {
		fill: var(--bone);
		stroke: var(--heat);
		stroke-width: 3px;
	}
	.group,
	.intro,
	.axis {
		z-index: 2;
	}
	.slot,
	.pcol,
	.spans li {
		position: relative;
		z-index: 2;
	}

	@media (max-width: 759px) {
		.map {
			margin-top: -36svh;
			padding: 84px var(--gutter) 100px calc(var(--gutter) + 30px);
		}
		.cols,
		.axis {
			display: none;
		}
		.rail {
			display: block;
			position: absolute;
			left: -22px;
			top: 0;
			bottom: 0;
			width: 1px;
		}
		.slots,
		.paper-cols {
			grid-template-columns: 1fr;
			row-gap: 40px;
		}
		.slot {
			grid-column: 1;
			grid-row: auto;
			margin-top: 0;
		}
		.slot-img {
			aspect-ratio: 16 / 9;
		}
		.mini {
			display: inline-flex;
			gap: 3px;
			margin-top: 10px;
		}
		.mini i {
			width: 18px;
			height: 6px;
			border: 1px solid var(--bone-ink);
		}
		.mini i.on {
			background: var(--heat);
			border-color: var(--heat);
		}
		.spans li {
			height: 96px;
		}
		.tool {
			left: 0;
		}
		.tool-name {
			font-size: 24px;
		}
		.bar {
			top: 46px;
		}
		.span-label {
			top: 64px;
		}

	}
	@media (prefers-reduced-motion: reduce) {
		.map {
			margin-top: 0;
		}
		.live {
			stroke-dashoffset: 0 !important;
		}
	}
</style>
