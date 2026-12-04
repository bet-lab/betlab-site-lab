// Board v5: a study's scroll as segments (one per element), the element at a scroll position,
// "pins" (a moment of a study, `<slug>@<pos>` / `<slug>@m<pos>` on a phone-width page) and the
// labels requests show for their targets.
import { boardElements, elementById, studyBySlug, type BoardEl } from '../board/studies.js';

export type Seg = {
	el: BoardEl;
	start: number;
	end: number;
	/** A single moment (an element without a span): drawn as a tick. */
	point: boolean;
	/** The moment the element shows best, on this layout. */
	at: number;
	lane: number;
};

const byStudy = new Map<string, BoardEl[]>();
for (const e of boardElements) byStudy.set(e.study, [...(byStudy.get(e.study) ?? []), e]);
export const elementsOf = (slug: string) => byStudy.get(slug) ?? [];

/** Segments of a study's elements; overlapping spans go to further lanes (first free lane). */
export function segmentsOf(slug: string, phone: boolean): Seg[] {
	const segs: Seg[] = elementsOf(slug).map((el) => {
		// On a phone-width page an element may sit elsewhere (`phoneAt`): its span moves with it, so
		// the element keeps its band and its number instead of shrinking to a tick.
		const at = phone && el.phoneAt != null ? el.phoneAt : el.at;
		const shift = at - el.at;
		if (el.span) {
			const start = Math.max(0, el.span[0] + shift);
			return { el, start, end: Math.max(start, el.span[1] + shift), point: false, at, lane: 0 };
		}
		return { el, start: at, end: at, point: true, at, lane: 0 };
	});
	const ends: number[] = [];
	for (const s of [...segs].filter((x) => !x.point).sort((a, b) => a.start - b.start || b.end - a.end)) {
		let lane = ends.findIndex((end) => end <= s.start + 1e-6);
		if (lane < 0) lane = ends.length;
		ends[lane] = s.end;
		s.lane = lane;
	}
	return segs;
}

export const laneCount = (segs: Seg[]) => Math.max(1, ...segs.map((s) => s.lane + 1));

/** Scroll length of a study before the page tells us: the furthest span end or position. */
export const guessedMax = (segs: Seg[]) => Math.max(1, ...segs.map((s) => s.end)) + 0.5;

/** The element at a position: the narrowest span containing it, else the nearest moment. */
export function currentAt(segs: Seg[], pos: number): BoardEl | undefined {
	const inside = segs.filter((s) => !s.point && s.start <= pos && pos <= s.end);
	if (inside.length) return inside.sort((a, b) => a.end - a.start - (b.end - b.start))[0].el;
	let best: Seg | undefined;
	let d = Infinity;
	for (const s of segs) {
		const dd = Math.abs(s.at - pos);
		if (dd < d) {
			d = dd;
			best = s;
		}
	}
	return best?.el;
}

// --- Pins ---
export const PIN = /^([a-z0-9][a-z0-9-]{0,63})@(m?)(\d{1,3}(?:\.\d{1,2})?)$/;
export const pinId = (slug: string, pos: number, phone: boolean) =>
	`${slug}@${phone ? 'm' : ''}${(Math.round(pos * 100) / 100).toFixed(2)}`;
export function parsePin(id: string): { slug: string; pos: number; phone: boolean } | undefined {
	const m = PIN.exec(id);
	return m ? { slug: m[1], pos: Number(m[3]), phone: m[2] === 'm' } : undefined;
}

const studyShort = (slug: string) => studyBySlug.get(slug)?.label.replace(/\s+/g, '') ?? slug;

/** What a target is called on screen: "D3-2", "D3", "D3@1.12", "D3@m1.12". */
export function targetLabel(id: string): string {
	const e = elementById.get(id);
	if (e) return e.handle;
	const p = parsePin(id);
	if (p) return `${studyShort(p.slug)}@${p.phone ? 'm' : ''}${p.pos.toFixed(2)}`;
	return studyShort(id);
}

export type Chip = { label: string; ids: string[]; kind: 'element' | 'study' | 'pin' | 'gone' };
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
		const kind = e ? 'element' : pin ? (studyBySlug.has(pin.slug) ? 'pin' : 'gone') : studyBySlug.has(id) ? 'study' : 'gone';
		out.push({ label: targetLabel(id), ids: [id], kind });
	}
	return out;
}
