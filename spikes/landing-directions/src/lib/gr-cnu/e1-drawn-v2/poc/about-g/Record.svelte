<script lang="ts">
	// Part 04 of the wall, what the school has built up. Along the bottom of the wall the papers of each year
	// are pinned in a bundle — the seminar and lecture posters, the award certificates — and pressing a year
	// fans its bundle out into readable sheets. Beside them a printed chart of the research projects, each a
	// bar across the years it ran, drawn out as the sheet comes into view; the technology transfers and the
	// patent as certificates; and the director's own record on typed slips.
	import { ABOUT, PRIVATE } from '../../about/facts.js';
	import ZoneHead from './ZoneHead.svelte';
	import { RECORD, nb } from './copy.js';
	import { arrive, seenOnce } from './view.js';

	const P = PRIVATE!;
	type Paper =
		| { kind: 'talk'; year: number; label: string; title: string; by: string; host?: string }
		| { kind: 'award'; year: number; label: string; title: string; by: string };
	const papers: Paper[] = [
		...P.seminars.map((s) => ({ kind: 'talk' as const, year: s.year, label: s.kind, title: s.title, by: s.by, host: s.host })),
		...P.awards.map((a) => ({ kind: 'award' as const, year: a.year, label: RECORD.award, title: a.title, by: a.theme }))
	];
	const years = [...new Set(papers.map((p) => p.year))].sort((a, b) => b - a);
	const of = (y: number) => papers.filter((p) => p.year === y);

	let open = $state<number | null>(years[0] ?? null);

	/** a project's years, from its period written as the first and the last year joined by a dash */
	const span = (period: string) => {
		const [a, b] = period.split(/[–-]/).map((s) => parseInt(s, 10));
		return [a, Number.isFinite(b) ? b : a] as const;
	};
	const spans = P.research.map((r) => span(r.period));
	const from = Math.min(...spans.map((s) => s[0]));
	const until = Math.max(...spans.map((s) => s[1]));
	const width = until - from + 1;
	const ticks = Array.from({ length: width }, (_, i) => from + i);
	const roles = [...new Set(P.research.map((r) => r.role))];
	let drawn = $state(false);
</script>

<section class="zone" id="record" aria-labelledby="record-head" {@attach arrive}>
	<ZoneHead id="record" name={ABOUT.recordHead} lead={ABOUT.recordLead} />

	<div class="band">
		<h3 class="band-head">{RECORD.years}</h3>
		<div class="bundles">
			{#each years as y (y)}
				<button
					type="button"
					class="bundle"
					class:open={open === y}
					aria-expanded={open === y}
					aria-controls="year-{y}"
					aria-label={open === y ? RECORD.close(y) : RECORD.open(y)}
					onclick={() => (open = open === y ? null : y)}
				>
					<span class="stack" aria-hidden="true"><i></i><i></i><i></i></span>
					<span class="y num">{y}</span>
					<span class="c">{RECORD.count(of(y).length)}</span>
				</button>
			{/each}
		</div>
		{#each years as y (y)}
			<ul class="papers" id="year-{y}" hidden={open !== y}>
				{#each of(y) as p, i (p.title)}
					<li class="paper {p.kind}" style:--i={i} style:--t="{(((i * 29) % 7) - 3) * 0.45}deg">
						{#if p.kind === 'talk'}
							<span class="hd"><span>{p.label}</span><span class="num">{p.year}</span></span>
							<p class="title">{nb(p.title)}</p>
							<p class="by">{nb(p.by)}</p>
							{#if p.host}<p class="host">{nb(p.host)}</p>{/if}
						{:else}
							<span class="seal num" aria-hidden="true">{p.year}</span>
							<span class="lab">{p.label}</span>
							<p class="title">{nb(p.title)}</p>
							<p class="by">{nb(p.by)}</p>
						{/if}
						<span class="pin top"></span>
					</li>
				{/each}
			</ul>
		{/each}
	</div>

	<div class="lower">
		<figure class="gantt sheet arrive" class:drawn {@attach seenOnce(() => (drawn = true), 0.3)} style:--years={width}>
			<figcaption>
				<span class="what">{RECORD.research}</span>
				<span class="keys">
					{#each roles as r, i (r)}<span class="k k{i}"><i></i>{r}</span>{/each}
				</span>
			</figcaption>
			<div class="axis" aria-hidden="true">
				<span></span>
				<span class="years">
					{#each ticks as t, i (t)}<span class="tick" class:shown={t === until || (i % 2 === 0 && until - t >= 2)} style:--x={i}>{t}</span>{/each}
				</span>
			</div>
			<ol>
				{#each P.research as r, i (r.title)}
					{@const [a, b] = spans[i]}
					<li>
						<span class="what-it">
							<span class="t">{nb(r.title)}</span>
							<span class="m">{r.funder} · <span class="num">{r.period}</span> · {r.role}</span>
						</span>
						<span class="lane">
							<span
								class="bar k{roles.indexOf(r.role)}"
								style:--a={a - from}
								style:--w={b - a + 1}
								style:--i={i}
							></span>
						</span>
					</li>
				{/each}
			</ol>
			<span class="tape tl"></span><span class="tape tr"></span>
		</figure>

		<ul class="certs">
			{#each P.transfers as t, i (t.title)}
				<li class="cert sheet arrive" style:--t="{[-1.4, 1.1, -0.6][i % 3]}deg">
					<span class="pin top"></span>
					<span class="ck">{RECORD.transfers}</span>
					<p class="ct">{nb(t.title)}</p>
					<p class="cto">{t.to}</p>
				</li>
			{/each}
			<li class="cert sheet buff arrive" style:--t="1.6deg">
				<span class="pin top lamp"></span>
				<span class="ck">{RECORD.patent}</span>
				<p class="ct">{nb(P.patent.title)}</p>
				<p class="cto num">{P.patent.no}</p>
			</li>
		</ul>
	</div>

	<div class="track">
		<h3 class="band-head">{RECORD.track(P.director.role)} <span class="who">{P.director.name} {P.director.title}</span></h3>
		<ul>
			{#each P.track as k, i (k.title)}
				<li class="slip sheet trace arrive" style:--t="{[0.6, -0.8, 0.4][i % 3]}deg">
					<span class="tape top"></span>
					{#if k.year}<span class="ky num">{k.year}</span>{/if}
					<p class="kt">{nb(k.title)}</p>
					<p class="kd">{nb(k.detail)}</p>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.band-head {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
		letter-spacing: 0;
		margin-bottom: 20px;
	}
	.who {
		color: var(--ink-3);
		margin-left: 8px;
	}

	/* the year bundles */
	.bundles {
		display: flex;
		flex-wrap: wrap;
		gap: clamp(16px, 2.4vw, 32px);
		padding-bottom: 28px;
		border-bottom: 1px solid rgb(238 240 242 / 0.18);
	}
	.bundle {
		all: unset;
		box-sizing: border-box;
		display: grid;
		grid-template-columns: auto auto;
		grid-template-rows: auto auto;
		column-gap: 24px;
		align-items: end;
		padding: 10px 14px 10px 14px;
		cursor: pointer;
		border: 1px solid transparent;
		transition: border-color 160ms ease;
	}
	.bundle:hover {
		border-color: rgb(238 240 242 / 0.28);
	}
	.bundle:focus-visible {
		outline: 2px solid var(--glow);
		outline-offset: 2px;
	}
	.stack {
		grid-row: 1 / 3;
		position: relative;
		width: 54px;
		height: 68px;
	}
	.stack i {
		position: absolute;
		inset: 0;
		background: var(--sheet);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.4);
		transition: rotate 400ms cubic-bezier(0.2, 0.7, 0.2, 1), translate 400ms cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.stack i:nth-child(1) {
		rotate: -5deg;
		background: var(--buff);
	}
	.stack i:nth-child(2) {
		rotate: 3deg;
	}
	.stack i:nth-child(3) {
		rotate: -1deg;
		background: linear-gradient(180deg, #1d2228 0 14px, var(--sheet) 14px);
	}
	.bundle.open .stack i:nth-child(1) {
		rotate: -14deg;
		translate: -8px 2px;
	}
	.bundle.open .stack i:nth-child(2) {
		rotate: 9deg;
		translate: 5px 0;
	}
	.y {
		font-size: clamp(28px, 2.6vw, 36px);
		font-weight: 300;
		line-height: 1;
		color: var(--ink);
	}
	.c {
		font-size: var(--fs-small);
		color: var(--ink-3);
	}
	.bundle.open .y {
		color: var(--glow);
	}

	/* the sheets of one year, fanned out */
	.papers {
		list-style: none;
		margin: 0;
		padding: 40px 0 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(220px, 44%), 1fr));
		gap: clamp(22px, 2.6vw, 36px);
		align-items: start;
	}
	.papers[hidden] {
		display: none;
	}
	.paper {
		position: relative;
		box-sizing: border-box;
		min-height: 280px;
		padding: 0 18px 18px;
		display: flex;
		flex-direction: column;
		background: var(--sheet);
		color: var(--paper-ink);
		box-shadow: var(--shadow);
		rotate: var(--t);
		animation: fan 520ms cubic-bezier(0.2, 0.7, 0.2, 1) both;
		animation-delay: calc(var(--i) * 60ms);
	}
	@keyframes fan {
		from {
			opacity: 0;
			translate: calc(var(--i) * -40px) 24px;
			rotate: -6deg;
		}
	}
	.paper .hd {
		display: flex;
		justify-content: space-between;
		margin: 0 -18px 18px;
		padding: 26px 18px 10px;
		background: #1d2228;
		color: var(--ink);
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
	}
	.paper .title {
		font-size: 16px;
		font-weight: var(--fw-item);
		line-height: 1.5;
	}
	.paper .by {
		margin-top: auto;
		padding-top: 18px;
		font-size: 13px;
		color: var(--paper-ink-2);
	}
	.paper .host {
		margin-top: 4px;
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
	}
	.paper.award {
		background: var(--buff);
		padding-top: 30px;
	}
	.seal {
		display: grid;
		place-items: center;
		width: 58px;
		height: 58px;
		border-radius: 50%;
		border: 1.5px solid var(--lamp-deep);
		box-shadow: inset 0 0 0 4px var(--buff), inset 0 0 0 5px rgb(147 85 44 / 0.5);
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
		margin-bottom: 14px;
	}
	.lab {
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
		margin-bottom: 6px;
	}

	.lower {
		display: grid;
		grid-template-columns: minmax(0, 8fr) minmax(0, 4fr);
		gap: clamp(28px, 4vw, 64px);
		align-items: start;
		margin-top: clamp(72px, 8vw, 120px);
	}

	/* the printed chart of the projects */
	.gantt {
		margin: 0;
		padding: clamp(30px, 3vw, 44px) clamp(20px, 2.6vw, 36px) 26px;
		rotate: -0.4deg;
	}
	.gantt figcaption {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 8px 20px;
		margin-bottom: 18px;
	}
	.gantt .what {
		font-weight: var(--fw-item);
	}
	.keys {
		display: flex;
		gap: 16px;
		font-size: var(--fs-tiny);
		color: var(--paper-ink-2);
	}
	.k {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.k i {
		width: 18px;
		height: 8px;
	}
	.k0 i,
	.bar.k0 {
		background: var(--paper-ink);
	}
	.k1 i,
	.bar.k1 {
		background: transparent;
		box-shadow: inset 0 0 0 1.5px var(--paper-ink-2);
	}
	.axis,
	.gantt li {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		gap: 18px;
	}
	.years {
		position: relative;
		height: 18px;
	}
	.tick {
		position: absolute;
		left: calc((var(--x) + 0.5) / var(--years) * 100%);
		translate: -50% 0;
		font-size: 10.5px;
		color: var(--paper-ink-3);
		font-variant-numeric: tabular-nums;
		visibility: hidden;
	}
	.tick.shown {
		visibility: visible;
	}
	.gantt ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.gantt li {
		align-items: center;
		padding: 10px 0;
		border-top: 1px solid var(--paper-rule);
	}
	.what-it {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.t {
		font-size: 14px;
		line-height: 1.45;
		color: var(--paper-ink);
	}
	.m {
		font-size: 12px;
		color: var(--paper-ink-3);
	}
	.lane {
		position: relative;
		height: 14px;
		background: repeating-linear-gradient(90deg, transparent 0 calc(100% / var(--years) - 1px), var(--paper-rule) calc(100% / var(--years) - 1px) calc(100% / var(--years)));
	}
	.bar {
		position: absolute;
		top: 0;
		bottom: 0;
		left: calc(var(--a) / var(--years) * 100%);
		width: calc(var(--w) / var(--years) * 100%);
		transform-origin: left;
		scale: 0 1;
		transition: scale 900ms cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i) * 70ms);
	}
	.drawn .bar {
		scale: 1 1;
	}

	/* the certificates */
	.certs {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 22px;
	}
	.cert {
		padding: 30px 22px 20px;
		rotate: var(--t);
	}
	.ck {
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.ct {
		margin-top: 6px;
		font-size: 15px;
		font-weight: var(--fw-ui);
		line-height: 1.5;
	}
	.cto {
		margin-top: 8px;
		font-size: 13px;
		color: var(--paper-ink-2);
	}

	.track {
		margin-top: clamp(72px, 8vw, 120px);
	}
	.track ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(20px, 2.6vw, 40px);
	}
	.slip {
		padding: 30px 22px 22px;
		rotate: var(--t);
	}
	.ky {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.kt {
		margin-top: 6px;
		font-size: 15px;
		font-weight: var(--fw-ui);
		line-height: 1.5;
	}
	.kd {
		margin-top: 8px;
		font-size: 13px;
		color: var(--paper-ink-2);
	}

	@media (max-width: 1100px) {
		.lower {
			grid-template-columns: minmax(0, 1fr);
		}
		.certs {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 860px) {
		.track ul {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 720px) {
		.bundles {
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 8px;
		}
		.bundle {
			grid-template-columns: minmax(0, 1fr);
			justify-items: start;
			row-gap: 8px;
			padding: 10px 8px;
		}
		.stack {
			grid-row: auto;
			width: 40px;
			height: 50px;
			margin: 0 0 6px 6px;
		}
		.y {
			font-size: 24px;
		}
		.axis,
		.gantt li {
			grid-template-columns: minmax(0, 1fr);
			gap: 8px;
		}
		.axis > span:first-child {
			display: none;
		}
		.tick.shown {
			visibility: hidden;
		}
		.tick:first-child,
		.tick:last-child {
			visibility: visible;
		}
		.certs {
			grid-template-columns: minmax(0, 1fr);
		}
		.paper {
			min-height: 240px;
			padding: 0 14px 14px;
		}
		.paper .hd {
			margin: 0 -14px 14px;
			padding: 24px 14px 8px;
		}
		.paper .title {
			font-size: 14.5px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.paper {
			animation: none;
		}
		.bar,
		.stack i {
			transition: none;
		}
	}
</style>
