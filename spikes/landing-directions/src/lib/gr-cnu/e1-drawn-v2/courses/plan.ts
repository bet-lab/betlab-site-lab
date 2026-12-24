// The sheet on the desk: the section of the model beside it, drawn in four goes, one for each stage of the courses. What
// one go puts on the paper is what the model then gets. Measures are the building's own, in metres: `y` from the front
// into the building (the yard lies before it, below 0) and `z` up from the ground floor's level less 0.45.
import { line, run, type Pt } from '../about/pencil.js';
import { add, all, count, thin, type Plan, type Stroke } from '../walk/hand.js';
import { onSheet, type Paper } from './space.js';

/** The strokes are kept in quarters of a unit: a small drawing, and the pencil counts in tenths. */
export const FINE = 4;

/** The floors of the two storeys, and what stands over each: the window's sill and head, the ceiling. */
const FLOORS = [0.45, 3.95];
const [SILL, HEAD, CEILING] = [0.35, 2.45, 2.6];
/** The ground. */
const EARTH = -0.28;

export function planOf(paper: Paper): [Plan, Plan, Plan, Plan] {
	const sheet = onSheet(paper.corners);
	/** A point of the section on the paper: the back of the building to the left. */
	const at = (y: number, z: number): Pt => {
		const [px, py] = sheet(0.5 - (y - paper.middle[0]) / paper.scale / paper.size[0], 0.5 - (z - paper.middle[1]) / paper.scale / paper.size[1]);
		return [px * FINE, py * FINE];
	};
	/** A straight stroke, run past both ends by `over`, as against a set square. */
	const go = (y0: number, z0: number, y1: number, z1: number, over = 0.07) => {
		const l = Math.hypot(y1 - y0, z1 - z0) || 1;
		const [a, b] = [((y1 - y0) / l) * over, ((z1 - z0) / l) * over];
		return line(at(y0 - a, z0 - b), at(y1 + a, z1 + b));
	};
	const level = (z: number, y0: number, y1: number, over?: number) => go(y0, z, y1, z, over);
	const stand = (y: number, z0: number, z1: number, over?: number) => go(y, z0, y, z1, over);
	const path = (...pts: Pt[]) => run(pts.map(([y, z]) => at(y, z)));
	const box = (y0: number, z0: number, y1: number, z1: number) => run([at(y0, z0), at(y1, z0), at(y1, z1), at(y0, z1)], true);
	const round = (y: number, z: number, r: number, n = 14) => run(count(n, (i) => (i / n) * Math.PI * 2).map((a) => at(y + Math.cos(a) * r, z + Math.sin(a) * r)), true);
	/** Insulation, as a section hatches it: to and fro between two faces. */
	const wool = (y0: number, z0: number, y1: number, z1: number, wide: number, step = 0.17) => {
		const l = Math.hypot(y1 - y0, z1 - z0);
		const n = Math.max(2, Math.round(l / step));
		const [ny, nz] = [((z0 - z1) / l) * (wide / 2), ((y1 - y0) / l) * (wide / 2)];
		return path(...Array.from({ length: n + 1 }, (_, i): Pt => [y0 + ((y1 - y0) * i) / n + (i % 2 ? ny : -ny), z0 + ((z1 - z0) * i) / n + (i % 2 ? nz : -nz)]));
	};
	const floors = (f: (z: number) => string | string[]) => FLOORS.flatMap(f);

	// ── the building itself: ground, walls, floors, roof; its windows, and the sun through them ──────────
	/** The front wall between the windows, from below: the foot, the middle and the head. */
	const piers = [[-0.07, FLOORS[0] + SILL], [FLOORS[0] + HEAD, FLOORS[1] + SILL], [FLOORS[1] + HEAD, 8.17]];
	/** How far the lamp's light falls to a metre into the room: less on the upper floor, which is nearer to it. */
	const fall = (f: number) => (f > 2 ? 0.42 : 0.743);
	const walls: Stroke[] = [
		add(level(EARTH, 10.9, 7.9), level(EARTH, -0.3, -5.8)),
		thin(count(20, (i) => 10.7 - i * 0.86).map((y) => go(y, EARTH - 0.05, y + 0.2, EARTH - 0.3, 0))),
		add(level(0.45, 7.4, 0.2), level(-0.09, 7.85, -0.25)),
		add(stand(7.85, -0.09, 8.2), stand(7.6, -0.09, 8.17)),
		add(floors((f) => stand(7.4, f, f + 3.16, 0))),
		add(piers.flatMap(([a, b]) => [stand(-0.25, a, b), stand(0.2, Math.max(a, 0.45), b, 0)])),
		add(level(FLOORS[1], 7.4, 0.2, 0), level(FLOORS[1] - 0.34, 7.4, 0.2, 0)),
		add(level(7.11, 7.4, 0.2, 0), level(7.6, 7.4, 0.2, 0)),
		add(level(8.23, 7.9, 7.34, 0), level(8.23, 0.26, -0.3, 0), stand(7.36, 7.6, 8.2, 0), stand(0.2, 7.6, 8.2, 0)),
		thin(wool(7.725, 0, 7.725, 8.1, 0.2), wool(7.3, 7.45, 0.3, 7.45, 0.2), wool(7.6, 0, 0.1, 0, 0.15)),
		thin(piers.map(([a, b]) => wool(-0.12, a + 0.05, -0.12, b - 0.05, 0.19)), piers.map(([a, b]) => stand(0, a, b, 0))),
		add(floors((f) => [level(f + SILL, -0.32, 0.24, 0), level(f + HEAD, -0.25, 0.2, 0), stand(-0.16, f + SILL, f + HEAD, 0)])),
		thin(floors((f) => stand(-0.07, f + SILL, f + HEAD, 0))),
		thin(floors((f) => path([5.3, f], [5.3, f + 2.1], [4.4, f + 2.1], [4.4, f]))),
		thin(floors((f) => [path([-1.2, f + HEAD + 1.3 * fall(f)], [HEAD / fall(f), f]), path([-1.2, f + SILL + 1.3 * fall(f)], [SILL / fall(f), f])]))
	];

	// ── round it: the timber gallery on the yard, the grass and its fence, a tree, the house next door ───────────
	const yard: Stroke[] = [
		add(floors((f) => box(-0.27, f - 0.16, -1.86, f - 0.02))),
		add(stand(-1.7, -0.28, 7.05), stand(-1.86, -0.28, 7.05)),
		add(box(-0.27, 7.2, -2.1, 7.36)),
		add(level(5.02, -0.27, -1.86, 0)),
		thin(count(10, (i) => -0.4 - i * 0.145).map((y) => stand(y, 3.95, 5.02, 0))),
		add(box(-5.55, -0.5, -5.8, 0.35), stand(-5.68, 0.35, 1.12, 0)),
		thin(stand(-5.45, 0.35, 1.25, 0), stand(-5.9, 0.35, 1.25, 0), level(1.25, -5.45, -5.9, 0)),
		thin([...count(21, (i) => -2.05 - i * 0.165), ...count(15, (i) => 7.98 + i * 0.18)].map((y, i) => go(y, EARTH, y + (i % 3 ? 0.05 : -0.05), EARTH + 0.13 + (i % 4) * 0.035, 0))),
		add(path([10.4, EARTH], [10.4, 2.5], [11.8, 3.9], [13.2, 2.5])),
		thin(stand(-4.2, EARTH, 2.1, 0), path([-4.2, 1.2], [-3.75, 2.2], [-3.6, 3.1]), path([-4.2, 1.5], [-4.75, 2.4], [-4.9, 3.2])),
		thin(path([-4.2, 2.1], [-4.1, 3.7]), path([-3.9, 1.85], [-3.35, 2.5]), path([-4.5, 2], [-5.15, 2.5]), path([-4.14, 2.9], [-4.45, 3.5]), path([-3.68, 2.6], [-3.3, 3.2]))
	];

	// ── in it and on it: ducts over the ceilings, warm water under the floors, the panels and the heat pump ─────────
	const unit = (f: number) => f + CEILING + 0.27;
	const systems: Stroke[] = [
		add(floors((f) => [level(f + CEILING, 7.4, 5.4, 0), level(f + CEILING, 5.3, 2.2, 0), level(f + CEILING, 2.1, 0.2, 0)])),
		add(floors((f) => box(2.95, unit(f) - 0.17, 4.45, unit(f) + 0.17))),
		add(floors((f) => [round(1.35, unit(f), 0.2), round(5.95, unit(f), 0.2)])),
		thin(floors((f) => [0.08, -0.08].flatMap((v) => [level(unit(f) + v, 2.95, 1.55, 0), level(unit(f) + v, 5.75, 4.45, 0)]))),
		thin(floors((f) => count(24, (i) => 0.42 + i * 0.3).map((y) => round(y, f - 0.1, 0.045, 5)))),
		add([1.7, 4].flatMap((y) => [go(y - 0.81, 7.79, y + 0.81, 8.31, 0.03), go(y - 0.79, 7.71, y + 0.83, 8.23, 0.03)])),
		thin([1.7, 4].flatMap((y) => [stand(y + 0.66, 7.6, 8.2, 0), stand(y - 0.6, 7.6, 7.78, 0)])),
		add(path([4.9, 7.62], [4.9, 8.95], [1.45, 8.95], [1.45, 8.06])),
		thin(count(7, (i) => 8.79 - i * 0.17).map((z) => level(z, 4.9, z < 8 ? 1.75 : 1.45, 0)))
	];

	// ── lived in: people, tables and shelves, the playhouse in the yard ───────────────────
	/** One of the model's card figures. */
	const person = (y: number, z: number, h: number) =>
		all(round(y, z + h - 0.13, 0.13, 10), path([y - 0.2, z + h - 0.3], [y + 0.2, z + h - 0.3], [y + 0.2, z + 0.78], [y + 0.12, z + 0.78], [y + 0.12, z], [y - 0.12, z], [y - 0.12, z + 0.78], [y - 0.2, z + 0.78], [y - 0.2, z + h - 0.3]));
	const life: Stroke[] = [
		add(person(5.2, FLOORS[1], 1.62)),
		add(person(2.1, FLOORS[1], 1.7)),
		add(person(5, FLOORS[0], 1.68)),
		add(person(2.6, FLOORS[0], 1.6)),
		add(floors((f) => [level(f + 0.48, 3, 4, 0.03), stand(3.08, f, f + 0.46, 0), stand(3.92, f, f + 0.46, 0)])),
		thin(floors((f) => [path([7.35, f + 0.8], [6.98, f + 0.8], [6.98, f]), level(f + 0.42, 7.35, 6.98, 0)])),
		thin(floors((f) => [path([0.9, f], [0.9, f + 0.8], [3.2, f + 0.8], [3.2, f]), level(f + 0.42, 0.9, 3.2, 0), stand(1.66, f, f + 0.8, 0), stand(2.42, f, f + 0.8, 0)])),
		add(stand(-3.66, EARTH, 1.7, 0), stand(-4.84, EARTH, 1.7, 0), level(0.6, -3.66, -4.84, 0.03)),
		add(path([-3.3, 1.75], [-4.25, 2.42], [-5.2, 1.75])),
		thin(level(1.12, -3.66, -4.84, 0), count(6, (i) => -3.83 - i * 0.17).map((y) => stand(y, 0.6, 1.12, 0)))
	];
	const drawn = (strokes: Stroke[]): Plan => ({ gone: [], new: strokes });
	return [drawn(walls), drawn(yard), drawn(systems), drawn(life)];
}
