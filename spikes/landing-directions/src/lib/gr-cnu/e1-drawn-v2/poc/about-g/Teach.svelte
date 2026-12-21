<script lang="ts">
	// Part 02 of the wall, the education the programme aims at. The person it raises heads the part like the
	// brief of a studio. Then the first of the three strategies as the wall shows it: four sheets a team of
	// both majors makes about one building — the measured elevation, the new wall in section, the energy and
	// cost comparison, the model of the renewed building — joined pin to pin by one length of string, which
	// runs out from the first to the last as the reader goes down the part. Beside it the courses the two
	// majors open to each other; under it the other two strategies, with the bodies and universities by name.
	import { ABOUT, PRIVATE } from '../../about/facts.js';
	import { to } from '../../site.js';
	import Pinned from './Pinned.svelte';
	import ZoneHead from './ZoneHead.svelte';
	import { STEPS, TEACH, nb } from './copy.js';
	import { arrive, progressOf } from './view.js';

	const [edu, ind, glob] = ABOUT.strategies.items;
	const S = PRIVATE?.strategies ?? null;

	let row = $state<HTMLElement>();
	let path = $state('');
	let run = $state(0);

	// the string: from pin to pin, each length sagging under its own weight
	function lay() {
		if (!row) return;
		const box = row.getBoundingClientRect();
		const pins = [...row.querySelectorAll<HTMLElement>('.step .pin')].map((p) => {
			const r = p.getBoundingClientRect();
			return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
		});
		if (pins.length < 2) return;
		let d = `M ${pins[0].x.toFixed(1)} ${pins[0].y.toFixed(1)}`;
		for (let i = 1; i < pins.length; i++) {
			const a = pins[i - 1];
			const b = pins[i];
			const dx = b.x - a.x;
			const dy = b.y - a.y;
			const len = Math.hypot(dx, dy);
			// the side the string falls to: down, or to the right when the pins stand one above another
			let nx = -dy / len;
			let ny = dx / len;
			if (ny < 0 || (Math.abs(ny) < 0.2 && nx < 0)) {
				nx = -nx;
				ny = -ny;
			}
			const sag = len * 0.14;
			const cx = (a.x + b.x) / 2 + nx * sag;
			const cy = (a.y + b.y) / 2 + ny * sag;
			d += ` Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
		}
		path = d;
	}

	$effect(() => {
		if (!row) return;
		const still = matchMedia('(prefers-reduced-motion: reduce)');
		const ro = new ResizeObserver(() => lay());
		ro.observe(row);
		let frame = 0;
		const scroll = () => {
			if (frame) return;
			frame = requestAnimationFrame(() => {
				frame = 0;
				run = still.matches ? 1 : row ? progressOf(row, 0.8, 0.55) : 0;
			});
		};
		addEventListener('scroll', scroll, { passive: true });
		addEventListener('load', lay);
		lay();
		scroll();
		return () => {
			ro.disconnect();
			cancelAnimationFrame(frame);
			removeEventListener('scroll', scroll);
			removeEventListener('load', lay);
		};
	});
</script>

<section class="zone" id="teach" aria-labelledby="teach-head" {@attach arrive}>
	<ZoneHead id="teach" name={ABOUT.strategies.head} />

	<div class="person sheet arrive">
		<span class="tape tl"></span><span class="tape tr"></span>
		<h3 class="label">{ABOUT.vision.personHead}</h3>
		<p>{nb(ABOUT.vision.person)}</p>
	</div>

	<div class="first">
		<div class="say sheet trace arrive">
			<span class="pin top"></span>
			<span class="key">{edu.key}</span>
			<h3>{edu.head}</h3>
			<p>{nb(edu.line)}</p>
		</div>
		{#if S}
			<div class="courses sheet arrive">
				<span class="tape top cool"></span>
				<h4>{TEACH.courses}</h4>
				<ul>
					{#each S.education.openCourses as c (c)}<li>{c}</li>{/each}
				</ul>
				<p class="all">{nb(S.education.allFaculty)}</p>
			</div>
		{/if}
	</div>

	<div class="row" bind:this={row} style:--run={run}>
		<svg class="string" aria-hidden="true">
			<path d={path} pathLength="1" />
		</svg>
		<ol class="steps">
			{#each STEPS as s, i (s.name)}
				<li class="step s{i}" class:lit={run >= (i + 0.15) / STEPS.length}>
					<p class="name"><span class="n num">{i + 1}</span>{nb(s.name)}</p>
					<div class="pic">
						<Pinned thing={s.thing} fix="pin" lamp={i === 0} />
						{#if s.also}<div class="also"><Pinned thing={s.also} fix="tape" /></div>{/if}
					</div>
				</li>
			{/each}
		</ol>
	</div>

	<div class="two">
		<div class="sheet arrive other">
			<span class="pin top"></span>
			<span class="key">{ind.key}</span>
			<h3>{ind.head}</h3>
			<p>{nb(ind.line)}</p>
			{#if S}
				<div class="names">
					<h4>{TEACH.partners}</h4>
					<ul>
						{#each S.industry.partners as p (p)}<li class="card">{p}</li>{/each}
						<li class="note">{nb(S.industry.note)}</li>
					</ul>
				</div>
			{/if}
			<a class="under more" href={to('about/partners/')}>{TEACH.partnersLink}</a>
		</div>
		<div class="sheet arrive other">
			<span class="pin top"></span>
			<span class="key">{glob.key}</span>
			<h3>{glob.head}</h3>
			<p>{nb(glob.line)}</p>
			{#if S}
				<div class="names">
					<h4>{TEACH.universities}</h4>
					<ul class="unis">
						{#each S.global.universities as u (u)}<li class="card" lang="en">{u}</li>{/each}
					</ul>
					<p class="cadence">{nb(S.global.cadence)}</p>
				</div>
			{/if}
		</div>
	</div>
</section>

<style>
	.person {
		width: min(860px, 100%);
		box-sizing: border-box;
		margin: 0 auto;
		padding: 40px clamp(24px, 4vw, 56px) 34px;
		rotate: -0.4deg;
	}
	.label {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
		letter-spacing: 0;
		margin-bottom: 12px;
	}
	.person p {
		font-size: clamp(19px, calc(13px + 0.7vw), 24px);
		line-height: 1.55;
		letter-spacing: -0.01em;
		color: var(--paper-ink);
	}

	.first {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
		gap: clamp(24px, 4vw, 72px);
		align-items: start;
		margin-top: clamp(64px, 7vw, 104px);
	}
	.say,
	.other {
		padding: 34px clamp(22px, 2.8vw, 40px) 28px;
	}
	.say {
		rotate: 0.4deg;
	}
	.key {
		display: block;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
		margin-bottom: 8px;
	}
	h3 {
		font-size: var(--fs-head);
		color: var(--paper-ink);
		margin-bottom: 14px;
	}
	.say p,
	.other > p {
		color: var(--paper-ink-2);
		max-width: 38em;
	}
	.courses {
		padding: 30px 26px 24px;
		rotate: -1.6deg;
		margin-top: 28px;
	}
	h4 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		margin: 0 0 10px;
	}
	.courses ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.courses li {
		font-size: 17px;
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
		padding: 8px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.all {
		margin-top: 14px;
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
	}

	/* the four sheets of one building, and the string */
	.row {
		position: relative;
		margin-top: clamp(56px, 6vw, 96px);
	}
	.string {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
		z-index: 4;
	}
	.string path {
		fill: none;
		stroke: #c2603a;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-dasharray: 1;
		stroke-dashoffset: calc(1 - var(--run));
		filter: drop-shadow(1px 3px 2px rgb(0 0 0 / 0.45));
	}
	.steps {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: 1.15fr 0.8fr 0.8fr 1.1fr;
		gap: clamp(20px, 3vw, 48px);
		align-items: start;
	}
	.step {
		position: relative;
	}
	.s1 {
		margin-top: 70px;
	}
	.s2 {
		margin-top: 16px;
	}
	.s3 {
		margin-top: 96px;
	}
	.name {
		display: flex;
		align-items: baseline;
		gap: 10px;
		margin-bottom: 18px;
		font-size: 18px;
		font-weight: var(--fw-item);
		color: var(--ink-2);
		transition: color 300ms ease;
	}
	.n {
		display: inline-grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border: 1px solid currentColor;
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		flex: none;
		translate: 0 -2px;
	}
	.step.lit .name {
		color: var(--ink);
	}
	.step.lit .n {
		background: var(--glow);
		border-color: var(--glow);
		color: var(--ground);
	}
	.pic {
		position: relative;
	}
	.s0 .pic {
		rotate: -1.4deg;
	}
	.s1 .pic {
		rotate: 2deg;
	}
	.s2 .pic {
		rotate: -2.2deg;
	}
	.s3 .pic {
		rotate: 1deg;
	}
	.also {
		width: 82%;
		margin: -6% 0 0 18%;
		rotate: -3deg;
		position: relative;
		z-index: 2;
	}

	.two {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 4vw, 72px);
		margin-top: clamp(72px, 8vw, 120px);
		align-items: start;
	}
	.two > :first-child {
		rotate: -0.6deg;
	}
	.two > :last-child {
		rotate: 0.8deg;
		margin-top: 40px;
	}
	.names {
		margin-top: 24px;
		padding-top: 16px;
		border-top: 1px solid var(--paper-rule);
	}
	.names ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		align-items: center;
	}
	.card {
		padding: 10px 14px;
		border: 1px solid var(--paper-ink-3);
		font-size: 17px;
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
		background: #fff;
	}
	.note,
	.cadence {
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
	}
	.cadence {
		margin-top: 12px;
	}
	.more {
		color: var(--paper-ink);
	}

	@media (max-width: 960px) {
		.first {
			grid-template-columns: minmax(0, 1fr);
		}
		.courses {
			box-sizing: border-box;
			width: min(420px, 88%);
			margin: -8px 6px 0 auto;
			rotate: -1deg;
		}
		.two {
			grid-template-columns: minmax(0, 1fr);
		}
		.two > :last-child {
			margin-top: 0;
		}
	}
	/* the phone: the four sheets one under another, turned left and right, the string falling between them */
	@media (max-width: 720px) {
		.steps {
			grid-template-columns: minmax(0, 1fr);
			gap: 40px;
		}
		.step {
			width: 78%;
		}
		.s1,
		.s3 {
			margin-left: auto;
		}
		.s1,
		.s2,
		.s3 {
			margin-top: 0;
		}
		.s1 .name,
		.s3 .name {
			justify-content: flex-end;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.name,
		.step .n {
			transition: none;
		}
	}
</style>
