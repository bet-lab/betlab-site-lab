<script lang="ts">
	// The sheet over the old neighbourhood: tracing paper taped over the dusk picture (the landing's paper,
	// tape and pencil — walk/Sheet.svelte), and on it the hand rings a few of the old houses through the paper,
	// then draws the share of old homes in three regions as pencil bars with lettered figures, an axis and the
	// line at half, and writes where the figures come from under them. Everything stands in the picture's own
	// units, so a ring stays on its house at any size of screen; the drawing of the bars keeps one size on the
	// screen and is set into a corner of the paper.
	import { PRIVATE } from '../../about/facts.js';
	import type { Rect } from '../../walk/media.js';
	import { letter, lettered } from './lettering.js';
	import { statsSaid } from './copy.js';

	export type Fit = 'wide' | 'square' | 'tall';

	let {
		fit,
		part,
		px,
		drawn
	}: {
		/** which shape of box the sheet is laid out for */
		fit: Fit;
		/** the part of the picture the box shows, in its units */
		part: Rect;
		/** how wide the box is on the screen */
		px: number;
		/** how far the hand has come, 0 – 1 */
		drawn: number;
	} = $props();

	const stats = PRIVATE?.stats;

	type Paper = Rect & { rot: number };
	type Ring = { cx: number; cy: number; rx: number; ry: number };
	/** The paper, the rings and the corner the drawing of the bars is set into, for each shape of box. */
	const LAY: Record<Fit, { paper: Paper; rings: Ring[]; corner: 'right' | 'left' }> = {
		wide: {
			paper: { x: 590, y: 150, w: 712, h: 556, rot: -0.4 },
			rings: [
				{ cx: 690, cy: 258, rx: 92, ry: 58 },
				{ cx: 722, cy: 442, rx: 78, ry: 56 },
				{ cx: 1200, cy: 400, rx: 84, ry: 54 }
			],
			corner: 'right'
		},
		square: {
			paper: { x: 488, y: 392, w: 628, h: 350, rot: -0.4 },
			rings: [
				{ cx: 648, cy: 448, rx: 132, ry: 50 },
				{ cx: 1036, cy: 512, rx: 66, ry: 36 }
			],
			corner: 'right'
		},
		tall: {
			paper: { x: 470, y: 168, w: 572, h: 600, rot: -0.4 },
			rings: [
				{ cx: 690, cy: 252, rx: 96, ry: 60 },
				{ cx: 580, cy: 384, rx: 100, ry: 30 }
			],
			corner: 'right'
		}
	};

	const lay = $derived(LAY[fit]);
	const p = $derived(lay.paper);
	/** picture units per CSS pixel */
	const u = $derived(part.w / Math.max(1, px));

	// the drawing of the bars, in CSS pixels
	const CW = $derived(fit === 'tall' ? 292 : 330);
	const LABEL = 76;
	const BW = $derived(fit === 'tall' ? 170 : 196);
	const TOP = 30;
	const ROW = 30;
	const BAR = 11;
	const FIG = 13;
	const AXIS = TOP + 3 * ROW - 6;
	const CH = AXIS + 36;
	const MARGIN = 26;

	/** where the drawing's top left lies on the paper, in picture units */
	const at = $derived.by(() => {
		// the paper's corner, or the screen's edge where the screen cuts the paper off
		const right = Math.min(p.x + p.w, part.x + part.w - 8 * u);
		const left = Math.max(p.x, part.x + 8 * u);
		// (upright, clear of the shade the box's lower edge melts into)
		const bottom = Math.min(p.y + p.h, part.y + part.h - (fit === 'tall' ? 36 : 8) * u);
		const x = lay.corner === 'right' ? right - (MARGIN + CW) * u : left + MARGIN * u;
		return { x, y: bottom - (MARGIN + CH) * u };
	});

	const clamp = (v: number) => Math.min(1, Math.max(0, v));
	const smooth = (a: number, b: number, v: number) => {
		const t = clamp((v - a) / (b - a));
		return t * t * (3 - 2 * t);
	};
	/** how far one line has been drawn, between two moments of the hand */
	const own = (a: number, len: number) => clamp((drawn - a) / len);
	/** a line drawn along, by its dash */
	const along = (a: number, len: number) => (1 - own(a, len)).toFixed(4);

	/** A ring drawn as a hand does: once round, the end running a little past the start. */
	function ring(r: Ring) {
		const pts: string[] = [];
		const n = 40;
		const from = -1.9;
		const to = from + Math.PI * 2 + 0.34;
		for (let i = 0; i <= n; i++) {
			const a = from + ((to - from) * i) / n;
			// the hand's circle swells a little toward its end
			const k = 1 + 0.045 * (i / n);
			pts.push(`${(r.cx + Math.cos(a) * r.rx * k).toFixed(1)} ${(r.cy + Math.sin(a) * r.ry * k).toFixed(1)}`);
		}
		return `M${pts.join(' L')}`;
	}

	const TAPE = (x: number, y: number, r: number) => `translate(${x} ${y}) rotate(${r})`;

	const bars = $derived(
		(stats?.items ?? []).map((it, i) => {
			const y = TOP + i * ROW;
			const len = (it.value / 100) * BW;
			const fig = `${it.value}%`;
			return { ...it, y, len, glyphs: letter(fig, LABEL + len + 9, y - 1, FIG), figW: lettered(fig, FIG) };
		})
	);
	/** diagonal hatching inside a bar, the way a section is filled */
	function hatch(x: number, y: number, w: number, h: number) {
		let d = '';
		for (let s = -h; s < w; s += 3.6) {
			const x1 = Math.max(x, x + s);
			const y1 = y + h - Math.max(0, -s);
			const x2 = Math.min(x + w, x + s + h);
			const y2 = y + h - Math.min(h, x + w - (x + s));
			if (x2 > x1) d += `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} `;
		}
		return d;
	}
	const ticks = [0, 50, 100];
</script>

{#if stats}
	<svg
		class="sheet"
		viewBox="{part.x} {part.y} {part.w} {part.h}"
		preserveAspectRatio="none"
		role="img"
		aria-label={statsSaid()}
		style:opacity={smooth(0, 0.08, drawn)}
	>
		<g transform="rotate({p.rot} {p.x + p.w / 2} {p.y + p.h / 2})">
			<rect class="paper" x={p.x} y={p.y} width={p.w} height={p.h} />
			<rect class="tape" x="-26" y="-7" width="52" height="14" transform={TAPE(p.x + 8, p.y + 6, -38)} />
			<rect class="tape" x="-26" y="-7" width="52" height="14" transform={TAPE(p.x + p.w - 8, p.y + 6, 38)} />
			<rect class="tape" x="-26" y="-7" width="52" height="14" transform={TAPE(p.x + 8, p.y + p.h - 6, 38)} />
			<rect class="tape" x="-26" y="-7" width="52" height="14" transform={TAPE(p.x + p.w - 8, p.y + p.h - 6, -38)} />

			<g class="pencil" style:--w={px < 720 ? 1.4 : 1.6}>
				{#each lay.rings as r, i (i)}
					<path d={ring(r)} pathLength="1" stroke-dashoffset={along(0.08 + i * 0.09, 0.14)} />
				{/each}
			</g>

			<g transform="translate({at.x} {at.y}) scale({u})">
				<text class="t cap" x="0" y="11" style:opacity={smooth(0.32, 0.4, drawn)}>{stats.label}</text>
				<g class="pencil" style:--w={1.1}>
					<path d="M{LABEL} {TOP - 7} V{AXIS} H{LABEL + BW}" pathLength="1" stroke-dashoffset={along(0.34, 0.1)} />
				</g>
				<g style:opacity={smooth(0.4, 0.48, drawn)}>
					<g class="pencil" style:--w={1}>
						{#each ticks as t (t)}
							<path d="M{LABEL + (t / 100) * BW} {AXIS} v4" />
						{/each}
					</g>
					{#each ticks as t (t)}
						{@const s = String(t)}
						{#each letter(s, LABEL + (t / 100) * BW - lettered(s, 7) / 2, AXIS + 8, 7) as g, j (j)}
							<path class="glyph" d={g.d} transform={g.at} />
						{/each}
					{/each}
				</g>
				<path
					class="half"
					d="M{LABEL + BW / 2} {TOP - 9} V{AXIS}"
					style:opacity={smooth(0.76, 0.86, drawn) * 0.86}
				/>
				{#each bars as b, i (b.region)}
					{@const a = 0.44 + i * 0.1}
					<text class="t region" x="0" y={b.y + 10} style:opacity={smooth(a - 0.02, a + 0.06, drawn)}>{b.region}</text>
					<path
						class="hatch"
						d={hatch(LABEL, b.y, b.len, BAR)}
						style:opacity={smooth(a + 0.06, a + 0.14, drawn) * 0.5}
					/>
					<g class="pencil" style:--w={1.25}>
						<path d="M{LABEL} {b.y} H{LABEL + b.len} V{b.y + BAR} H{LABEL}" pathLength="1" stroke-dashoffset={along(a, 0.1)} />
						{#each b.glyphs as g, j (j)}
							<path class="fig" d={g.d} transform={g.at} pathLength="1" stroke-dashoffset={along(a + 0.08 + j * 0.014, 0.05)} />
						{/each}
					</g>
				{/each}
				<text class="t src" x="0" y={AXIS + 32} style:opacity={smooth(0.82, 0.92, drawn)}>{stats.note} · {stats.source}</text>
			</g>
		</g>
	</svg>
{/if}

<style>
	.sheet {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		overflow: hidden;
	}
	/* the landing's tracing paper and tape (walk/Sheet.svelte) */
	.paper {
		fill: rgb(240 237 230 / 0.62);
		stroke: rgb(255 255 255 / 0.55);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}
	.tape {
		fill: rgb(214 201 166 / 0.78);
	}
	/* the landing's graphite, one weight on the screen at any size */
	.pencil path,
	.glyph,
	.half,
	.hatch {
		fill: none;
		stroke: #262b31;
		stroke-opacity: 0.86;
		stroke-linecap: round;
		stroke-linejoin: round;
		vector-effect: non-scaling-stroke;
	}
	.pencil path {
		stroke-width: var(--w);
	}
	.pencil path[pathLength] {
		stroke-dasharray: 1 1;
	}
	.glyph {
		stroke-width: 0.9;
		stroke-opacity: 0.7;
	}
	.half {
		stroke-width: 1;
		stroke-dasharray: 3 3;
	}
	.hatch {
		stroke-width: 0.7;
	}
	.pencil .fig {
		stroke-width: 1.15;
	}
	.t {
		font-family: var(--font);
		fill: var(--paper-ink);
		letter-spacing: 0;
	}
	.cap {
		font-size: 12px;
		font-weight: 500;
		fill: var(--paper-ink-2);
	}
	.region {
		font-size: 12.5px;
		font-weight: 500;
	}
	.src {
		font-size: 11px;
		fill: var(--paper-ink-3);
	}
</style>
