// The bundle below the stage, where the page scrolls freely. Its places are read from the page:
// the stem runs down the left margin and its strands leave one group at a time to become the
// rules between the rows of the list; gathered again on the right, they part into five and each
// part takes its research area's shape in that area's door; then all return along the rule over
// the footer.
//
// Here a point's depth holds the order in which the bundle is drawn in as the page is scrolled
// (0 first … 1 last), not a distance from the eye: this part is not turned.
import { Path, clamp01, lerp } from './path.js';
import { areaShapes, boxView } from './shapes.js';
import { INK, INKS, mix, type Strand } from './strands.js';

export type Rect = { x: number; y: number; w: number; h: number };
export type Geo = {
	w: number;
	u: number;
	/** The x of the two rails. */
	left: number;
	right: number;
	/** The y of each rule, from the foot of the stage. */
	rungs: number[];
	/** Where the list ends and the doors begin. */
	split: number;
	/** The run across, above the doors. */
	header: number;
	doors: Rect[];
	/** The rule over the footer. */
	foot: number;
	/** The doors stand in a column (narrow windows) rather than a row. */
	stacked: boolean;
	/** One screen, for pacing the drawing-in. */
	screen: number;
};

/** How far along its own change each area's shape is shown in its door. */
const SHOWN = [1, 0.35, 0.3, 0.3, 1];

/** How dark a strand is along the rails: many lie on one another there. */
const RAIL = 0.17;

const offset = (s: Strand, u: number) => Math.max(-2.3, Math.min(2.3, s.g)) * 1.5 * u;
const ink = (s: Strand, p: Path) => (p.col = s.tinted ? mix(INK, INKS[s.area], 0.9) : INK);

/** The stem down the left margin; each strand leaves at its rule, crosses, and joins the right rail. */
export const ladder = (s: Strand, g: Geo): Path => {
	const p = new Path();
	const o = offset(s, g.u);
	const rad = 12 * g.u;
	const j = Math.min(g.rungs.length - 1, Math.floor(s.r[0] * g.rungs.length));
	const y = g.rungs[j] - o;
	const total = Math.max(1, g.split);
	// a rule is drawn across in the time the page moves a quarter of a screen
	const across = (0.25 * g.screen) / total;
	ink(s, p);
	p.detail = 1;
	p.loose = 0.3;
	p.alpha = RAIL;
	p.depth = 0;
	p.to(g.left + o, -4);
	const down = (x: number, to: number, late: number) => {
		const from = p.lastY;
		const n = Math.max(1, Math.ceil((to - from) / 40));
		for (let i = 1; i <= n; i++) {
			const yy = lerp(from, to, i / n);
			p.depth = clamp01(yy / total + late);
			p.to(x, yy);
		}
	};
	down(g.left + o, y - rad, 0);
	p.turn(g.left + o, y, g.left + o + rad, y);
	p.alpha = 0.2;
	p.loose = 0.55;
	const x0 = g.left + o + rad;
	const x1 = g.right + o - rad;
	const n = Math.ceil((x1 - x0) / 30);
	for (let i = 1; i <= n; i++) {
		const k = i / n;
		p.depth = clamp01(y / total + across * k);
		p.to(lerp(x0, x1, k), y);
	}
	p.alpha = RAIL;
	p.loose = 0.3;
	p.turn(g.right + o, y, g.right + o, y + rad);
	down(g.right + o, g.split, across);
	return p;
};

/** From the right rail across the top, down into the strand's own door and through its shape,
 *  then down to the rule over the footer. */
export const manifold = (s: Strand, g: Geo): Path => {
	const p = new Path();
	const o = offset(s, g.u);
	const rad = 10 * g.u;
	const door = g.doors[Math.min(g.doors.length - 1, s.area)];
	const q = areaShapes[s.area % areaShapes.length](s, boxView(door.x, door.y, door.w, door.h), SHOWN[s.area % SHOWN.length]);
	// drawn in from the header (0) through the doors (0.2 … 0.8) to the footer's rule (1)
	q.depths((x) => 0.24 + 0.52 * clamp01((x - door.x) / door.w));
	const run = (x: number, y: number, a: number, b: number, step = 40) => {
		const x0 = p.lastX;
		const y0 = p.lastY;
		const n = Math.max(1, Math.ceil(Math.hypot(x - x0, y - y0) / step));
		for (let i = 1; i <= n; i++) {
			p.depth = lerp(a, b, i / n);
			p.to(lerp(x0, x, i / n), lerp(y0, y, i / n));
		}
	};
	ink(s, p);
	p.detail = 0.3;
	p.loose = 0.3;
	p.alpha = RAIL;
	p.depth = 0;
	p.to(g.right + o, g.split - 2);
	const yh = g.header + o;
	run(g.right + o, yh - rad, 0, 0.02);
	p.turn(g.right + o, yh, g.right + o - rad, yh);
	if (!g.stacked) {
		const xr = door.x - rad + o * 0.6;
		const far = clamp01((g.right - xr) / Math.max(1, g.right - g.left));
		run(xr + rad, yh, 0.02, 0.02 + 0.16 * far);
		p.turn(xr, yh, xr, yh + rad);
		run(xr, q.firstY - rad, p.depth, 0.22);
		p.turn(xr, q.firstY, q.firstX, q.firstY);
		p.join(q);
		p.detail = 0.3;
		p.loose = 0.3;
		p.alpha = RAIL;
		ink(s, p);
		const xd = door.x + door.w + rad + o * 0.6;
		p.depth = 0.77;
		p.turn(xd, q.lastY, xd, q.lastY + rad);
		const yf = g.foot - o;
		run(xd, yf - rad, 0.77, 0.86);
		p.turn(xd, yf, xd + rad, yf);
		run(g.w + 48, yf, 0.86, 1);
		return p;
	}
	const xl = g.left + o;
	run(xl + rad, yh, 0.02, 0.1);
	p.turn(xl, yh, xl, yh + rad);
	// in a column the doors are drawn one after another, as the page reaches them
	const span = Math.max(1, g.foot - g.header);
	const at = (y: number) => 0.1 + 0.8 * clamp01((y - g.header) / span);
	run(xl, q.firstY - rad, 0.1, at(q.firstY));
	p.turn(xl, q.firstY, xl + rad, q.firstY);
	if (q.firstX > xl + rad) run(q.firstX, q.firstY, p.depth, p.depth);
	q.depths((x) => at(door.y) + 0.1 * clamp01((x - door.x) / door.w));
	p.join(q);
	p.detail = 0.3;
	p.loose = 0.3;
	p.alpha = RAIL;
	ink(s, p);
	const xr = g.right + o;
	const after = at(door.y) + 0.1;
	if (q.lastX < xr - rad) run(xr - rad, q.lastY, after, after);
	p.depth = after;
	p.turn(xr, q.lastY, xr, q.lastY + rad);
	const yf = g.foot + o;
	run(xr, yf - rad, after, 0.92);
	p.turn(xr, yf, xr - rad, yf);
	run(-48, yf, 0.92, 1);
	return p;
};
