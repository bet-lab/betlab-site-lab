// A chart that stands beside words — the landing's first place, and the head of that area's page — keeps clear
// of their lines and stays whole in the window. Both share these sums: how far the view then moves sideways,
// comes down, or draws back further.
import { frameOf } from './engine.js';
import type { Rect } from './gl.js';
import type { Kind, Place, Plate, Pose } from './places.js';

/** how far (px) the chart keeps from the words: beside a line, and over and under it */
export const CLEAR: [number, number] = [24, 16];
/** how far (px) the chart's dots reach past the lines through their middles (chartLeft), which these sums follow:
 *  about the radius of the past's dots and their soft edge, where they come nearest the words (a little more
 *  would bring the chart down under the words on windows where it passes over them, 1366×768 for one, and its
 *  dots there stand more than 16 px from them) */
export const REACH = 2.5;
/** the chart's far end stays within this share of the window's width */
const IN = 0.985;

/** a chart's left edge on its plate (work.ts `chartLeft`), and the v of its foot */
export type Chart = { left: (v0: number, v1: number) => number; base: number };

/** The words as they are laid out, a box for each line of each of their texts (px from `o`'s corner). */
export function linesOf(el: HTMLElement, o: DOMRect): Rect[] {
	const out: Rect[] = [];
	const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
	const range = document.createRange();
	for (let n = walk.nextNode(); n; n = walk.nextNode()) {
		if (!n.textContent?.trim()) continue;
		range.selectNodeContents(n);
		for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1) out.push({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height });
	}
	return out;
}

/**
 * A view of a place whose chart stands beside words, settled in a window (`full`). `lines`: the words' line boxes
 * where they rest; `head`: px the head line takes at the top of the window; `follow`: px the view may move left
 * and right (a still that has to follow it bounds that; Infinity where none has to).
 *
 * The view first moves sideways (`nudge`, px): right where the chart comes over the words — no further than its
 * far end stays in and the photograph still reaches the left edge — or, where its far end is out (a window
 * narrower than the pose's own draw-back reaches), left as far as brings it in, while the photograph still
 * reaches the right edge. Where that is not enough, it comes down (`drop`, px, in steps of 2) by the least that
 * clears the words, else by what comes closest, as far as the chart's foot stays 24 px above the bottom. Where
 * the chart is then still over the words, its top under the head line, or its far end out, the picture draws back
 * further about the chart's upper left corner (`back`, from 1.00 in steps of 0.01 down to 0.60) by the least that
 * lets it stand between the head line and 24 px above the bottom, keep clear of the words and keep its far end
 * in, moving down and sideways as far as that needs — right to clear the words, past what `follow` allows (`far`:
 * a still then moves and draws back with the dots), or left where its far end is out at that size, the words leave
 * room for that and `follow` allows it (a still whose crop has brought the far end in already cannot follow a move
 * left). Where no such step is found, the view keeps what the steps before gave.
 *
 * Also returns the sums it uses, for the words' timing on the stage: `photo` (the plate's rect in a view) and
 * `gap` (in a view, the least distance from a line's end to the chart's dots beside it — `low`: px the lines may stand
 * below where they rest; `bx`, `by`: px any point of the chart may be, sideways and up or down, from where the
 * view puts it).
 */
export function clearing(def: Place, plate: Plate, kind: Kind, full: Rect, pose: Pose, chart: Chart, lines: Rect[], head: number, follow: [number, number]) {
	const photo = (p: Pose) => frameOf(def, plate, kind, full, p).photo;
	const gap = (p: Pose, low = 0, bx = 0, by = 0) => {
		const f = photo(p);
		let g = Infinity;
		for (const l of lines) {
			const u = chart.left((l.y - CLEAR[1] - by - REACH - f.y) / f.h, (l.y + l.h + low + CLEAR[1] + by + REACH - f.y) / f.h);
			if (u < Infinity) g = Math.min(g, f.x + u * f.w - bx - REACH - l.x - l.w);
		}
		return g;
	};
	const endOf = (q: Rect) => q.x + (pose.keep?.[1] ?? 1) * q.w;
	const topOf = (q: Rect) => q.y + (pose.keep?.[2] ?? 0) * q.h;
	const f = photo(pose), room = full.w * IN - endOf(f);
	// (half a px either way is the draw-back's own fit, which puts the far end right at the edge)
	let nudge = room < -0.5 ? Math.max(room, full.w - (f.x + f.w), -follow[0]) : Math.max(0, Math.min(CLEAR[0] - gap(pose), room, -f.x, follow[1]));
	const most = full.h - CLEAR[0] - (f.y + chart.base * f.h);
	let drop = 0, best = -Infinity;
	for (let d = 0; d <= most; d += 2) {
		const g = gap({ ...pose, nudge, drop: d });
		if (g > best) [best, drop] = [g, d];
		if (g >= CLEAR[0]) break;
	}
	let back = 1, far = false;
	const now = photo({ ...pose, nudge, drop });
	if (best < CLEAR[0] || topOf(now) < head || endOf(now) > full.w * IN + 0.5) {
		search: for (let b = 100; b >= 60; b--) {
			const q = photo({ ...pose, back: b / 100 });
			const lo = Math.max(0, Math.ceil(head - topOf(q)));
			const hi = full.h - CLEAR[0] - (q.y + chart.base * q.h);
			const space = full.w * IN - endOf(q);
			// a scale whose far end is out by more than the view may move left has no place (no move fits)
			if (space < -follow[0]) continue;
			for (let d = lo; d <= hi; d += 2) {
				// the least move that clears the words (right), or brings the far end in (left, as far as `follow`
				// allows) — which only does where the words are far enough to its left
				const least = Math.max(CLEAR[0] - gap({ ...pose, back: b / 100, drop: d }), -follow[0]);
				let n = Math.max(least, Math.min(0, space));
				if (n <= space) {
					// and, where moves that keep all that also keep the drawn-back picture over both edges of the
					// window, the nearest of those (a bare strip would stay beside the dots)
					const c0 = Math.max(least, full.w - (q.x + q.w)), c1 = Math.min(space, -q.x);
					if (c0 <= c1) n = Math.min(c1, Math.max(c0, n));
					[back, nudge, drop, far] = [b / 100, n, d, true];
					break search;
				}
			}
		}
	}
	return { photo, gap, back, nudge, drop, far };
}
