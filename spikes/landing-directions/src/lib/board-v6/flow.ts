// Board v6: a study's scroll as ONE row of non-overlapping cells (one per element, plus empty
// cells), the elements that are always on screen (shown as chips beside the row), the element at
// a position, "pins" (a moment of a study, `<slug>@<pos>` / `<slug>@m<pos>` on a phone-width page)
// and the labels requests show for their targets. All positions are in reference units: screen
// heights of the 1440×900 window (390×844 on a phone layout) that element positions were read in.
import { parseTasteTarget, tasteHandle } from '../taste-refs/target.js';
import { boardElements, elementById, studyBySlug, type BoardEl } from '../board/studies.js';
import { refLength } from './lengths.js';

/** One cell of the row: an element's part of the scroll, or an empty stretch (`el` undefined). */
export type Cell = { el?: BoardEl; start: number; end: number; span?: [number, number] };

export type Flow = {
	/** Elements always on screen (no span, or a background covering most of the study). */
	chips: BoardEl[];
	cells: Cell[];
	/** Reference length of the study (screen heights). */
	length: number;
	/** Where to go for an element, in reference units (its `at`, or `phoneAt` on a phone). */
	at: Map<string, number>;
};

// A study's elements, for the project on screen (kept per list of elements, so a board of another
// project gets its own).
const byStudyOf = new WeakMap<BoardEl[], Map<string, BoardEl[]>>();
export function elementsOf(slug: string): BoardEl[] {
	let m = byStudyOf.get(boardElements);
	if (!m) {
		m = new Map();
		for (const e of boardElements) m.set(e.study, [...(m.get(e.study) ?? []), e]);
		byStudyOf.set(boardElements, m);
	}
	return m.get(slug) ?? [];
}

const MIN_CELL = 0.02;
const GAP = 0.05;

/**
 * Cut a study's scroll into cells in element order, never overlapping:
 * - an element with no span, or one whose span covers ≥ 60% of the study and holds two or more
 *   other elements (a background, like S1-2), is a chip instead of a cell;
 * - between neighbours i, j (by start, then number): apart → an empty cell between them (when the
 *   gap is under 0.05 screens, j's start is the boundary); partly overlapping → the middle of the
 *   overlap; j entirely inside i → j's start. Boundaries always increase (cells ≥ 0.02 long);
 *   what is left before the first and after the last element is empty.
 */
export function flowOf(slug: string, phone: boolean): Flow {
	const ref = refLength[slug];
	const items = elementsOf(slug).map((el) => {
		// On a phone-width page an element may sit elsewhere (`phoneAt`); its span moves with it,
		// unless the element gives its phone range itself (`phoneSpan`).
		const at = phone && el.phoneAt != null ? el.phoneAt : el.at;
		const shift = at - el.at;
		const span: [number, number] | undefined =
			phone && el.phoneSpan
				? el.phoneSpan
				: el.span
					? [Math.max(0, el.span[0] + shift), Math.max(0, el.span[1] + shift)]
					: undefined;
		return { el, at, span };
	});
	const furthest = Math.max(0.5, ...items.map((x) => x.span?.[1] ?? x.at));
	const length = Math.max(ref ? (phone ? ref.phone : ref.desk) : furthest, furthest);
	const at = new Map(items.map((x) => [x.el.id, x.at]));

	const isBackground = (x: (typeof items)[number]) => {
		if (!x.span) return false;
		const [s, e] = x.span;
		if (e - s < 0.6 * length) return false;
		const inside = items.filter((y) => y !== x && y.span && y.span[0] >= s && y.span[1] <= e).length;
		return inside >= 2;
	};
	const chips = items.filter((x) => !x.span || isBackground(x)).map((x) => x.el);
	const rest = items
		.filter((x) => x.span && !chips.includes(x.el))
		.sort((a, b) => a.span![0] - b.span![0] || a.el.n - b.el.n);

	const cells: Cell[] = [];
	if (!rest.length) return { chips, cells: [{ start: 0, end: length }], length, at };
	// The start of each element's cell, then the end of the last one.
	let prev = 0;
	const first = rest[0].span![0];
	if (first >= GAP) {
		cells.push({ start: 0, end: first });
		prev = first;
	}
	for (let i = 0; i < rest.length; i++) {
		const cur = rest[i];
		const next = rest[i + 1];
		const start = prev;
		let end: number;
		let gapCell: [number, number] | undefined;
		if (!next) end = cur.span![1];
		else {
			const ie = cur.span![1];
			const [js, je] = next.span!;
			if (js >= ie) {
				if (js - ie < GAP) end = js;
				else {
					end = ie;
					gapCell = [ie, js];
				}
			} else if (je > ie) end = (js + ie) / 2;
			else end = js;
		}
		end = Math.max(end, start + MIN_CELL);
		cells.push({ el: cur.el, start, end, span: cur.span });
		prev = end;
		if (gapCell) {
			const gs = prev;
			const ge = Math.max(gapCell[1], gs + MIN_CELL);
			cells.push({ start: gs, end: ge });
			prev = ge;
		}
	}
	const total = Math.max(length, prev);
	if (total - prev >= GAP) cells.push({ start: prev, end: total });
	else cells[cells.length - 1].end = total;
	return { chips, cells, length: total, at };
}

/**
 * Whether a study's page in this window is in its phone layout (read in phone positions): the study's
 * own test for its desktop layout when it gives one (`desktopWhen`), else a window under 700 px wide.
 */
export function phoneLayout(slug: string, w: Window) {
	const q = refLength[slug]?.desktopWhen;
	return q ? !w.matchMedia(q).matches : w.innerWidth < 700;
}

/**
 * A study that gives `desktopWhen` keeps its pins in desktop units, whichever layout they were made in:
 * which layout a page takes depends on more than the window's width there, so a pin opens on the same
 * scene in either layout (a request carries only the position).
 */
export const pinsInDesktopUnits = (slug: string) => !!refLength[slug]?.desktopWhen;

/**
 * A position carried from one layout's reference units to the other's. The two ends of each element's
 * cell meet their counterparts in the other layout, and so do the two ends of the study; between them the
 * position keeps its share of the stretch (inside a cell, or in the empty stretch between two cells).
 * A stretch that one layout has and the other lacks does not shrink to a point: between two cells its two
 * ends meet halfway, so each half goes with the cell beside it (as `currentAt` reads an empty cell); at
 * either end of the study it joins the cell beside it. Carried there and back, a position comes home.
 */
export function carryPos(slug: string, pos: number, fromPhone: boolean): number {
	const from = flowOf(slug, fromPhone);
	const to = flowOf(slug, !fromPhone);
	if (pos <= 0) return 0;
	if (pos >= from.length) return to.length;
	const eps = 1e-6;
	const end: [number, number] = [from.length, to.length];
	const matched: [number, number][] = [];
	for (const c of from.cells) {
		const d = c.el ? to.cells.find((x) => x.el?.id === c.el?.id) : undefined;
		if (!d) continue;
		for (const p of [
			[c.start, d.start],
			[c.end, d.end]
		] as [number, number][]) {
			const last = matched[matched.length - 1];
			// Cells the other layout puts in another order are left out: both sides stay in order.
			if (!last || (p[0] >= last[0] && p[1] >= last[1])) matched.push(p);
		}
	}
	const pts: [number, number][] = [[0, 0]];
	for (const p of [...matched, end]) {
		const n = pts.length - 1;
		const last = pts[n];
		const flatX = p[0] - last[0] < eps;
		const flatY = p[1] - last[1] < eps;
		if (!flatX && !flatY) pts.push(p);
		else if (p === end) {
			if (n > 0) pts[n] = p;
			else pts.push(p);
		} else if (n > 0 && !(flatX && flatY)) pts[n] = [(last[0] + p[0]) / 2, (last[1] + p[1]) / 2];
	}
	let k = 0;
	while (k + 1 < pts.length && pts[k + 1][0] <= pos) k++;
	const [x0, y0] = pts[k];
	const [x1, y1] = pts[Math.min(k + 1, pts.length - 1)];
	const y = x1 > x0 ? y0 + ((pos - x0) / (x1 - x0)) * (y1 - y0) : y0;
	return Math.min(to.length, Math.max(0, y));
}

/** The element at a position: the one whose cell holds it (in an empty cell, the nearer side). */
export function currentAt(flow: Flow, pos: number): BoardEl | undefined {
	const cells = flow.cells;
	if (!cells.length) return undefined;
	let i = cells.findIndex((c) => pos < c.end);
	if (i < 0) i = cells.length - 1;
	if (cells[i].el) return cells[i].el;
	let best: BoardEl | undefined;
	let d = Infinity;
	for (const c of cells) {
		if (!c.el) continue;
		const dd = pos < c.start ? c.start - pos : pos > c.end ? pos - c.end : 0;
		if (dd < d) {
			d = dd;
			best = c.el;
		}
	}
	return best;
}

/**
 * Reference ↔ page units. A study scrolls a different number of its own screens at each window
 * size (taller windows fit more, pinned scenes keep a pixel height), so a position is scaled by
 * reference length / page length. This is an approximation: a page that mixes pixel-high and
 * screen-high sections does not scale evenly, so a converted position can be off by a little.
 */
export const toRef = (pagePos: number, pageLen: number, refLen: number) =>
	pageLen < 0.05 ? pagePos : (pagePos * refLen) / pageLen;
export const fromRef = (refPos: number, pageLen: number, refLen: number) =>
	pageLen < 0.05 ? refPos : (refPos * pageLen) / refLen;

// --- Pins ---
export const PIN = /^([a-z0-9][a-z0-9-]{0,63})@(m?)(\d{1,3}(?:\.\d{1,2})?)$/;
export const pinId = (slug: string, pos: number, phone: boolean) =>
	`${slug}@${phone ? 'm' : ''}${(Math.round(pos * 100) / 100).toFixed(2)}`;
export function parsePin(id: string): { slug: string; pos: number; phone: boolean } | undefined {
	const m = PIN.exec(id);
	return m ? { slug: m[1], pos: Number(m[3]), phone: m[2] === 'm' } : undefined;
}

const studyShort = (slug: string) => studyBySlug.get(slug)?.label.replace(/\s+/g, '') ?? slug;

/** What a target is called on screen: "D3-2", "D3", "D3@1.12", "D3@m1.12", "스타일 site/hero". */
export function targetLabel(id: string): string {
	const e = elementById.get(id);
	if (e) return e.handle;
	const taste = parseTasteTarget(id);
	if (taste) return `스타일 ${tasteHandle(taste)}`;
	const p = parsePin(id);
	if (p) return `${studyShort(p.slug)}@${p.phone ? 'm' : ''}${p.pos.toFixed(2)}`;
	return studyShort(id);
}

export type Chip = { label: string; ids: string[]; kind: 'element' | 'study' | 'pin' | 'taste' | 'gone' };
/** Targets for display: consecutive elements of one study become one chip ("D3-1~3"). */
export function chipsOf(ids: string[]): Chip[] {
	const out: Chip[] = [];
	// Elements in board order first (so runs are found whatever order they were added in), then
	// studies and pins in the order given.
	const order = new Map(boardElements.map((e, i) => [e.id, i]));
	const els = ids.filter((id) => order.has(id)).sort((a, b) => order.get(a)! - order.get(b)!);
	for (const id of [...els, ...ids.filter((id) => !order.has(id))]) {
		const e = elementById.get(id);
		const last = out.at(-1);
		if (e && last?.kind === 'element') {
			const prev = elementById.get(last.ids.at(-1)!);
			if (prev && prev.study === e.study && e.n === prev.n + 1) {
				last.ids.push(id);
				const first = elementById.get(last.ids[0])!;
				last.label = `${first.handle}~${e.n}`;
				continue;
			}
		}
		// A target whose study is no longer on the board (removed) stays in the request as text.
		const pin = e ? null : parsePin(id);
		// A style canvas of the common library (whether it is still there is the library page's to say).
		const kind = e
			? 'element'
			: pin
				? studyBySlug.has(pin.slug)
					? 'pin'
					: 'gone'
				: parseTasteTarget(id)
					? 'taste'
					: studyBySlug.has(id)
						? 'study'
						: 'gone';
		out.push({ label: targetLabel(id), ids: [id], kind });
	}
	return out;
}
