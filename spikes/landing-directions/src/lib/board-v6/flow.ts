// Board v6: a study's scroll as ONE row of non-overlapping cells (one per element, plus empty
// cells), the elements that are always on screen (shown as chips beside the row), the element at
// a position, "pins" (a moment of a study, `<slug>@<pos>` / `<slug>@m<pos>` on a phone-width page)
// and the labels requests show for their targets. All positions are in reference units: screen
// heights of the 1440×900 window (390×844 on a phone layout) that element positions were read in.
import { parseTasteTarget, tasteHandle } from '../taste-refs/target.js';
import { madeFrom } from '../board/lineage.js';
import { boardElements, elementById, studies, studyBySlug, type BoardEl } from '../board/studies.js';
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
	// Own entries only: a slug like "constructor" must not find the object's prototype.
	const ref = Object.hasOwn(refLength, slug) ? refLength[slug] : undefined;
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

/** A study's own test for its desktop layout (`desktopWhen`), or that of the study it was made from. */
function desktopWhen(slug: string): string | undefined {
	const own = Object.hasOwn(refLength, slug) ? refLength[slug].desktopWhen : undefined;
	const from = madeFrom(studies, slug)?.slug;
	return own ?? (from && desktopWhen(from));
}

/**
 * Whether a study's page in this window is in its phone layout (read in phone positions): by its own
 * test for its desktop layout when it has one, else in a window under 700 px wide.
 */
export function phoneLayout(slug: string, w: Window) {
	const q = desktopWhen(slug);
	return q ? !w.matchMedia(q).matches : w.innerWidth < 700;
}

/**
 * A study with a test of its own writes its pins in desktop units, whichever layout they were made in
 * (which layout its page takes depends on more than the window's width, so "@m" would say little); other
 * studies write a pin made on a phone-width page as "@m" in phone units. Either way `parsePin` gives the
 * position to open in desktop units.
 */
export const pinsInDesktopUnits = (slug: string) => !!desktopWhen(slug);

/**
 * Each element's stretch of a flow: its cell and the nearer half of the empty stretch on either side (the
 * first and last also reach the study's ends) — where `currentAt` reads that element. Only elements in
 * `ids` count; the stretches follow one another and cover the study.
 */
function stretches(flow: Flow, ids: Set<string>) {
	const cells = flow.cells.filter((c) => c.el && ids.has(c.el.id));
	return new Map(
		cells.map((c, i) => {
			const prev = cells[i - 1];
			const next = cells[i + 1];
			const a = prev ? (prev.end + c.start) / 2 : 0;
			const b = next ? (c.end + next.start) / 2 : flow.length;
			return [c.el!.id, { a, b, start: c.start, end: c.end }];
		})
	);
}

/**
 * A position carried from one layout's reference units to the other's: to the same element's stretch
 * (its cell and the nearer halves of the empty stretches beside it), whatever order the other layout
 * puts the elements in. The element is the one the bar marks there (`currentAt`, ties included). Inside
 * the stretch the cell's ends meet their counterparts where both layouts have room on that side; an empty
 * half that one layout lacks goes in with the cell. The result stays just inside the stretch, so the other
 * layout reads the same element; carried there and back, a position comes home (to well under a pixel).
 */
export function carryPos(slug: string, pos: number, fromPhone: boolean): number {
	const from = flowOf(slug, fromPhone);
	const to = flowOf(slug, !fromPhone);
	if (pos <= 0) return 0;
	if (pos >= from.length) return to.length;
	const inTo = new Set(to.cells.flatMap((c) => (c.el ? [c.el.id] : [])));
	const ids = new Set(from.cells.flatMap((c) => (c.el && inTo.has(c.el.id) ? [c.el.id] : [])));
	const src = stretches(from, ids);
	const dst = stretches(to, ids);
	const here = currentAt(from, pos)?.id;
	const id = here && src.has(here) ? here : [...src].find(([, s]) => pos < s.b)?.[0];
	// No element in both layouts: the same share of the study.
	if (id == null) return (pos * to.length) / from.length;
	const s = src.get(id)!;
	const d = dst.get(id)!;
	const eps = 1e-6;
	const pts: [number, number][] = [[s.a, d.a]];
	if (s.start - s.a > eps && d.start - d.a > eps) pts.push([s.start, d.start]);
	if (s.b - s.end > eps && d.b - d.end > eps) pts.push([s.end, d.end]);
	pts.push([s.b, d.b]);
	const x = Math.min(s.b, Math.max(s.a, pos));
	let k = 0;
	while (k + 2 < pts.length && pts[k + 1][0] <= x) k++;
	const [x0, y0] = pts[k];
	const [x1, y1] = pts[k + 1];
	const y = x1 > x0 ? y0 + ((x - x0) / (x1 - x0)) * (y1 - y0) : y0;
	// A stretch's ends are shared with its neighbours: keep off them.
	const inset = Math.min(1e-5, (d.b - d.a) / 4);
	return Math.min(d.b - inset, Math.max(d.a + inset, y));
}

/**
 * A position rounded to two decimals, as a pin writes it, without leaving the element the bar marks there:
 * the nearest hundredth that stays (a stretch is wider than one step, so one of the two around it does).
 */
export function roundInPlace(flow: Flow, pos: number): number {
	const el = currentAt(flow, pos)?.id;
	// The nearest hundredth and the ones beside it (so two distinct values bracket the position whatever
	// the floating-point product says), nearest first.
	const n = Math.round(pos * 100);
	const near = [n, n - 1, n + 1]
		.filter((k) => k >= 0)
		.map((k) => k / 100)
		.sort((a, b) => Math.abs(a - pos) - Math.abs(b - pos));
	return near.find((v) => currentAt(flow, v)?.id === el) ?? near[0];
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
/** A pin's id: the position in the units of the layout it is written in ("@m": phone), rounded in place. */
export const pinId = (slug: string, pos: number, phone: boolean) =>
	`${slug}@${phone ? 'm' : ''}${roundInPlace(flowOf(slug, phone), pos).toFixed(2)}`;
/**
 * A pin read: `raw` is the position as written (phone units for "@m"), `pos` the position to open it at,
 * in desktop units for every pin (a phone pin carried with `carryPos`). Whoever opens a pin passes only
 * `pos`, and the viewer carries it to the layout on screen, so a pin opens on the scene it was made on
 * in either layout.
 */
export function parsePin(
	id: string
): { slug: string; pos: number; raw: number; phone: boolean } | undefined {
	const m = PIN.exec(id);
	if (!m) return undefined;
	const slug = m[1];
	const raw = Number(m[3]);
	const phone = m[2] === 'm';
	return {
		slug,
		raw,
		phone,
		// Worked out only when read (labels need only `raw`).
		get pos() {
			return phone ? carryPos(slug, raw, true) : raw;
		}
	};
}

const studyShort = (slug: string) => studyBySlug.get(slug)?.label.replace(/\s+/g, '') ?? slug;

/** What a target is called on screen: "D3-2", "D3", "D3@1.12", "D3@m1.12", "스타일 site/hero". */
export function targetLabel(id: string): string {
	const e = elementById.get(id);
	if (e) return e.handle;
	const taste = parseTasteTarget(id);
	if (taste) return `스타일 ${tasteHandle(taste)}`;
	const p = parsePin(id);
	if (p) return `${studyShort(p.slug)}@${p.phone ? 'm' : ''}${p.raw.toFixed(2)}`;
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
