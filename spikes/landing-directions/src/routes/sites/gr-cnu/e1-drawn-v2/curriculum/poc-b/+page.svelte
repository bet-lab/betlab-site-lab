<script lang="ts">
	// 이수 체계, drawn as the section of one building. The foundation stage is its foundation, under the
	// ground line; the advanced stage is the floor above, the two majors in its two wings and the core
	// they both take in the middle, as a building's core is; the capstone is the top floor, one room
	// across both wings. The building is read from the ground up, and is drawn floor by floor as the
	// page is scrolled to it. In the page's order the stages still come first to last.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { INTRO, STAGES, SYSTEM } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { pencil } from '#lib/gr-cnu/e1-drawn-v2/poc/curriculum/pencil.js';

	const [eng, des] = SYSTEM.tracks;
	const [base, deep, cap] = STAGES;
	/** the core's name in two lines, broken between its words nearest the middle */
	const coreWords = SYSTEM.core.split(' ');
	const coreLines = [coreWords.slice(0, Math.ceil(coreWords.length / 2)), coreWords.slice(Math.ceil(coreWords.length / 2))].map((w) => w.join(' '));
</script>

<svelte:head>
	<title>이수 체계 — {SITE.name}</title>
	<meta name="description" content={SYSTEM.lead} />
</svelte:head>

<PageHead title={SYSTEM.title} lead={SYSTEM.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="path-head">
	<h2 class="rule-head" id="path-head">{SYSTEM.pathHead}</h2>

	<div class="section" use:pencil={{ from: 0.9, over: 0.75 }}>
		<!-- each stage is a storey: its level (the stage's name over a datum line run out from its
		     floor) and its floor. On a wide screen the levels stand in a column beside the building; on a
		     narrow one each heads its own floor inside the walls. -->
		<!-- the foundation, under the ground -->
		<div class="storey s1">
			<div class="level v1">
				<span class="n num">1</span>
				<h3>{base.name}</h3>
				<p>{base.line}</p>
			</div>
			<div class="floor f1">
				<div class="room">
					<span class="who"><span class="side">{eng.side}</span>{eng.name}</span>
					<p>{eng.cells[0]}</p>
				</div>
				<div class="wall" aria-hidden="true"></div>
				<div class="room">
					<span class="who"><span class="side">{des.side}</span>{des.name}</span>
					<p>{des.cells[0]}</p>
				</div>
			</div>
		</div>
		<!-- the floor of the advanced stage: two wings and the core between them -->
		<div class="storey s2">
			<div class="level v2">
				<span class="n num">2</span>
				<h3>{deep.name}<span class="also">{deep.also}</span></h3>
				<p>{deep.line}</p>
			</div>
			<div class="floor f2">
				<div class="room">
					<span class="who"><span class="side">{eng.side}</span>{eng.name}</span>
					<p>{eng.cells[1]}</p>
				</div>
				<div class="core">
					<svg class="stair" viewBox="0 0 60 100" preserveAspectRatio="none" aria-hidden="true">
						<path d="M0 100 H8 V90 H16 V80 H24 V70 H32 V60 H40 V50 H48 V40 H56 V30 H60" />
						<path d="M0 0 L60 100" class="cut" />
					</svg>
					<p><span class="word" aria-hidden="true">코어</span><span class="full">{#each coreLines as l, i (i)}<span class="ln">{l}</span>{#if i === 0}{' '}{/if}{/each}</span></p>
				</div>
				<div class="room">
					<span class="who"><span class="side">{des.side}</span>{des.name}</span>
					<p>{des.cells[1]}</p>
				</div>
			</div>
		</div>
		<!-- the top floor: one room across both wings -->
		<div class="storey s3">
			<div class="level v3">
				<span class="n num">3</span>
				<h3>{cap.name}<span class="also">{cap.also}</span></h3>
				<p>{cap.line}</p>
			</div>
			<div class="floor f3">
				<div class="room one">
					<span class="who"><span class="side">{eng.side} · {des.side}</span>{INTRO.majorsHead}</span>
					<p>{SYSTEM.capstone}</p>
				</div>
			</div>
		</div>
		<!-- the roof over it all, the panels on it and the sun's path -->
		<div class="roof" aria-hidden="true">
			<svg viewBox="0 0 1000 80" preserveAspectRatio="none">
				<path d="M120 66 L210 30 M210 30 V70 M300 66 L390 30 M390 30 V70 M480 66 L570 30 M570 30 V70" pathLength="1" data-at="0.86" data-len="0.12" />
				<path d="M60 20 Q480 -30 960 30" class="sun" data-at="0.9" data-len="0.1" data-dash="" />
			</svg>
		</div>
		<div class="ground" aria-hidden="true"></div>
		<div class="earth e-left" aria-hidden="true"></div>
		<div class="earth e-right" aria-hidden="true"></div>
		<div class="footing" aria-hidden="true"></div>
	</div>
</section>

<section class="body" aria-labelledby="along-head">
	<h2 class="rule-head" id="along-head">{SYSTEM.alongHead}</h2>
	<ul class="along">
		{#each SYSTEM.along as a (a.path)}
			<li>
				<a href={to(a.path)}>
					<h3>{a.name}</h3>
					<p>{a.line}</p>
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	/* the section: a column of levels on the left, the building on the right, its floors stacked from
	   the ground up — the page lists the stages first to last, the grid lays them bottom to top */
	.section {
		--wall: 2px;
		--slab: 3px;
		--ins: 14px;
		--side: clamp(28px, 6%, 72px);
		margin-top: clamp(40px, 5vw, 64px);
		display: grid;
		grid-template-columns: minmax(200px, 0.32fr) var(--side) minmax(0, 1fr) var(--side);
		grid-template-rows: 70px auto auto 0 auto 36px;
		grid-template-areas:
			'.  .  roof  .'
			'v3 .  f3    .'
			'v2 .  f2    .'
			'.  el ground er'
			'v1 el f1    er'
			'.  el foot  er';
		column-gap: 0;
		position: relative;
	}
	.storey { display: contents; }
	.v1 { grid-area: v1; }
	.v2 { grid-area: v2; }
	.v3 { grid-area: v3; }
	.f1 { grid-area: f1; }
	.f2 { grid-area: f2; }
	.f3 { grid-area: f3; }
	.roof { grid-area: roof; }
	.ground { grid-area: ground; }
	.e-left { grid-area: el; }
	.e-right { grid-area: er; }
	.footing { grid-area: foot; }

	/* each floor is drawn as the page reaches it, from the foundation up */
	.f1, .v1 { --t: clamp(0, calc((var(--p, 1) - 0.02) / 0.22), 1); }
	.f2, .v2 { --t: clamp(0, calc((var(--p, 1) - 0.26) / 0.22), 1); }
	.f3, .v3 { --t: clamp(0, calc((var(--p, 1) - 0.5) / 0.22), 1); }
	.floor,
	.level {
		opacity: var(--t);
		transform: translateY(calc((1 - var(--t)) * 14px));
	}
	.ground,
	.footing,
	.earth {
		opacity: clamp(0, calc(var(--p, 1) / 0.12), 1);
	}

	/* a level: the stage's name over a dashed datum line that runs out to its floor's slab */
	.level {
		align-self: end;
		position: relative;
		padding: 0 24px 18px 0;
		border-bottom: 1px dashed var(--paper-ink-3);
		margin-right: calc(-1 * var(--side));
		padding-right: calc(var(--side) + 24px);
	}
	.v1 {
		align-self: start;
		border-bottom: 0;
		border-top: 1px dashed var(--paper-ink-3);
		padding-top: 18px;
		padding-bottom: 0;
	}
	.n {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.level h3 {
		margin-top: 4px;
		font-size: var(--fs-head);
	}
	.also {
		margin-left: 10px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		color: var(--paper-ink-3);
	}
	.level p {
		margin-top: 8px;
		color: var(--paper-ink-2);
		font-size: var(--fs-small);
		line-height: 1.6;
		max-width: 19em;
	}

	/* a floor: the slab under it cut through (heavy), the outer walls cut through with the insulation
	   wrapped round them, the rooms in it */
	.floor {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) var(--wall) minmax(0, 1fr);
		border-inline: var(--wall) solid var(--paper-ink);
		border-bottom: var(--slab) solid var(--paper-ink);
		background: rgb(255 255 255 / 0.36);
	}
	.floor::before,
	.floor::after {
		content: '';
		position: absolute;
		top: 0;
		bottom: calc(-1 * var(--slab));
		width: var(--ins);
		background:
			linear-gradient(var(--paper-ink-3), var(--paper-ink-3)) right / 1px 100% no-repeat,
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='12'%3E%3Cpath d='M1 0 L13 6 L1 12' fill='none' stroke='%236f7782' stroke-width='1'/%3E%3C/svg%3E") 0 0 / 14px 12px repeat-y;
	}
	.floor::before {
		left: calc(-1 * var(--wall) - var(--ins));
	}
	.floor::after {
		right: calc(-1 * var(--wall) - var(--ins));
		transform: scaleX(-1);
	}
	/* the foundation sits in the ground: no insulation drawn outside it, the earth is */
	.f1::before,
	.f1::after {
		display: none;
	}
	.f1 {
		border-bottom-width: 0;
		background: rgb(255 255 255 / 0.2);
	}
	.f3 {
		grid-template-columns: minmax(0, 1fr);
		border-top: var(--slab) solid var(--paper-ink);
	}
	.f2 {
		grid-template-columns: minmax(0, 1fr) minmax(140px, 0.36fr) minmax(0, 1fr);
	}
	.wall {
		background: var(--paper-ink);
	}
	.room {
		padding: clamp(22px, 2.4vw, 34px) clamp(20px, 2.4vw, 36px);
		min-height: 150px;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.f1 .room {
		min-height: 140px;
	}
	.who {
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-2);
	}
	.side {
		color: var(--lamp-deep);
	}
	.room p {
		font-size: 17px;
		font-weight: var(--fw-ui);
		line-height: 1.55;
		max-width: 18em;
	}
	.room.one {
		min-height: 170px;
		justify-content: center;
	}
	.room.one p {
		font-size: 19px;
		max-width: 26em;
	}
	/* the core: the stair both wings share, cut through */
	.core {
		position: relative;
		border-inline: 1px solid var(--paper-ink);
		display: flex;
		align-items: flex-start;
		justify-content: center;
		padding: 18px 8px;
	}
	.stair {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.stair path {
		fill: none;
		stroke: var(--paper-ink-3);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}
	.stair .cut {
		stroke-dasharray: 4 5;
	}
	.core p {
		position: relative;
		background: var(--paper);
		padding: 6px 4px;
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--lamp-deep);
		text-align: center;
		line-height: 1.5;
		text-wrap: balance;
	}
	.core .word {
		display: none;
	}
	.core .ln {
		display: block;
	}
	/* the roof: the slab is the top floor's; the panels stand on it */
	.roof svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.roof path {
		fill: none;
		stroke: var(--pencil);
		stroke-width: 1.2;
		vector-effect: non-scaling-stroke;
		stroke-linecap: round;
		stroke-dasharray: 1 1;
	}
	.roof .sun {
		stroke: var(--paper-ink-3);
		stroke-width: 1;
		stroke-dasharray: 3 6;
	}
	/* the ground line runs out past the building on both sides; the earth is hatched below it */
	.ground {
		position: relative;
		margin-inline: calc(-1 * var(--side));
		border-top: 2px solid var(--paper-ink);
		z-index: 1;
	}
	.earth {
		background: repeating-linear-gradient(135deg, rgb(111 119 130 / 0.55) 0 1px, transparent 1px 9px);
	}
	.footing {
		margin-inline: calc(-1 * var(--wall) - 18px);
		border: 1px solid var(--paper-ink);
		border-top: var(--slab) solid var(--paper-ink);
		background: repeating-linear-gradient(45deg, rgb(111 119 130 / 0.4) 0 1px, transparent 1px 6px);
		height: 22px;
		align-self: start;
	}

	.along {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 4vw, 64px);
	}
	.along a {
		display: block;
		padding: clamp(20px, 2vw, 28px) 0;
		text-decoration: none;
		border-bottom: 1px solid var(--paper-rule);
	}
	.along h3 {
		font-size: 20px;
		text-decoration: underline 1px transparent;
		text-underline-offset: 0.3em;
		transition: text-decoration-color 160ms ease;
	}
	.along a:is(:hover, :focus-visible) h3 {
		text-decoration-color: var(--lamp-deep);
	}
	.along p {
		margin-top: 8px;
		color: var(--paper-ink-2);
	}

	/* on a narrow screen the levels sit over their floors, and the core is a narrow stair with its name
	   on its side */
	@media (max-width: 860px) {
		.section {
			--side: 14px;
			--ins: 9px;
			grid-template-columns: var(--side) minmax(0, 1fr) var(--side);
			grid-template-rows: 54px auto auto 0 auto 30px;
			grid-template-areas:
				'.  roof   .'
				'.  f3     .'
				'.  f2     .'
				'el ground er'
				'el f1     er'
				'el foot   er';
		}
		/* a storey is the walls now: its level heads it inside them, its rooms follow */
		.storey {
			position: relative;
			display: block;
			border-inline: var(--wall) solid var(--paper-ink);
			background: rgb(255 255 255 / 0.36);
		}
		.s1 { grid-area: f1; background: rgb(255 255 255 / 0.2); }
		.s2 { grid-area: f2; }
		.s3 { grid-area: f3; border-top: var(--slab) solid var(--paper-ink); }
		.storey:not(.s1)::before,
		.storey:not(.s1)::after {
			content: '';
			position: absolute;
			top: 0;
			bottom: calc(-1 * var(--slab));
			width: var(--ins);
			background:
				linear-gradient(var(--paper-ink-3), var(--paper-ink-3)) right / 1px 100% no-repeat,
				url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='12'%3E%3Cpath d='M1 0 L13 6 L1 12' fill='none' stroke='%236f7782' stroke-width='1'/%3E%3C/svg%3E") 0 0 / 100% 12px repeat-y;
		}
		.storey::before {
			left: calc(-1 * var(--wall) - var(--ins));
		}
		.storey::after {
			right: calc(-1 * var(--wall) - var(--ins));
			transform: scaleX(-1);
		}
		.floor {
			border-inline: 0;
			background: none;
		}
		.floor::before,
		.floor::after {
			display: none;
		}
		.f3 {
			border-top: 0;
		}
		.level,
		.v1 {
			margin: 0;
			padding: 18px 14px 14px;
			border: 0;
			border-bottom: 1px dashed var(--paper-ink-3);
		}
		.level p {
			max-width: none;
		}
		.level h3 {
			font-size: 22px;
		}
		.room {
			padding: 16px 12px;
			min-height: 0;
		}
		.room p {
			font-size: 14px;
			text-wrap: balance;
		}
		.room.one p {
			font-size: 16px;
		}
		.who {
			font-size: 13px;
		}
		.f2 {
			grid-template-columns: minmax(0, 1fr) 38px minmax(0, 1fr);
		}
		.core {
			padding: 14px 0;
		}
		.core p {
			writing-mode: vertical-rl;
			padding: 8px 4px;
			letter-spacing: 0.1em;
		}
		.core .word {
			display: inline;
		}
		.core .full {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.earth {
			background: repeating-linear-gradient(135deg, rgb(111 119 130 / 0.5) 0 1px, transparent 1px 7px);
		}
		.along {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
	}
</style>
