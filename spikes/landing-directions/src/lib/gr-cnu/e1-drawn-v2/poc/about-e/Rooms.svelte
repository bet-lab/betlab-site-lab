<script lang="ts">
	// Where the students work, drawn in pencil from the plan's own counts: the studio as its seats, one desk
	// for every seat, the workshop as its machines, one drawing for every machine; then the software, the
	// rooms and the library. Each drawing draws itself in when it comes into view.
	import type { Private } from '../../about/facts.js';
	import { E, bind } from './copy.js';
	import { box, ring, stroke } from './pencil.js';

	let { f }: { f: Private['facilities'] } = $props();

	const studioLines = $derived(f.studio.split(' · '));
	const seats = $derived(Number(f.studio.match(/(\d+)\s*석/)?.[1] ?? 0));
	/** the studio's other figure (its floor area), set beside the seats */
	const area = $derived(f.studio.match(/([\d.,]+\s*㎡)/)?.[1] ?? '');
	const studioWords = $derived(studioLines.filter((l) => !/\d+\s*석/.test(l)));

	/** seats in rows of desks, a chair at each */
	const PER = 24;
	const DW = 20;
	const DH = 12;
	const rows = $derived(Math.ceil(seats / PER));
	const desks = $derived(
		Array.from({ length: seats }, (_, i) => {
		const r = Math.floor(i / PER);
		const c = i % PER;
		const x = 4 + c * (DW + 6) + (c >= PER / 2 ? 14 : 0);
		const y = 4 + r * (DH + 18);
		return { i, d: box(x, y, DW, DH, 500 + i, 0.35) + stroke(x + 6, y + DH + 5, x + DW - 6, y + DH + 5, 900 + i, 0.3) };
		})
	);
	const SW = 4 + PER * (DW + 6) + 14;
	const SH = $derived(4 + rows * (DH + 18));

	/** each machine, its name and how many */
	const machines = $derived(
		f.fab.map((m) => {
		const r = m.match(/^(.*?)\s*(\d+)\s*대$/);
		return { name: r ? r[1] : m, n: r ? Number(r[2]) : 1, raw: m };
		})
	);
	/** a small drawing of each kind of machine, in a 60 × 50 box */
	function glyph(name: string, seed: number): string {
		if (/레이저/.test(name)) return box(4, 18, 52, 26, seed) + stroke(4, 18, 14, 6, seed + 1) + stroke(14, 6, 56, 6, seed + 2) + stroke(56, 6, 56, 18, seed + 3) + stroke(12, 30, 48, 30, seed + 4, 0.3);
		if (/3D|프린터/.test(name)) return box(10, 6, 40, 40, seed) + stroke(10, 16, 50, 16, seed + 1, 0.4) + stroke(26, 16, 26, 26, seed + 2, 0.4) + box(18, 36, 24, 6, seed + 3, 0.4);
		if (/밀링/.test(name)) return box(6, 30, 48, 16, seed) + stroke(30, 4, 30, 24, seed + 1) + box(22, 4, 16, 10, seed + 2, 0.4) + stroke(30, 24, 30, 30, seed + 3, 0.3);
		if (/플로터/.test(name)) return box(2, 14, 56, 14, seed) + stroke(8, 28, 8, 46, seed + 1) + stroke(52, 28, 52, 46, seed + 2) + stroke(10, 22, 50, 22, seed + 3, 0.3);
		return box(8, 10, 44, 34, seed);
	}
	const screen = (seed: number) => box(2, 2, 36, 24, seed, 0.4) + stroke(20, 26, 20, 32, seed + 1, 0.3) + stroke(12, 33, 28, 33, seed + 2, 0.3);
	const shelf = box(2, 2, 76, 52, 801, 0.4) + [16, 30, 44].map((y, i) => stroke(2, y, 78, y, 802 + i, 0.3)).join('') +
		Array.from({ length: 22 }, (_, i) => {
			const row = Math.floor(i / 8);
			const x = 6 + (i % 8) * 9;
			const y0 = 2 + row * 14;
			return stroke(x, y0 + 2, x + (i % 3 === 0 ? 2 : 0), y0 + 13, 810 + i, 0.2);
		}).join('');
	const roomMark = (seed: number) => box(2, 6, 28, 20, seed, 0.4) + ring(16, 16, 4, seed + 1);

	let root: HTMLElement | undefined = $state();
	let seen = $state(false);
	$effect(() => {
		if (!root) return;
		const io = new IntersectionObserver(
			(es) => {
				if (es.some((e) => e.isIntersecting)) {
					seen = true;
					io.disconnect();
				}
			},
			{ rootMargin: '0px 0px -20% 0px' }
		);
		io.observe(root);
		return () => io.disconnect();
	});
</script>

<div class="rooms" class:seen bind:this={root}>
	<p class="bldg">{bind(f.building)}</p>

	<section class="studio">
		<h3>{E.place.studio}</h3>
		<div class="fig">
			<p class="big num">{seats}<span class="u">{E.place.seat}</span>{#if area}<span class="area">{area}</span>{/if}</p>
			<svg viewBox="0 0 {SW} {SH}" aria-hidden="true">
				{#each desks as dk (dk.i)}<path d={dk.d} pathLength="1" style:--i={dk.i} />{/each}
			</svg>
		</div>
		<ul class="words">
			{#each studioWords as w (w)}<li>{bind(w)}</li>{/each}
		</ul>
	</section>

	<section class="shop">
		<h3>{E.place.shop}</h3>
		<p class="sub">{bind(f.shop)}</p>
		<ul class="machines">
			{#each machines as m, k (m.raw)}
				<li>
					<span class="mname">{m.name}<span class="mn num">{m.n}</span></span>
					<span class="row">
						{#each Array(m.n) as _, j (j)}
							<svg viewBox="0 0 60 50" aria-hidden="true"><path d={glyph(m.name, 600 + k * 20 + j)} pathLength="1" style:--i={k * 3 + j} /></svg>
						{/each}
					</span>
				</li>
			{/each}
		</ul>
	</section>

	<section class="soft">
		<h3>{E.place.software}</h3>
		<ul>
			{#each f.software as s, k (s.name)}
				<li>
					<svg viewBox="0 0 40 36" aria-hidden="true"><path d={screen(700 + k * 5)} pathLength="1" style:--i={k} /></svg>
					<span><span class="sn">{s.name}</span><span class="su">{bind(s.use)}</span></span>
				</li>
			{/each}
		</ul>
	</section>

	<section class="halls">
		<h3>{E.place.rooms}</h3>
		<ul>
			{#each f.rooms as r, k (r)}
				<li><svg viewBox="0 0 32 32" aria-hidden="true"><path d={roomMark(760 + k * 3)} pathLength="1" style:--i={k} /></svg>{bind(r)}</li>
			{/each}
		</ul>
	</section>

	<section class="lib">
		<h3>{E.place.library}</h3>
		<svg viewBox="0 0 80 56" aria-hidden="true"><path d={shelf} pathLength="1" style:--i={0} /></svg>
		<p>{bind(f.library)}</p>
	</section>
</div>

<style>
	.rooms {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		gap: clamp(28px, 3vw, 48px) clamp(20px, 2.4vw, 40px);
	}
	.bldg {
		grid-column: 1 / -1;
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	section {
		border-top: 1.4px solid var(--pencil);
		padding-top: 14px;
	}
	h3 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
		margin-bottom: 14px;
	}
	.studio {
		grid-column: span 7;
	}
	.shop {
		grid-column: span 5;
	}
	.soft {
		grid-column: span 5;
	}
	.halls {
		grid-column: span 4;
	}
	.lib {
		grid-column: span 3;
	}
	svg path {
		fill: none;
		stroke: var(--pencil);
		stroke-width: 1.2;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 700ms ease calc(var(--i) * 6ms);
	}
	.seen svg path {
		stroke-dashoffset: 0;
	}
	.machines svg path,
	.soft svg path,
	.halls svg path,
	.lib svg path {
		transition-delay: calc(300ms + var(--i) * 90ms);
	}
	.fig {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: end;
		gap: clamp(16px, 2vw, 32px);
	}
	.big {
		font-size: clamp(56px, 6vw, 92px);
		font-weight: 300;
		line-height: 0.9;
		color: var(--paper-ink);
		white-space: nowrap;
	}
	.u {
		font-size: 0.3em;
		margin-left: 4px;
		color: var(--paper-ink-2);
	}
	.area {
		display: block;
		margin-top: 12px;
		font-size: 0.22em;
		color: var(--paper-ink-3);
		letter-spacing: 0;
	}
	.fig svg {
		width: 100%;
		height: auto;
		display: block;
	}
	.studio .fig svg path {
		stroke-width: 1;
	}
	.words {
		list-style: none;
		margin: 18px 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 4px 20px;
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
	}
	.sub {
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
		margin: -6px 0 14px;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.machines {
		display: grid;
		gap: 14px;
	}
	.mname {
		display: flex;
		align-items: baseline;
		gap: 8px;
		font-size: var(--fs-small);
		color: var(--paper-ink);
	}
	.mn {
		font-size: 22px;
		font-weight: 300;
		color: var(--lamp-deep);
		line-height: 1;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 6px;
	}
	.row svg {
		width: 48px;
		height: 40px;
	}
	.soft ul {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px 20px;
	}
	.soft li,
	.halls li {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: var(--fs-small);
		color: var(--paper-ink);
		line-height: 1.45;
	}
	.soft svg {
		flex: 0 0 34px;
		height: 30px;
	}
	.sn {
		display: block;
	}
	.su {
		display: block;
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
	}
	.halls ul {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px 16px;
	}
	.halls svg {
		flex: 0 0 26px;
		height: 26px;
	}
	.lib svg {
		width: 96px;
		height: 68px;
		display: block;
		margin-bottom: 10px;
	}
	.lib p {
		font-size: var(--fs-small);
		color: var(--paper-ink);
		line-height: 1.6;
	}
	@media (max-width: 1100px) {
		.studio,
		.shop {
			grid-column: 1 / -1;
		}
		.soft {
			grid-column: span 6;
		}
		.halls,
		.lib {
			grid-column: span 3;
		}
	}
	@media (max-width: 819px) {
		.soft,
		.halls,
		.lib {
			grid-column: 1 / -1;
		}
		.fig {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 420px) {
		.soft ul {
			grid-template-columns: 1fr;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		svg path {
			transition: none;
			stroke-dashoffset: 0;
		}
	}
</style>
