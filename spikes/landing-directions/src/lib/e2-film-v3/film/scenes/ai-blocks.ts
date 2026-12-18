// The blocks of the AI frame as boxes in the photograph's own perspective, and the shader text that
// lays a triangulated skin on their faces.
//
// Every block in the photograph is a box whose edges run three ways: up, and the two directions of the
// street grid. The long straight edges of the photograph (roof lines, floor bands, window jambs; found
// with a line-segment detector and fitted by RANSAC) meet in three vanishing points, below. A block is
// then fixed by its nearest roof corner, how far its two walls reach (to a picture x on each wall's
// line to its vanishing point) and how far down its near corner goes. Its three visible faces (the
// wall toward the left vanishing point, the one toward the right, and the roof) are each a
// quadrilateral in the picture; a homography takes the picture to a unit square on each, so a grid
// drawn in that square lies on the face in the photograph's perspective. The stair houses on the roofs
// are boxes of their own, listed before the block they stand on so they are found first.
//
// Measured on the 2560 x 1440 photograph (pixels, origin at its top left).

type V = [number, number];
/** A 3 x 3 matrix, row by row. */
export type M3 = number[];

const PW = 2560;
const PH = 1440;
const VLEFT: V = [-775.8, 447.0];
const VRIGHT: V = [3399.6, 420.1];
const VDOWN: V = [1348.6, 19650.5];

type Spec = { b: number; F: V; lx: number; rx: number; by: number; cells: [number, number, number] };

/** Cells: along the left wall, along the right wall, floors. A cell is about a storey on a side. */
const SPECS: Spec[] = [
	{ b: 0, F: [380, 712], lx: 168, rx: 675, by: 1170, cells: [10, 5, 7] },
	{ b: 1, F: [1030, 790], lx: 735, rx: 1040, by: 838, cells: [3, 1, 1] },
	{ b: 1, F: [735, 876], lx: 452, rx: 1043, by: 1370, cells: [8, 5, 6] },
	{ b: 2, F: [1192, 670], lx: 1060, rx: 1360, by: 995, cells: [5, 5, 7] },
	{ b: 3, F: [1572, 582], lx: 1515, rx: 1665, by: 628, cells: [2, 3, 1] },
	{ b: 3, F: [1535, 632], lx: 1380, rx: 1760, by: 942, cells: [5, 9, 7] },
	{ b: 4, F: [1843, 785], lx: 1603, rx: 2000, by: 1010, cells: [7, 7, 5] },
	{ b: 5, F: [2158, 893], lx: 1912, rx: 2172, by: 975, cells: [3, 1, 1] },
	{ b: 5, F: [1985, 1004], lx: 1572, rx: 2272, by: 1500, cells: [6, 9, 6] },
	{ b: 6, F: [2427, 628], lx: 1943, rx: 2445, by: 985, cells: [10, 1, 7] }
];

const ht = (p: V) => [p[0], p[1], 1];
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const meet = (a: V, b: V, c: V, d: V): V => {
	const x = cross(cross(ht(a), ht(b)), cross(ht(c), ht(d)));
	return [x[0] / x[2], x[1] / x[2]];
};
/** The point on the line from a toward a vanishing point whose x (k 0) or y (k 1) is `at`. */
const along = (a: V, vp: V, k: 0 | 1, at: number): V => {
	const t = (at - a[k]) / (vp[k] - a[k]);
	return [a[0] + t * (vp[0] - a[0]), a[1] + t * (vp[1] - a[1])];
};

/** The homography that takes the unit square's corners (0,0) (1,0) (1,1) (0,1) to q's four. */
export const squareTo = (q: V[]): M3 => {
	const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
	const dx1 = x1 - x2,
		dx2 = x3 - x2,
		dx3 = x0 - x1 + x2 - x3;
	const dy1 = y1 - y2,
		dy2 = y3 - y2,
		dy3 = y0 - y1 + y2 - y3;
	const den = dx1 * dy2 - dx2 * dy1;
	const g = (dx3 * dy2 - dx2 * dy3) / den;
	const h = (dx1 * dy3 - dx3 * dy1) / den;
	return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
};
export const invert = (m: M3): M3 => {
	const [a, b, c, d, e, f, g, h, i] = m;
	const A = e * i - f * h,
		B = -(d * i - f * g),
		C = d * h - e * g;
	const D = -(b * i - c * h),
		E = a * i - c * g,
		F = -(a * h - b * g);
	const G = b * f - c * e,
		H = -(a * f - c * d),
		I = a * e - b * d;
	const det = a * A + b * B + c * C;
	return [A / det, D / det, G / det, B / det, E / det, H / det, C / det, F / det, I / det];
};
/** `invert(squareTo(q))` for q given flat (x0, y0, … x3, y3), written into `out` from `at` without
 *  making arrays: for a map that changes every frame. */
export const backInto = (out: Float32Array, at: number, q: ArrayLike<number>) => {
	const x0 = q[0],
		y0 = q[1],
		x1 = q[2],
		y1 = q[3],
		x2 = q[4],
		y2 = q[5],
		x3 = q[6],
		y3 = q[7];
	const dx1 = x1 - x2,
		dx2 = x3 - x2,
		dx3 = x0 - x1 + x2 - x3;
	const dy1 = y1 - y2,
		dy2 = y3 - y2,
		dy3 = y0 - y1 + y2 - y3;
	const den = dx1 * dy2 - dx2 * dy1;
	const g = (dx3 * dy2 - dx2 * dy3) / den;
	const h = (dx1 * dy3 - dx3 * dy1) / den;
	const a = x1 - x0 + g * x1,
		b = x3 - x0 + h * x3,
		c = x0;
	const d = y1 - y0 + g * y1,
		e = y3 - y0 + h * y3,
		f = y0;
	const A = e - f * h,
		B = -(d - f * g),
		C = d * h - e * g;
	const det = a * A + b * B + c * C;
	out[at] = A / det;
	out[at + 1] = -(b - c * h) / det;
	out[at + 2] = (b * f - c * e) / det;
	out[at + 3] = B / det;
	out[at + 4] = (a - c * g) / det;
	out[at + 5] = -(a * f - c * d) / det;
	out[at + 6] = C / det;
	out[at + 7] = -(a * h - b * g) / det;
	out[at + 8] = (a * e - b * d) / det;
};
export const apply = (m: M3, u: number, v: number): V => {
	const w = m[6] * u + m[7] * v + m[8];
	return [(m[0] * u + m[1] * v + m[2]) / w, (m[3] * u + m[4] * v + m[5]) / w];
};

/** 0 the wall toward the left vanishing point, 1 the wall toward the right, 2 the roof. */
export type Kind = 0 | 1 | 2;
export type Face = {
	b: number;
	kind: Kind;
	/** A stair house on the roof rather than the block itself. */
	top: boolean;
	/** Corners in the wide photograph (0..1 both ways), in the order of the unit square's. */
	q: V[];
	/** Cells along u and along v. */
	n: V;
	/** Unit square → photograph, and back. */
	fwd: M3;
	inv: M3;
};

const norm = (p: V): V => [p[0] / PW, p[1] / PH];

const boxOf = (s: Spec) => {
	const L = along(s.F, VLEFT, 0, s.lx);
	const R = along(s.F, VRIGHT, 0, s.rx);
	const B = meet(L, VRIGHT, R, VLEFT);
	const Fb = along(s.F, VDOWN, 1, s.by);
	const Lb = meet(L, VDOWN, Fb, VLEFT);
	const Rb = meet(R, VDOWN, Fb, VRIGHT);
	return { F: s.F, L, R, B, Fb, Lb, Rb };
};

const faceOf = (s: Spec, kind: Kind, top: boolean): Face => {
	const x = boxOf(s);
	const [nl, nr, nf] = s.cells;
	const raw: V[] = kind === 0 ? [x.L, x.F, x.Fb, x.Lb] : kind === 1 ? [x.F, x.R, x.Rb, x.Fb] : [x.L, x.B, x.R, x.F];
	const q = raw.map(norm);
	const n: V = kind === 0 ? [nl, nf] : kind === 1 ? [nr, nf] : [nr, nl];
	const fwd = squareTo(q);
	return { b: s.b, kind, top, q, n, fwd, inv: invert(fwd) };
};

let made: Face[] | null = null;
/** Every face, grouped by block (a block's stair house first). Worked out the first time it is asked
 *  for: the page without a trial version never needs them. */
export const faces = (): Face[] => {
	if (made) return made;
	made = [];
	for (let b = 0; b < 7; b++) {
		const mine = SPECS.filter((s) => s.b === b);
		mine.forEach((s, i) => {
			const top = i < mine.length - 1;
			for (const kind of [0, 1, 2] as Kind[]) made!.push(faceOf(s, kind, top));
		});
	}
	return made;
};
/** The block's main faces (not its stair house), by kind. */
export const faceIndex = (b: number, kind: Kind) => faces().findIndex((f) => f.b === b && f.kind === kind && !f.top);

/** A node of a face's grid, in the wide photograph. */
export const node = (k: number, i: number, j: number): V => {
	const f = faces()[k];
	return apply(f.fwd, i / f.n[0], j / f.n[1]);
};

/** The highest point of a block's boxes and the middle of its roof: where its name stands. */
export const crown = (b: number): V => {
	const mine = faces().filter((f) => f.b === b);
	const roof = mine.find((f) => f.kind === 2 && !f.top)!;
	const x = roof.q.reduce((s, p) => s + p[0], 0) / 4;
	const y = Math.min(...mine.flatMap((f) => f.q.map((p) => p[1])));
	return [x, y];
};

const f = (x: number) => x.toExponential(8);
const v3 = (a: number, b: number, c: number) => `vec3(${f(a)}, ${f(b)}, ${f(c)})`;

/**
 * The faces as shader constants, and `faceAt` (the face of block b under a point of the wide
 * photograph, with its (u, v) and how they change per device pixel) and `skin` (the grid on it).
 */
const meshText = () => {
	const FACES = faces();
	const first: number[] = [];
	const count: number[] = [];
	for (let b = 0; b < 7; b++) {
		first.push(FACES.findIndex((x) => x.b === b));
		count.push(FACES.filter((x) => x.b === b).length);
	}
	const rows = (r: number) => FACES.map((x) => v3(x.inv[r * 3], x.inv[r * 3 + 1], x.inv[r * 3 + 2])).join(', ');
	return `
const int NF = ${FACES.length};
const vec3 FA[NF] = vec3[](${rows(0)});
const vec3 FB[NF] = vec3[](${rows(1)});
const vec3 FC[NF] = vec3[](${rows(2)});
// cells along u, along v; the kind (0 left wall, 1 right wall, 2 roof; 3 more for a stair house)
const vec3 FN[NF] = vec3[](${FACES.map((x) => v3(x.n[0], x.n[1], x.kind + (x.top ? 3 : 0))).join(', ')});
const int FIRST[7] = int[](${first.join(', ')});
const int COUNT[7] = int[](${count.join(', ')});
// How far the photograph moves per device pixel (wide photograph units, x and y).
vec2 perPx() { return vec2(uCrop.z * uMap.z / uRes.x, uCrop.w * uMap.w / uRes.y); }
// (u, v) on face k of a unit-square map given as three rows, and its change per device pixel.
bool onFace(vec3 A, vec3 B, vec3 C, vec2 w, out vec2 uv, out mat2 J) {
	vec3 X = vec3(w, 1.0);
	float s = dot(C, X);
	vec2 q = vec2(dot(A, X), dot(B, X)) / s;
	uv = q;
	vec2 dw = perPx();
	vec2 du = (A.xy - q.x * C.xy) / s * dw;
	vec2 dv = (B.xy - q.y * C.xy) / s * dw;
	J = mat2(du.x, dv.x, du.y, dv.y);
	return s > 0.0 && all(greaterThanEqual(q, vec2(-0.002))) && all(lessThanEqual(q, vec2(1.002)));
}
int faceAt(int b, vec2 w, out vec2 uv, out mat2 J) {
	for (int k = FIRST[b]; k < FIRST[b] + COUNT[b]; k++) {
		if (onFace(FA[k], FB[k], FC[k], w, uv, J)) return k;
	}
	return -1;
}
float cover(float d, float r) { return 1.0 - smoothstep(r - 0.6, r + 0.6, d); }
// The grid of a face at (u, v): x the lines (cell edges and the one diagonal of each cell), y the
// nodes, z the outline of the face; the triangle the point is in (cell column, row, which half).
struct Skin { float line; float node; float edge; vec3 tri; vec2 f; mat2 Jf; };
Skin skin(vec2 uv, mat2 J, vec2 N, float lw, float nr) {
	Skin s;
	vec2 f = uv * N;
	mat2 Jf = mat2(J[0] * N, J[1] * N);
	vec2 gu = vec2(Jf[0].x, Jf[1].x);
	vec2 gv = vec2(Jf[0].y, Jf[1].y);
	float lu = abs(fract(f.x + 0.5) - 0.5) / max(length(gu), 1e-6);
	float lv = abs(fract(f.y + 0.5) - 0.5) / max(length(gv), 1e-6);
	float ld = abs(fract(f.x + f.y + 0.5) - 0.5) / max(length(gu + gv), 1e-6);
	// A face seen so obliquely that its cells are a few pixels wide shows its outline only.
	float fine = smoothstep(3.0, 7.0, min(1.0 / max(length(gu), 1e-6), 1.0 / max(length(gv), 1e-6)));
	s.line = max(max(cover(lu, lw), cover(lv, lw)), 0.75 * cover(ld, lw * 0.85)) * fine;
	vec2 o = f - floor(f + 0.5);
	s.node = cover(length(inverse(Jf) * o), nr) * fine;
	vec2 gU = vec2(J[0].x, J[1].x), gV = vec2(J[0].y, J[1].y);
	float e = min(min(uv.x, 1.0 - uv.x) / max(length(gU), 1e-6), min(uv.y, 1.0 - uv.y) / max(length(gV), 1e-6));
	s.edge = cover(abs(e), lw * 1.25);
	s.tri = vec3(floor(f), step(1.0, fract(f.x) + fract(f.y)));
	s.f = f;
	s.Jf = Jf;
	return s;
}
// A block's load zone by zone: the day's swing passing through the floors, each zone a little off its
// neighbours. The seed says whose pattern it is.
float load(float seed, vec3 tri, float t) {
	float h = hash(tri.xy * vec2(1.7, 3.1) + tri.z * 7.3 + seed * 13.1);
	return clamp(0.5 + 0.3 * sin(0.45 * t - tri.y * 0.55 + tri.x * 0.21 + seed * 1.9) + 0.34 * (h - 0.5), 0.0, 1.0);
}
`;
};
let glsl = '';
export const meshGlsl = (): string => (glsl ||= meshText());
