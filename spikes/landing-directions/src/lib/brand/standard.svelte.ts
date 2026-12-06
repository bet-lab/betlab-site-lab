// How the lab's wordmark is set on these pages: the heights it is set at, and the stroke weight
// that goes with each height. A wordmark keeps one design, but the same stroke reads heavier as it
// grows and thinner as it shrinks, so the weight follows the size a little — the way the brand's
// small cut already opens the gaps between letters at small sizes.
import { wordmark as w } from './wordmark.js';

/**
 * The standard heights, px: the height of the b. In CSS they are `var(--wordmark-…)` on the
 * wordmark itself, so a place sets `height: var(--wordmark-l)` and nothing else.
 */
export const sizes = { xs: 12, s: 16, m: 20, l: 24, xl: 36, '2xl': 48, '3xl': 72, '4xl': 96 } as const;
export type Size = keyof typeof sizes;

type Curve = readonly (readonly [number, number])[];

/** [height in px, stroke weight S]: linear between rows, the end rows beyond them. */
export const curves = {
	/** The logo file's weight at every size. */
	flat: [[24, w.weight]],
	/** Lighter as it grows past the header sizes. */
	a: [
		[24, 54],
		[36, 52],
		[48, 50],
		[72, 48],
		[96, 46]
	],
	/** The same, and a little heavier as it shrinks below them. */
	b: [
		[12, 58],
		[16, 57],
		[20, 55.5],
		[24, 54],
		[36, 52],
		[48, 50],
		[72, 48],
		[96, 46]
	]
} as const satisfies Record<string, Curve>;
export type Scheme = keyof typeof curves;

/** The curve in use. One is the standard; the others are here while the standard is being chosen. */
export const scheme: { id: Scheme } = $state({ id: 'b' });

const along = (rows: Curve, h: number) => {
	if (h <= rows[0][0]) return rows[0][1];
	for (let i = 1; i < rows.length; i++) {
		const [h0, v0] = rows[i - 1];
		const [h1, v1] = rows[i];
		if (h <= h1) return v0 + ((v1 - v0) * (h - h0)) / (h1 - h0);
	}
	return rows[rows.length - 1][1];
};

/** The stroke weight (S) for a wordmark shown `h` px tall. */
export const weightAt = (h: number, id: Scheme = scheme.id) => along(curves[id], h);

/** What every gap between letters gains at `h` px, in the units of the outlines (the small cut). */
export const gapAt = (h: number) => along(w.smallCut, h);

/**
 * While the standard is being chosen: `?wm=flat|a|b` picks the curve, and with it in the address
 * the keys 1, 2, 3 switch between them in place. Returns what undoes it.
 */
export function tryScheme(): () => void {
	const ids = Object.keys(curves) as Scheme[];
	const asked = new URLSearchParams(location.search).get('wm') as Scheme | null;
	if (!asked || !ids.includes(asked)) return () => {};
	scheme.id = asked;
	const onKey = (e: KeyboardEvent) => {
		const next = ids[Number(e.key) - 1];
		if (!next || e.metaKey || e.ctrlKey || e.altKey) return;
		if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]')) return;
		scheme.id = next;
		const url = new URL(location.href);
		url.searchParams.set('wm', next);
		history.replaceState(history.state, '', url);
	};
	addEventListener('keydown', onKey);
	return () => removeEventListener('keydown', onKey);
}
