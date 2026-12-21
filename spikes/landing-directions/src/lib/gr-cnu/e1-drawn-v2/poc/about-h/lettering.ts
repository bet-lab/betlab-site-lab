// Figures lettered by hand on the tracing paper, the way a drafter writes them with a lettering guide: single
// strokes of one weight, upright, open curves. Each glyph is drawn in a box 12 units tall from its top left;
// `letter` sets a string of them at a height in the sheet's own units and returns one path per glyph, in the
// order the hand writes them, so the page can draw them stroke by stroke as it draws its other lines.

type Glyph = { w: number; d: string };

const G: Record<string, Glyph> = {
	'0': { w: 7.6, d: 'M3.8 0 C1.4 0 0 2.3 0 6 S1.4 12 3.8 12 S7.6 9.7 7.6 6 S6.2 0 3.8 0 Z' },
	'1': { w: 4.6, d: 'M0.4 2.6 L3.6 0 V12' },
	'2': { w: 7.4, d: 'M0.5 2.8 C1 1 2.3 0 3.9 0 C5.9 0 7.2 1.3 7.2 3.2 C7.2 4.9 6.2 6 4.5 7.3 L0.2 12 H7.4' },
	'3': { w: 7.4, d: 'M0.5 1.7 C1.3 0.6 2.5 0 3.8 0 C5.8 0 7 1.2 7 2.9 C7 4.6 5.6 5.7 3.6 5.7 C6 5.7 7.4 7 7.4 8.9 C7.4 10.8 5.9 12 3.7 12 C2.2 12 0.9 11.3 0.1 10.2' },
	'4': { w: 7.8, d: 'M5.8 12 V0 L0 8.4 H7.8' },
	'5': { w: 7.4, d: 'M6.9 0 H1.1 L0.5 5.3 C1.4 4.6 2.5 4.3 3.7 4.3 C5.9 4.3 7.4 5.9 7.4 8.1 C7.4 10.4 5.8 12 3.6 12 C2.1 12 0.9 11.3 0.1 10.2' },
	'6': { w: 7.4, d: 'M6.6 1.3 C5.9 0.4 4.9 0 3.9 0 C1.5 0 0 2.4 0 6.5 C0 10 1.5 12 3.8 12 C5.9 12 7.4 10.4 7.4 8.2 C7.4 6 5.9 4.5 3.8 4.5 C2.2 4.5 0.8 5.4 0.1 7' },
	'7': { w: 7.2, d: 'M0 0 H7.2 L2.6 12' },
	'8': { w: 7.4, d: 'M3.7 5.6 C1.9 5.6 0.6 4.5 0.6 2.8 C0.6 1.1 1.9 0 3.7 0 C5.5 0 6.8 1.1 6.8 2.8 C6.8 4.5 5.5 5.6 3.7 5.6 C1.5 5.6 0 6.9 0 8.8 C0 10.8 1.5 12 3.7 12 C5.9 12 7.4 10.8 7.4 8.8 C7.4 6.9 5.9 5.6 3.7 5.6 Z' },
	'9': { w: 7.4, d: 'M7.3 5 C6.6 6.6 5.2 7.5 3.6 7.5 C1.5 7.5 0 6 0 3.8 C0 1.6 1.5 0 3.7 0 C5.9 0 7.4 2 7.4 5.5 C7.4 9.6 5.9 12 3.6 12 C2.6 12 1.6 11.6 0.9 10.8' },
	'.': { w: 1.6, d: 'M0.8 11.2 a0.55 0.55 0 1 0 0.01 0' },
	'%': { w: 8.6, d: 'M7.9 0.2 L0.7 11.8 M2.1 0.3 C0.9 0.3 0.3 1.2 0.3 2.5 S0.9 4.7 2.1 4.7 S3.9 3.8 3.9 2.5 S3.3 0.3 2.1 0.3 Z M6.5 7.3 C5.3 7.3 4.7 8.2 4.7 9.5 S5.3 11.7 6.5 11.7 S8.3 10.8 8.3 9.5 S7.7 7.3 6.5 7.3 Z' }
};

/** Space between glyphs, in glyph units. */
const GAP = 2.2;

/** The width of a string lettered at height `h`. */
export function lettered(s: string, h: number) {
	const k = h / 12;
	let w = 0;
	for (const ch of s) w += ((G[ch]?.w ?? 6) + GAP) * k;
	return Math.max(0, w - GAP * k);
}

/**
 * A string lettered at height `h`, its top left at (x, y): one path for each glyph, as a transform and the
 * glyph's own path, so the stroke keeps one weight whatever the height (`vector-effect` does that).
 */
export function letter(s: string, x: number, y: number, h: number) {
	const k = h / 12;
	const out: { d: string; at: string }[] = [];
	let cx = x;
	for (const ch of s) {
		const g = G[ch];
		if (g) out.push({ d: g.d, at: `translate(${(cx).toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(4)})` });
		cx += ((g?.w ?? 6) + GAP) * k;
	}
	return out;
}
