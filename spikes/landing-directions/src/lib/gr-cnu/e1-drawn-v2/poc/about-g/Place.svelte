<script lang="ts">
	// Part 05 of the wall, where the learning happens. One drawing sheet pinned up with four isometric
	// vignettes of the school's own building — the studio's desks, the workshop's machines, the computer room's
	// screens and the rooms for lectures and reviews — each drawn from the counts in PRIVATE, so the drawing
	// itself holds how many desks, machines and programs there are. A numbered point on each vignette opens the
	// note pinned beside the sheet: area, seats, the machines and how many of each, the software and its use.
	import { ABOUT, PRIVATE } from '../../about/facts.js';
	import ZoneHead from './ZoneHead.svelte';
	import { PLACE, nb, nbl } from './copy.js';
	import { arrive, seenOnce } from './view.js';
	import { faces, floor, frame, line, walls, type Solid } from './iso.js';

	const F = PRIVATE!.facilities;
	type Spot = 'studio' | 'shop' | 'caad' | 'rooms';

	/* the studio: one desk for every seat, in blocks of four with aisles between */
	const seats = Number(F.studio.match(/(\d+)\s*석/)?.[1] ?? 0);
	const area = F.studio.match(/([\d.,]+)\s*㎡/)?.[1] ?? '';
	const studioLines = F.studio.split(' · ').filter((s) => !/㎡|석$/.test(s));
	const COLS = 12;
	const desks = Array.from({ length: seats }, (_, k) => {
		const c = k % COLS;
		const r = Math.floor(k / COLS);
		return { c, r, s: { x: c * 1.45 + Math.floor(c / 4) * 0.9, y: r * 1.25 + Math.floor(r / 3) * 0.8, z: 0, w: 1, d: 0.72, h: 0.42 } };
	}).sort((a, b) => a.s.x + a.s.y - (b.s.x + b.s.y));
	const studioEdge = {
		w: Math.max(1, ...desks.map((k) => k.s.x + k.s.w)) + 1.6,
		d: Math.max(1, ...desks.map((k) => k.s.y + k.s.d)) + 1.6
	};
	const studioBox: Solid[] = [{ x: -0.8, y: -0.8, z: 0, w: studioEdge.w, d: studioEdge.d, h: 0.5 }];

	/* the workshop: a row for each kind of machine, as many as there are */
	const SHAPES: [number, number, number][] = [
		[2.1, 1.3, 1.0],
		[0.95, 0.95, 1.15],
		[1.7, 1.3, 1.55],
		[2.8, 0.9, 1.0]
	];
	const kinds = F.fab.map((f) => {
		const m = f.match(/^(.*?)\s*(\d+)\s*대$/);
		return { name: m ? m[1] : f, n: m ? Number(m[2]) : 1 };
	});
	const machines = kinds
		.flatMap((k, t) => {
			const [w, d, h] = SHAPES[t % SHAPES.length];
			return Array.from({ length: k.n }, (_, i) => ({ t, i, s: { x: i * (w + 0.7), y: t * 2.3, z: 0, w, d, h } }));
		})
		.sort((a, b) => a.s.x + a.s.y - (b.s.x + b.s.y));
	const machineCount = kinds.reduce((n, k) => n + k.n, 0);
	const shopEdge = {
		w: Math.max(1, ...machines.map((m) => m.s.x + m.s.w)) + 1.6,
		d: Math.max(1, ...machines.map((m) => m.s.y + m.s.d)) + 1.6
	};

	/* the computer room: a desk and a screen for every program */
	const stations = F.software.map((_, i) => {
		const c = i % 3;
		const r = Math.floor(i / 3);
		const x = c * 2.5;
		const y = r * 2.2;
		return { i, desk: { x, y, z: 0, w: 1.8, d: 1, h: 0.5 }, screen: { x: x + 0.35, y: y + 0.12, z: 0.5, w: 1.1, d: 0.12, h: 0.75 } };
	});
	const caadEdge = {
		w: Math.max(1, ...stations.map((s) => s.desk.x + s.desk.w)) + 1.6,
		d: Math.max(1, ...stations.map((s) => s.desk.y + s.desk.d)) + 1.6
	};

	/* the rooms: one open room for each, the same size, since the sheet does not claim their plans */
	const RW = 3.4;
	const RD = 2.8;
	const rooms = F.rooms
		.map((_, i) => ({ i, x: (i % 3) * (RW + 0.5), y: Math.floor(i / 3) * (RD + 0.5) }))
		.sort((a, b) => a.x + a.y - (b.x + b.y));

	const SPOTS: Spot[] = ['studio', 'shop', 'caad', 'rooms'];
	const caadRoom = F.rooms.find((r) => /CAAD/i.test(r));
	const labels: Record<Spot, string> = {
		studio: PLACE.studio,
		shop: F.shop,
		caad: caadRoom ? `${caadRoom} · ${PLACE.softwareHead}` : PLACE.softwareHead,
		rooms: PLACE.rooms
	};
	const counts: Record<Spot, string> = {
		studio: PLACE.seats(seats),
		shop: PLACE.machines(machineCount),
		caad: PLACE.programs(F.software.length),
		rooms: PLACE.places(F.rooms.length)
	};
	const views: Record<Spot, string> = {
		studio: frame(studioBox),
		shop: frame([{ x: -0.8, y: -0.8, z: 0, w: shopEdge.w, d: shopEdge.d, h: 1.8 }]),
		caad: frame([{ x: -0.8, y: -0.8, z: 0, w: caadEdge.w, d: caadEdge.d, h: 1.4 }]),
		rooms: frame([{ x: -0.3, y: -0.3, z: 0, w: 3 * (RW + 0.5) + 0.1, d: Math.ceil(F.rooms.length / 3) * (RD + 0.5) + 0.1, h: 1.3 }])
	};

	let spot = $state<Spot>('studio');
	let seen = $state(false);
</script>

{#snippet note(s: Spot)}
	<h3 class="nh"><span class="nno num">{String(SPOTS.indexOf(s) + 1).padStart(2, '0')}</span>{nbl(labels[s])}</h3>
	{#if s === 'studio'}
		<div class="figs">
			{#if seats}<p><span class="big num">{seats}</span><span class="u">{PLACE.seats(seats).replace(String(seats), '')}</span></p>{/if}
			{#if area}<p><span class="big num">{area}</span><span class="u">㎡</span><span class="cap">{PLACE.floor}</span></p>{/if}
		</div>
		<ul class="plain">
			{#each studioLines as l (l)}<li>{nb(l)}</li>{/each}
		</ul>
	{:else if s === 'shop'}
		<h4 class="first">{PLACE.fabHead}</h4>
		<ul class="counted">
			{#each kinds as k (k.name)}<li><span>{k.name}</span><span class="num">{PLACE.machines(k.n)}</span></li>{/each}
		</ul>
	{:else if s === 'caad'}
		<h4 class="first">{PLACE.softwareHead}</h4>
		<ul class="counted soft">
			{#each F.software as w (w.name)}<li><span lang="en">{w.name}</span><span>{nb(w.use)}</span></li>{/each}
		</ul>
	{:else}
		<ul class="plain">
			{#each F.rooms as r (r)}<li>{nb(r)}</li>{/each}
		</ul>
		<h4>{PLACE.library}</h4>
		<p class="sub">{nb(F.library)}</p>
	{/if}
{/snippet}

<section class="zone" id="place" aria-labelledby="place-head" {@attach arrive}>
	<ZoneHead id="place" name={ABOUT.placeHead} lead={ABOUT.placeLead} />

	<div class="board">
		<div class="sheet trace drawing arrive" class:seen {@attach seenOnce(() => (seen = true), 0.2)}>
			<span class="tape tl"></span><span class="tape tr"></span>
			<div class="vigs">
				{#each SPOTS as s, si (s)}
					<figure class="vig v-{s}" class:on={spot === s}>
						<button
							type="button"
							class="spot"
							aria-pressed={spot === s}
							aria-controls="place-note"
							onclick={() => (spot = s)}
						>
							<span class="dot num" aria-hidden="true">{si + 1}</span>
							<span class="sn">{nbl(labels[s])}</span>
							<span class="sc num">{counts[s]}</span>
						</button>
						<svg viewBox={views[s]} aria-hidden="true" focusable="false">
							{#if s === 'studio'}
								<polygon class="plate" points={floor(-0.8, -0.8, studioEdge.w, studioEdge.d)} />
								{#each desks as k, n (n)}
									{@const f = faces(k.s)}
									{@const lamp = line([k.s.x + 0.5, k.s.y + 0.18, k.s.h], [k.s.x + 0.5, k.s.y + 0.18, k.s.h])}
									<g class="desk">
										<polygon class="l" points={f.left} /><polygon class="r" points={f.right} /><polygon class="t" points={f.top} />
										<circle class="lamp" cx={lamp.x1} cy={lamp.y1} r="1.6" style:--k={k.c + k.r} />
									</g>
								{/each}
							{:else if s === 'shop'}
								<polygon class="plate" points={floor(-0.8, -0.8, shopEdge.w, shopEdge.d)} />
								{#each machines as m (m.t + '-' + m.i)}
									{@const f = faces(m.s)}
									<g class="machine" style:--k={m.t * 2 + m.i}>
										<polygon class="l" points={f.left} /><polygon class="r" points={f.right} /><polygon class="t" points={f.top} />
									</g>
								{/each}
							{:else if s === 'caad'}
								<polygon class="plate" points={floor(-0.8, -0.8, caadEdge.w, caadEdge.d)} />
								{#each stations as st (st.i)}
									{@const d = faces(st.desk)}
									{@const m = faces(st.screen)}
									<g class="station" style:--k={st.i}>
										<polygon class="l" points={d.left} /><polygon class="r" points={d.right} /><polygon class="t" points={d.top} />
										<polygon class="r" points={m.right} /><polygon class="t" points={m.top} /><polygon class="screen" points={m.left} />
									</g>
								{/each}
							{:else}
								{#each rooms as rm (rm.i)}
									{@const w = walls(rm.x, rm.y, RW, RD, 1.2)}
									<g class="room" style:--k={rm.i}>
										<polygon class="plate solid" points={floor(rm.x, rm.y, RW, RD)} />
										<polygon class="r" points={w.back} /><polygon class="l" points={w.side} />
										{#each [0, 1, 2, 3] as q (q)}
											{@const ln = line([rm.x + 0.5, rm.y + 0.9 + q * 0.45, 0.02], [rm.x + RW - 0.5, rm.y + 0.9 + q * 0.45, 0.02])}
											<line class="row" {...ln} />
										{/each}
									</g>
								{/each}
							{/if}
						</svg>
					</figure>
				{/each}
			</div>
			<p class="block">
				<span class="bt">{PLACE.drawing}</span>
				<span class="bb">{nb(F.building)}</span>
			</p>
		</div>

		<aside class="note sheet buff" id="place-note" aria-live="polite">
			<span class="pin top lamp"></span>
			{#key spot}
				<div class="nin">{@render note(spot)}</div>
			{/key}
		</aside>
	</div>
</section>

<style>
	.board {
		display: grid;
		grid-template-columns: minmax(0, 8fr) minmax(0, 4fr);
		gap: clamp(28px, 3.4vw, 56px);
		align-items: start;
	}
	.sheet.trace.drawing {
		padding: clamp(28px, 3vw, 44px) clamp(18px, 2.4vw, 34px) 0;
		rotate: -0.3deg;
		background-color: #f3f6f7;
		background-image:
			repeating-linear-gradient(30deg, rgb(40 70 90 / 0.07) 0 1px, transparent 1px 24px),
			repeating-linear-gradient(150deg, rgb(40 70 90 / 0.07) 0 1px, transparent 1px 24px);
	}
	.vigs {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(14px, 2vw, 28px) clamp(14px, 2vw, 32px);
	}
	.vig {
		position: relative;
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
		transition: opacity 240ms ease;
	}
	.drawing:has(.vig.on) .vig:not(.on) svg {
		opacity: 0.62;
	}
	.vig svg {
		display: block;
		width: 100%;
		height: auto;
		max-height: 300px;
		overflow: visible;
		transition: opacity 240ms ease;
	}

	/* the numbered point on each vignette */
	.spot {
		all: unset;
		box-sizing: border-box;
		align-self: flex-start;
		display: grid;
		grid-template-columns: auto auto;
		align-items: center;
		gap: 0 10px;
		min-height: 36px;
		padding: 4px 10px 4px 4px;
		cursor: pointer;
		color: var(--paper-ink);
		border: 1px solid transparent;
		transition: border-color 160ms ease, background-color 160ms ease;
	}
	.spot:hover {
		border-color: var(--paper-rule);
	}
	.spot:focus-visible {
		outline: 2px solid var(--lamp-deep);
		outline-offset: 2px;
	}
	.dot {
		grid-row: 1 / 3;
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border-radius: 50%;
		background: var(--paper-ink);
		color: var(--sheet);
		font-size: 12px;
		font-weight: var(--fw-ui);
	}
	.vig.on .dot {
		background: var(--glow);
		color: #1d2228;
		box-shadow: 0 0 0 5px rgb(226 164 110 / 0.32);
	}
	.sn {
		font-size: 14px;
		font-weight: var(--fw-ui);
	}
	.sc {
		font-size: 13px;
		color: var(--paper-ink-3);
	}

	/* the drawing itself */
	svg :global(polygon),
	svg :global(line) {
		vector-effect: non-scaling-stroke;
		stroke: #2c3a44;
		stroke-width: 0.6;
		stroke-linejoin: round;
	}
	.plate {
		fill: none;
		stroke-dasharray: 3 3;
		stroke-opacity: 0.5;
	}
	.plate.solid {
		fill: #e9eef0;
		stroke-dasharray: none;
	}
	.t {
		fill: #fbfcfc;
	}
	.l {
		fill: #d5dde1;
	}
	.r {
		fill: #b9c5cb;
	}
	.row {
		stroke-opacity: 0.55;
	}
	.lamp {
		fill: #c3ccd1;
		stroke: none;
		transition: fill 400ms ease calc(var(--k) * 28ms);
	}
	.seen .lamp {
		fill: var(--glow);
	}
	.machine,
	.room {
		opacity: 0;
		translate: 0 -8px;
		transition: opacity 360ms ease calc(var(--k) * 90ms), translate 360ms cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--k) * 90ms);
	}
	.seen .machine,
	.seen .room {
		opacity: 1;
		translate: 0 0;
	}
	.screen {
		fill: #2c3a44;
		transition: fill 400ms ease calc(200ms + var(--k) * 160ms);
	}
	.seen .screen {
		fill: var(--glow);
	}
	:global(.gw:not(.live)) .machine,
	:global(.gw:not(.live)) .room {
		opacity: 1;
		translate: 0 0;
	}

	/* the drawing's title block */
	.block {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 4px 24px;
		margin: clamp(20px, 2.4vw, 32px) calc(-1 * clamp(18px, 2.4vw, 34px)) 0;
		padding: 14px clamp(18px, 2.4vw, 34px);
		border-top: 1px solid #2c3a44;
		font-size: 13px;
		color: var(--paper-ink-2);
	}
	.bt {
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
	}

	/* the note pinned beside the sheet */
	.note {
		position: sticky;
		top: calc(var(--head-h, 72px) + 32px);
		padding: 34px 26px 28px;
		rotate: 1deg;
	}
	.nin {
		animation: lay 320ms cubic-bezier(0.2, 0.7, 0.2, 1) both;
	}
	@keyframes lay {
		from {
			opacity: 0;
			translate: 0 6px;
		}
	}
	.nh {
		display: flex;
		align-items: baseline;
		gap: 10px;
		font-size: 20px;
		font-weight: var(--fw-item);
		margin-bottom: 18px;
	}
	.nno {
		font-size: var(--fs-tiny);
		color: var(--lamp-deep);
	}
	.figs {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 28px;
		margin-bottom: 16px;
	}
	.figs p {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 2px 4px;
	}
	.big {
		font-size: clamp(34px, 3vw, 44px);
		font-weight: 300;
		line-height: 1;
	}
	.u {
		font-size: 15px;
	}
	.cap {
		flex-basis: 100%;
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
	}
	h4.first {
		margin-top: 0;
	}
	h4 {
		margin: 18px 0 8px;
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.sub {
		font-size: 14px;
		line-height: 1.6;
		color: var(--paper-ink-2);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.plain li {
		padding: 7px 0;
		border-top: 1px solid var(--paper-rule);
		font-size: 14px;
		line-height: 1.55;
	}
	.counted li {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding: 7px 0;
		border-top: 1px solid var(--paper-rule);
		font-size: 14px;
	}
	.counted li > :last-child {
		color: var(--paper-ink-2);
		text-align: right;
	}
	.soft li > :first-child {
		font-weight: var(--fw-ui);
	}

	@media (max-width: 1100px) {
		.board {
			grid-template-columns: minmax(0, 1fr);
		}
		.note {
			position: relative;
			top: 0;
			rotate: 0.5deg;
			max-width: 560px;
			justify-self: end;
			margin-top: -36px;
			z-index: 1;
		}
	}
	@media (max-width: 720px) {
		.vigs {
			gap: 14px 10px;
		}
		.spot {
			padding: 2px 6px 2px 2px;
			gap: 2px 6px;
		}
		.sn {
			font-size: 13px;
		}
		.spot {
			grid-template-columns: auto minmax(0, 1fr);
			align-items: start;
		}
		.note {
			max-width: none;
			justify-self: stretch;
			margin: -20px 6px 0;
		}
		.block {
			flex-direction: column;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.lamp,
		.screen,
		.machine,
		.room {
			transition: none;
		}
		.nin {
			animation: none;
		}
	}
</style>
