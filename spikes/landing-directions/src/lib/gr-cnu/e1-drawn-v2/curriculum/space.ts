// One old kindergarten seen from across the street, 1600 × 1200 units, and the same frame after the work. The camera stands
// before it (the stage's own style sheet says where: the page's first view, and its last); then two of them do, each with
// the whole of the building in its own half of the stage, side by side or, on an upright one, one above the other.
import type { Cam, Rect } from '../walk/cam.js';

/** The photograph's files: one for every screen, and one for an upright phone. */
export type Cut = 'd' | 'p';
/** What of the frame a file shows. The sky is carried on upwards, for a stage higher than the photograph. */
export const LIES: Record<Cut, Rect> = { d: { x: 0, y: -460, w: 1600, h: 1660 }, p: { x: 300, y: -760, w: 1120, h: 1960 } };
/** The street after the work, in a file of its own, for the page to go on down (Along.svelte). */
export const STREET: Record<Cut, Rect> = { d: { x: 0, y: 900, w: 1600, h: 300 }, p: { x: 300, y: 1080, w: 1120, h: 120 } };

/** The left end of the wall, and how far it is from there to the foot of the outside stair. */
const LEFT = 454;
const WIDE = 810;
/** A little past the stair: as much of the frame as the left half of a very wide stage shows. */
const PART = 1320;
/** The highest thing on the roof; past the wall along the street; the kerb; as far down as is worth seeing with words over the roof; the frame's foot. */
const TOP = 446;
const YARD = 960;
const KERB = 1042;
const ROAD = 1090;
const FOOT = 1200;

/**
 * How the two stand, and where the words about each are. Under the page's title, side by side: on the street before the
 * building, in a row, or in the sky over it, a list. Where there is no room for that under the title, once it has gone:
 * side by side on a low stage; one above the other on an upright one, and on a phone.
 */
export type Form = 'street' | 'sky' | 'low' | 'tall' | 'phone';
export const upright = (form: Form) => form === 'tall' || form === 'phone';
/** The title has to go first: until then it is the one building that has its paper. */
export const tight = (form: Form) => form === 'low' || upright(form);
export const cutOf = (form: Form): Cut => (form === 'phone' ? 'p' : 'd');

/** What the stage's style sheet and the words on it have settled. */
export type Room = {
	w: number;
	h: number;
	/** The page's margin at the sides, and half the gutter between the two. */
	side: number;
	gutter: number;
	/** As far down as the title reaches. */
	clear: number;
};

/** The room over the words at the edge of a sheet, and between them and the highest thing on the roof. */
const EDGE = 18;
const GAP = 16;
/** About how high the words are as a list. */
const LIST = 92;

const column = (r: Room) => r.w / 2 - r.side - r.gutter;
/** How large the building can be, in px to a unit: for the width of its half of the stage; with the words on the street; with them over the roof. */
const broad = (r: Room) => Math.max(column(r) / WIDE, r.w / 2 / PART);
const under = (r: Room, clear = r.clear) => (r.h - clear) / (FOOT - TOP);
const over = (r: Room, words: number, clear = r.clear) => (r.h - clear - words - GAP) / (ROAD - TOP);

export function formOf(r: Room): Form {
	if (r.w / Math.max(1, r.h) < 0.9) return r.w < 600 ? 'phone' : 'tall';
	if (column(r) >= 530 && Math.min(broad(r), under(r)) * (FOOT - KERB) >= 84) return 'street';
	return over(r, LIST) >= 0.8 * broad(r) ? 'sky' : 'low';
}

/** One of the two: its camera (in the stage's own px, not its half's) and where the words about it begin. */
export type Pane = { cam: Cam; x: number; y: number };
/** The two, and the line between them: across the stage at this x, or on an upright one at this y. */
export type Pair = { panes: [Pane, Pane]; seam: number };

/** Where the two stand, with words `words` px high about each. */
export function pairOf(form: Form, r: Room, words: number): Pair {
	const { w, h, side, gutter } = r;
	const lies = LIES[cutOf(form)];
	if (upright(form)) {
		const seam = h / 2;
		const roof = EDGE + words + GAP;
		// no smaller than fills the stage from side to side
		const k = Math.max(w / lies.w, Math.min((w - 2 * side) / WIDE, (seam - roof) / (YARD - TOP)));
		const x = Math.min(lies.x + lies.w - w / k, Math.max(lies.x, LEFT + WIDE / 2 - w / k / 2));
		// the roof under the words; lower where there is more room than the street has
		const pane = (begin: number): Pane => ({ cam: { k, x, y: Math.min(TOP - (begin + roof) / k, FOOT - (begin + seam) / k) }, x: side, y: begin + EDGE });
		return { panes: [pane(0), pane(seam)], seam };
	}
	const street = form === 'street';
	const most = street ? under(r) : over(r, words, form === 'low' ? EDGE : r.clear);
	const k = Math.max(w / 2 / lies.w, Math.min(broad(r), most));
	const y = (street ? FOOT : ROAD) - h / k;
	const seam = w / 2;
	/** The wall begins at this margin of its half, or as near to it as the frame fills the half: on a very wide stage it ends sooner. */
	const pane = (from: number, margin: number): Pane => {
		const x = from + Math.max(Math.min(margin, LEFT * k), seam - (lies.w - LEFT) * k);
		return { cam: { k, x: LEFT - x / k, y }, x, y: street ? (KERB - y) * k + 12 : (TOP - y) * k - GAP - words };
	};
	return { panes: [pane(0, side), pane(seam, gutter)], seam };
}
