// AI-driven forecasting and control, as transfer learning. A model learned on a block with a long
// record of its load is moved to a block that has only a few readings, and fills in the rest of that
// block. Each block the model works on is drawn the way the model holds it: a triangulated skin on
// its walls and roof, laid on each face in the photograph's own perspective (ai-blocks.ts) and hidden
// where a nearer block stands in front of it. The source's skin is full: every node read, every cell
// coloured by its load, every edge drawn. The target has a dashed outline and a few read nodes; what it
// gets from the source fills in the rest, drawn as dots (a forecast, not a reading), over a grid kept
// faint. Three ways of showing the move, chosen by the address (?ai=a|b|c):
//   a  one source, one target. Strokes grow from nodes of the source over to nodes of the target and
//      die away; the target's skin spreads over its walls from where each lands.
//   b  two sources, one target. What the sources know lifts off them as particles that drift up,
//      gather over the target and settle on it; the target's skin is assembled cell by cell as they
//      come in.
//   c  one source, one target. A copy of the source's skin lifts off, crosses to the target and takes
//      its shape; then it bends to the target's few readings and its colours turn to the target's own
//      from them outward (fine-tuning).
// The panel draws the target's load and its forecast: its spread is wide while the target has only its
// own few readings and narrows once the model is moved.
// Each block in a part is named just over the far skyline, on a thin stem from its top, in white, the
// sky they stand in darkened as one: that sky is pale in one frame and dark under the page's head in another.
// Nothing of the reading rises that far, and what might is held back under a name, so no line passes under one.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { UPRIGHT } from '../upright.js';
import { U, clamp, gauss, noGL, ring, rng, warm, type Run, type Scene } from '../types.js';
import { backInto, crown, faceIndex, faces, meshGlsl, node, type Kind } from './ai-blocks.js';

export type Way = 'a' | 'b' | 'c';

const ISO = 16 / 9;
type V = [number, number];
type V3 = [number, number, number];
const iso = (p: V): V => [p[0] * ISO, p[1]];

const TARGET = 3;
/**
 * Which blocks the model may learn on: every block but the target (their seen faces read off the mask,
 * SEEN below). Which of them it does is decided on the page, by where the frame's words and panel
 * stand over it (`castOn`): a source must be clear of both, and its name must stand inside the frame.
 * The usual choice, kept wherever the page leaves it clear: where the frame stands behind the words
 * (wide) the blocks left and right of the target, on a phone held upright the near blocks the upright
 * cut shows.
 */
const CANDIDATES = [0, 1, 2, 4, 5, 6];
const CAST_WIDE = [2, 4];
const CAST_UPRIGHT = [5, 6];
const uprightNow = () => typeof matchMedia !== 'undefined' && matchMedia(UPRIGHT).matches;
/** Clear of the words and the panel by this much (CSS px), and seen at least this much (CSS px²). */
const CLEAR = 8;
const SEEN_MIN = 1500;
/** No name stands higher in the frame than this (CSS px): the page's head and the dark under it are there. */
const NAME_TOP = 90;
/** The most of a source that the frame's left or right side may cut off (share of its seen faces). */
const CUT_MAX = 0.08;
/** Where a's strokes leave each source from: face kind, node i, j (faces turned toward the target). */
const FROM: Record<number, [Kind, number, number][]> = {
	2: [
		[2, 1, 1],
		[2, 3, 1],
		[2, 4, 3],
		[2, 2, 3],
		[2, 3, 4],
		[1, 1, 1],
		[1, 2, 2],
		[1, 4, 1]
	],
	5: [
		[2, 2, 1],
		[2, 5, 1],
		[2, 8, 2],
		[2, 3, 3],
		[2, 6, 4],
		[0, 1, 0],
		[0, 2, 1],
		[0, 3, 2]
	]
};
/** Where the names stand: just over the far skyline (the wide photograph's height, which the skyline
 *  stays under from one side of the photograph to the other), where the overcast sky is palest. */
const SKY = 0.27;
/** A name's stem leaves the top of its block, over the middle of its roof; block 6's leaves the far end
 *  of its long roof (face kind, node i, j), since over the middle stands the mast in front of it, which
 *  would run through the letters. */
const NAME_FROM: Record<number, [Kind, number, number]> = { 6: [2, 1, 8] };
/** One round of the film: the move, the target filling in, a long hold, then the target is let go. */
const T0 = 2.2;
const ROUND = 14;
/** When in the round the target begins to be let go (it is gone a second later). */
const LEAVE = 12.6;
const NS = 8;
const NL = 12;
const NP = 64;
const NM = 4;

/** b, where the move goes with the page's scroll (film/story.ts): how far it has been told (0 … 1) and the moment of the
 *  round that is then shown (s) — the motes are soon in the air, and at the last every one has landed and its spark is out:
 *  the target stands filled. */
const TOLD: readonly (readonly [number, number])[] = [[0, 0], [0.12, 1.2], [0.8, 4.95], [1, 4.95]];
const toldAt = (told: number) => {
	const i = Math.max(1, TOLD.findIndex(([a]) => a >= told));
	const [[a, s], [b, e]] = [TOLD[i - 1], TOLD[i]];
	return s + (e - s) * clamp((told - a) / (b - a));
};

/** The target's few read nodes: face kind, node i, j (all where the photograph shows its walls). */
const READ: [0 | 1, number, number][] = [
	[0, 2, 2],
	[0, 3, 5],
	[1, 2, 5],
	[1, 7, 2]
];

const ease = (x: number) => {
	const t = clamp(x);
	return t * t * (3 - 2 * t);
};
const ease3 = (x: number) => {
	const t = clamp(x);
	return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
};

/** Where the round is (seconds since it began; negative before the first). */
const roundAt = (t: number) => (t < T0 ? t - T0 : (t - T0) % ROUND);

/** A node of a block's main face in the block's own box, in cells (as `boxAt` in the shader). */
const boxP = (k: number, i: number, j: number): V3 => {
	const f = faces()[k];
	if (f.kind === 0) return [f.n[0] - i, 0, j];
	if (f.kind === 1) return [0, i, j];
	return [f.n[1] - j, i, 0];
};

const frag = (way: Way) => `${HEAD}
uniform sampler2D uMore; // red: which block (nearest), green: its roof, blue: the whole block
uniform sampler2D uTag;
uniform float uDpr;
// per block: x 1 source 2 target, y how much of its skin shows, z its fill
uniform vec4 uRole[7];
// where something from the source landed on the target: xyz in the target's box (cells), w seconds since
uniform vec4 uLand[${NL}];
uniform float uLandW[${NL}];
// the target's read nodes: x face, yz (u, v), w seconds since its last reading came in; and in its box
uniform vec4 uRead4[${NM}];
uniform vec3 uReadP[${NM}];
// how far the target's skin has come in everywhere (b: the share of its cells)
uniform float uFill;
// names: xy the top of the block named (wide photograph), z which name (0 a source with its note, 1 the
// target with its note, 2 a source alone), w how much it shows
uniform vec4 uTagAt[6];
// how far each name is set aside from over its stem, so that names do not run into each other (frame widths)
uniform float uTagDx[6];
// the rows of the name texture (0 'Source', 1 its note, 2 'Target', 3 its note): x the row's ink width,
// in texture pixels
uniform vec4 uTagRow[4];
uniform vec2 uTagSize;
${way === 'a' ? `uniform vec4 uS0[${NS}]; uniform vec4 uS1[${NS}]; uniform float uSA[${NS}];` : ''}
${way === 'b' ? `uniform vec4 uP0[${NP}]; uniform vec4 uP1[${NP}]; uniform vec4 uPBox;` : ''}
${way === 'c' ? 'uniform vec3 uFly[9]; uniform vec2 uFlyN[3]; uniform float uFlyOn; uniform float uTune; uniform float uBend; uniform float uSrc;' : ''}
${meshGlsl()}
const float ISO = ${ISO.toFixed(6)};
float haloGate(vec2 q) { return 1.0; }
vec2 isoOf(vec2 w) { return vec2(w.x * ISO, w.y); }
float pxIso() { return uCrop.w * uMap.w / uRes.y; }
vec2 toPx(vec2 w) {
	vec2 pp = (w - uMap.xy) / uMap.zw;
	vec2 uv = (pp - uCrop.xy) / uCrop.zw;
	return vec2(uv.x * uRes.x, uRes.y - uv.y * uRes.y);
}
// Where name i stands: the middle of its foot (device pixels), the top of the block it names, half its
// width and its height; false where it is not drawn. A name is its word over a short note, and stands
// just over the skyline, under the page's head (in a frame cut short at its top, as on a tablet held
// upright or a phone turned on its side, the head holds it lower) and never lower than a short stem over
// its block; it is kept inside the screen, with a margin, and set aside from a name it would run into
// (uTagDx). A block whose stem would stand out of the frame goes unnamed (the page moves the stem in
// over its roof where it can: castOn).
bool tagPlace(int i, out vec2 at, out vec2 base, out float half_, out float h) {
	vec4 T = uTagAt[i];
	at = base = vec2(0.0);
	half_ = h = 0.0;
	if (T.w <= 0.0) return false;
	base = toPx(T.xy);
	if (base.x < 0.0 || base.x > uRes.x || base.y < 0.0 || base.y > uRes.y) return false;
	int kind = int(T.z + 0.5);
	int row = kind == 1 ? 2 : 0;
	bool note = kind != 2;
	h = (note ? 32.0 : 14.0) * uDpr;
	half_ = max(uTagRow[row].x, note ? uTagRow[row + 1].x : 0.0) * 0.5 * (14.0 / 28.0 * uDpr);
	float y = min(toPx(vec2(T.x, ${SKY.toFixed(4)})).y + 4.0 * uDpr, uRes.y - ${NAME_TOP.toFixed(1)} * uDpr - h);
	y = max(y, base.y + 24.0 * uDpr);
	float edge_ = 16.0 * uDpr;
	at = vec2(clamp(base.x + uTagDx[i] * uRes.x, edge_ + half_, max(edge_ + half_, uRes.x - edge_ - half_)), y);
	return true;
}
// How much of the reading is held back at a point for a name standing there: all of it inside the
// name's box and a margin round it, so no line runs under the letters.
float tagHole(vec2 fp) {
	float o = 0.0;
	for (int i = 0; i < 6; i++) {
		vec2 at, base;
		float half_, h;
		if (!tagPlace(i, at, base, half_, h)) continue;
		vec2 d = abs(fp - vec2(at.x, at.y + 0.5 * h)) - vec2(half_ + 4.0 * uDpr, 0.5 * h + 4.0 * uDpr);
		o = max(o, (1.0 - smoothstep(0.0, 1.5 * uDpr, max(d.x, d.y))) * uTagAt[i].w);
	}
	return o;
}
// A point of a block's main face in the block's own box, in cells: x from the near corner toward the
// left end, y toward the right end, z down from the roof; and its change per cell of the face.
vec3 boxAt(vec3 n, vec2 f, out vec3 du, out vec3 dv) {
	int kind = int(n.z + 0.5);
	if (kind == 0) { du = vec3(-1.0, 0.0, 0.0); dv = vec3(0.0, 0.0, 1.0); return vec3(n.x - f.x, 0.0, f.y); }
	if (kind == 1) { du = vec3(0.0, 1.0, 0.0); dv = vec3(0.0, 0.0, 1.0); return vec3(0.0, f.x, f.y); }
	du = vec3(0.0, 1.0, 0.0); dv = vec3(-1.0, 0.0, 0.0);
	return vec3(n.y - f.y, f.x, 0.0);
}
// A dot in each cell (in its lower triangle), as big as the forecast for it: the target's skin where
// it is forecast, not read. Gone where the cells are too small on the screen to hold one.
float dots(Skin s, float v) {
	vec2 o = fract(s.f) - vec2(1.0 / 3.0);
	float r = length(inverse(s.Jf) * o);
	float cell = 1.0 / max(length(vec2(s.Jf[0].x, s.Jf[1].x)), length(vec2(s.Jf[0].y, s.Jf[1].y)));
	return cover(r, cell * (0.025 + 0.1 * v)) * smoothstep(6.0, 10.0, cell) * (1.0 - s.tri.z);
}
${
	way === 'a'
		? `// The distance from p to a quadratic Bezier (A, control B, C), and the curve's parameter there
// (after Inigo Quilez).
float dot2(vec2 v) { return dot(v, v); }
vec2 bezier(vec2 pos, vec2 A, vec2 B, vec2 C) {
	vec2 a = B - A;
	vec2 b = A - 2.0 * B + C;
	vec2 c = a * 2.0;
	vec2 d = A - pos;
	float kk = 1.0 / dot(b, b);
	float kx = kk * dot(a, b);
	float ky = kk * (2.0 * dot(a, a) + dot(d, b)) / 3.0;
	float kz = kk * dot(d, a);
	float p = ky - kx * kx;
	float q = kx * (2.0 * kx * kx - 3.0 * ky) + kz;
	float h = q * q + 4.0 * p * p * p;
	if (h >= 0.0) {
		h = sqrt(h);
		vec2 x = (vec2(h, -h) - q) / 2.0;
		vec2 uv = sign(x) * pow(abs(x), vec2(1.0 / 3.0));
		float t = clamp(uv.x + uv.y - kx, 0.0, 1.0);
		return vec2(sqrt(dot2(d + (c + b * t) * t)), t);
	}
	float z = sqrt(-p);
	float v = acos(q / (p * z * 2.0)) / 3.0;
	float m = cos(v);
	float n = sin(v) * 1.732050808;
	vec3 t = clamp(vec3(m + m, -n - m, n - m) * z - kx, 0.0, 1.0);
	float r1 = dot2(d + (c + b * t.x) * t.x);
	float r2 = dot2(d + (c + b * t.y) * t.y);
	return r1 < r2 ? vec2(sqrt(r1), t.x) : vec2(sqrt(r2), t.y);
}`
		: ''
}
void main() {
	vec2 p = photo();
	vec2 w = wide(p);
	vec3 d = texture(uData, p).rgb;
	vec3 c = plate(p, d.b);
	int id = int(texelFetch(uMore, ivec2(p * vec2(textureSize(uMore, 0))), 0).r * 16.0 + 0.5) - 1;
	vec3 ink = lch(0.9, 0.09, 246.0);
	vec3 bright = lch(0.97, 0.03, 240.0);
	float lw = 0.5 * uDpr;
	// The reading comes on along a line that rises through the frame.
	float arrive = come(0.12 + 0.8 * (1.0 - p.y));
	float all_ = smoothstep(0.05, 0.6, uRead);
	float lines = 0.0, glow = 0.0, amt = 0.0, spark = 0.0;
	if (id >= 0 && uRole[id].x > 0.5) {
		vec4 role = uRole[id];
		vec2 uv;
		mat2 J;
		int k = faceAt(id, w, uv, J);
		if (k >= 0) {
			vec3 FNk = FN[k];
			float on = role.y * arrive;
			bool main_ = FNk.z < 2.5;
			if (role.x < 1.5) {
				// The source: every cell coloured by its load, every node read.
				Skin s = skin(uv, J, FNk.xy, lw, 1.7 * uDpr);
				float v = load(float(id) + FNk.z * 3.0, s.tri, uTime);
				amt = on * role.z;
				c = stain(c, amt * 0.66, 0.22 + 0.7 * v, 252.0, 0.145, 0.82, 0.14);
				lines = max(lines, on * (0.36 * s.line + 0.78 * s.edge));
				spark = max(spark, on * s.node * 0.6);
			} else {
${
	way === 'c'
		? `				// Fine-tuning bends the skin toward each reading on the face while it is done.
				vec2 f0 = uv * FNk.xy;
				for (int i = 0; i < ${NM}; i++) {
					vec4 m = uRead4[i];
					if (int(m.x + 0.5) != k) continue;
					vec2 e = m.yz * FNk.xy - f0;
					f0 += e * 0.45 * uBend * exp(-dot(e, e) / 3.0);
				}
				uv = f0 / FNk.xy;`
		: ''
}
				Skin s = skin(uv, J, FNk.xy, lw, 1.7 * uDpr);
				vec2 gu = vec2(s.Jf[0].x, s.Jf[1].x), gv = vec2(s.Jf[0].y, s.Jf[1].y);
				vec3 du3, dv3;
				vec3 P = boxAt(FNk, s.f, du3, dv3);
				vec3 Pc = boxAt(FNk, floor(s.f) + 0.5, du3, dv3);
				// The target: its outline and a faint grid from the start; the rest as it comes in.
				float got = uFill;
${
	way === 'b'
		? `				float h = hash(s.tri.xy * vec2(0.913, 1.37) + s.tri.z * 0.71 + float(k) * 3.1);
				got = smoothstep(h, h + 0.04, uFill * 1.04);`
		: ''
}
				for (int i = 0; i < ${NL}; i++) {
					vec4 L = uLand[i];
					if (L.w < 0.0 || uLandW[i] <= 0.0 || !main_) continue;
${
	way === 'a'
		? `					// cell by cell, outward from where it landed
					float R = 0.5 + 3.0 * L.w;
					got = max(got, (1.0 - smoothstep(R - 0.8, R, length(Pc - L.xyz))) * uLandW[i]);`
		: ''
}
					// the moment something lands: a flash at its node
					vec3 e = P - L.xyz;
					float D = length(e);
					vec3 nn = e / max(D, 1e-4);
					vec2 gD = dot(du3, nn) * gu + dot(dv3, nn) * gv;
					float dp = D / max(length(gD), 1e-6);
					spark = max(spark, on * exp(-dp * dp / (18.0 * uDpr * uDpr)) * (1.0 - smoothstep(0.0, 0.7, L.w)) * uLandW[i]);
				}
				got *= role.z;
${
	way === 'c'
		? `				// What it was given is a forecast in the source's own pattern (fainter dots); tuning turns it,
				// cell by cell outward from the target's readings, into a forecast of the target's own. The
				// cells at the front of the tuning brighten for a moment.
				float tuned = smoothstep(0.85, 1.0, uTune);
				float front = 0.0;
				float R = 0.5 + uTune * 9.0;
				for (int i = 0; i < ${NM}; i++) {
					float D = length(Pc - uReadP[i]);
					tuned = max(tuned, 1.0 - smoothstep(R - 1.0, R, D));
					front = max(front, 1.0 - smoothstep(0.0, 1.0, abs(D - R + 0.5)));
				}
				front *= step(0.01, uTune) * (1.0 - smoothstep(0.85, 1.0, uTune));
				if (!main_) tuned = smoothstep(0.5, 0.8, uTune);
				float v = mix(load(uSrc + FNk.z * 3.0, s.tri, uTime), load(float(id) + FNk.z * 3.0, s.tri, uTime), tuned);
				amt = on * got;
				c = stain(c, amt * 0.28, 0.2 + 0.6 * v, 252.0, 0.145, 0.82, 0.14);
				c = mix(c, ink, on * got * front * 0.22);
				c = mix(c, ink, on * got * dots(s, v) * mix(0.38, 0.7, tuned));`
		: `				float v = load(float(id) + FNk.z * 3.0, s.tri, uTime);
				amt = on * got;
				c = stain(c, amt * 0.28, 0.2 + 0.6 * v, 252.0, 0.145, 0.82, 0.14);
				c = mix(c, ink, on * got * dots(s, v) * 0.7);`
}
				// The outline stays dashed and the grid faint: what the target holds is a forecast, not a
				// reading, unlike the source's full skin.
				vec2 gU = vec2(J[0].x, J[1].x), gV = vec2(J[0].y, J[1].y);
				float eu = min(uv.y, 1.0 - uv.y) / max(length(gV), 1e-6);
				float ev = min(uv.x, 1.0 - uv.x) / max(length(gU), 1e-6);
				float dash = step(0.42, fract((eu < ev ? s.f.x : s.f.y) + 0.21));
				lines = max(lines, on * ((0.62 + 0.14 * got) * dash * s.edge + mix(0.08, 0.14, got) * s.line));
				// Its read nodes, each in a ring (measured, where the dots are forecast); each brightens for a
				// moment when a reading comes in.
				for (int i = 0; i < ${NM}; i++) {
					vec4 m = uRead4[i];
					if (int(m.x + 0.5) != k) continue;
					float r = length(inverse(s.Jf) * (s.f - m.yz * FNk.xy));
					lines = max(lines, on * cover(abs(r - 6.0 * uDpr), lw * 1.1));
					float ping = m.w >= 0.0 ? exp(-m.w * 2.5) : 0.0;
					spark = max(spark, on * cover(r, (2.8 + 1.6 * ping) * uDpr));
					glow = max(glow, on * exp(-r * r / ((40.0 + 90.0 * ping) * uDpr * uDpr)) * (0.7 + 0.5 * ping));
				}
			}
		}
	}
${
	way === 'a'
		? `	// The strokes, from the source's nodes over to the target's.
	{
		vec2 q = isoOf(w);
		float px = pxIso();
		for (int i = 0; i < ${NS}; i++) {
			if (uSA[i] <= 0.0) continue;
			vec4 s0 = uS0[i];
			vec4 s1 = uS1[i];
			vec2 bd = bezier(q, s0.xy, s1.xy, s0.zw);
			float dpx = bd.x / px;
			if (dpx > 40.0 * uDpr) continue;
			float t = bd.y;
			// Only the part between the tail and the head is drawn; it thins toward both ends.
			float drawn = smoothstep(s1.w, s1.w + 0.03, t) * (1.0 - smoothstep(s1.z - 0.03, s1.z, t));
			float taper = 0.5 + 0.5 * smoothstep(0.0, 0.2, min(t - s1.w, s1.z - t));
			lines = max(lines, cover(dpx, lw * 1.2 * taper) * drawn * uSA[i] * all_);
			glow = max(glow, exp(-dpx * dpx / (30.0 * uDpr * uDpr)) * drawn * uSA[i] * 0.3 * all_);
		}
	}`
		: ''
}
${
	way === 'b'
		? `	// The particles: each a small soft mote, drawn a little long along its way.
	if (w.x * ISO >= uPBox.x && w.x * ISO <= uPBox.z && w.y >= uPBox.y && w.y <= uPBox.w) {
		vec2 q = isoOf(w);
		float px = pxIso();
		for (int i = 0; i < ${NP}; i++) {
			vec4 a = uP0[i];
			vec4 b = uP1[i];
			if (b.x <= 0.0) continue;
			vec2 pa = q - a.xy, ba = a.zw;
			float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-12), 0.0, 1.0);
			float r = length(pa - ba * hh) / px;
			float size = b.y * uDpr;
			spark = max(spark, cover(r, size) * b.x * 0.8 * all_);
			glow = max(glow, exp(-r * r / (size * size * 9.0)) * b.x * 0.55 * all_);
		}
	}`
		: ''
}
${
	way === 'c'
		? `	// The copy of the source's skin in the air: lines and a little of its colour, over what it passes.
	if (uFlyOn > 0.0) {
		for (int j = 0; j < 3; j++) {
			vec2 uv;
			mat2 J;
			if (!onFace(uFly[j * 3], uFly[j * 3 + 1], uFly[j * 3 + 2], w, uv, J)) continue;
			Skin s = skin(uv, J, uFlyN[j], lw, 1.6 * uDpr);
			float v = load(uSrc + float(j) * 3.0, s.tri, uTime);
			c = stain(c, uFlyOn * 0.42 * all_, 0.22 + 0.7 * v, 252.0, 0.145, 0.82, 0.14);
			lines = max(lines, uFlyOn * all_ * (0.45 * s.line + 0.82 * s.edge));
			spark = max(spark, uFlyOn * all_ * s.node * 0.6);
			glow = max(glow, uFlyOn * all_ * s.edge * 0.35);
			break;
		}
	}`
		: ''
}
	// No line of the reading runs under a name.
	vec2 fp = gl_FragCoord.xy;
	float keep = 1.0 - tagHole(fp) * all_;
	lines *= keep;
	glow *= keep;
	spark *= keep;
	c = mix(c, ink, clamp(lines * 0.92, 0.0, 1.0));
	c = toSrgb(toLin(c) + toLin(ink) * glow * 0.3);
	c = mix(c, bright, clamp(spark, 0.0, 1.0));
	c = under(c, p);
	// The names, each on a thin stem from the top of its block, at a steady size on the screen: white, and the
	// sky they stand in darkened as one, from the top of the frame down past the lowest of them (a dark pooled
	// behind each name would hang there as smoke), so they read on a pale sky as on a dark one.
	vec3 tagInk = vec3(1.0);
	vec3 tagSky = vec3(0.043, 0.059, 0.075);
	float skyFoot = 1e9;
	float skyOn = 0.0;
	for (int i = 0; i < 6; i++) {
		vec2 foot, base;
		float half_, h;
		if (!tagPlace(i, foot, base, half_, h)) continue;
		skyFoot = min(skyFoot, foot.y);
		skyOn = max(skyOn, uTagAt[i].w);
	}
	c = mix(c, tagSky, smoothstep(skyFoot - 110.0 * uDpr, skyFoot + 6.0 * uDpr, fp.y) * 0.5 * skyOn * all_);
	float k14 = 14.0 / 28.0 * uDpr;
	for (int i = 0; i < 6; i++) {
		vec2 foot, base;
		float half_, h;
		if (!tagPlace(i, foot, base, half_, h)) continue;
		vec4 T = uTagAt[i];
		int kind = int(T.z + 0.5);
		float stem = cover(abs(fp.x - base.x), 0.5 * uDpr) * step(base.y + 3.0 * uDpr, fp.y) * step(fp.y, foot.y - 5.0 * uDpr);
		c = mix(c, tagInk, stem * 0.72 * T.w * all_);
		// the word, and under it its note
		for (int j = 0; j < 2; j++) {
			bool note = j == 1;
			if (note && kind == 2) break;
			int row = (kind == 1 ? 2 : 0) + j;
			vec2 at = vec2(foot.x, foot.y + (note || kind == 2 ? 7.0 : 25.0) * uDpr);
			float wpx = uTagRow[row].x;
			vec2 l = (fp - at) / k14;
			// read only the line's own letters, at the level of detail its size on the screen asks for (not
			// left to the pixels round it: some of those skip the name, and would pick the blurriest level)
			if (abs(l.x) > wpx * 0.5 + 6.0 || abs(l.y) > 22.0) continue;
			vec2 tx = vec2(l.x + wpx * 0.5 + 16.0, float(row) * 64.0 + 32.0 - l.y);
			float a = textureLod(uTag, tx / uTagSize, max(0.0, log2(1.0 / k14))).a;
			c = mix(c, tagInk, a * 0.98 * T.w * all_);
		}
	}
	o = vec4(finish(grain(c, max(amt, glow)), p), 1.0);
}`;

/** The name texture's rows: each name, then its note (in the shader's order). */
const NAMES: Record<Lang, [string, string, string, string]> = {
	en: ['Source', 'long record', 'Target', 'few readings'],
	ko: ['학습한 건물', '오래 쌓은 기록', '예측할 건물', '측정값 몇 개']
};

const TAG_W = 512;
const TAG_H = 256;

/** The name texture: the letters' coverage only (the shader gives them their ink), one row each. */
const drawNames = (lang: Lang) => {
	const cv = document.createElement('canvas');
	cv.width = TAG_W;
	cv.height = TAG_H;
	const g = cv.getContext('2d')!;
	const family = lang === 'ko' ? `'Pretendard Variable', Pretendard, system-ui, sans-serif` : `'Instrument Sans Variable', system-ui, sans-serif`;
	g.textBaseline = 'middle';
	g.fillStyle = '#fff';
	const widths = NAMES[lang].map((text, row) => {
		g.font = `${row % 2 ? 400 : 600} 28px ${family}`;
		g.fillText(text, 16, row * 64 + 32);
		return g.measureText(text).width;
	});
	return { cv, widths };
};

type Flight = { s: V; t: V; tp: V3; c1: V; c2: V; at: number; dur: number; size: number; strength: number };

/**
 * Where each block's main faces are seen in the photograph (o) and where a nearer block stands in
 * front of them (.), node by node a fifth of a cell in from the edges: the left wall, the right wall,
 * the roof; rows (j) parted by '/'. Read off the block mask (ai-e.png). What flies in b leaves a source
 * and lands on the target only where they are seen.
 */
const SEEN: Record<number, [string, string, string]> = {
	0: [
		'ooooooooooo/ooooooooooo/ooooooooooo/ooooooooooo/ooooooooooo/.oooo...ooo/.........../...........',
		'oooooo/oooooo/o...../o...../o...../o...../....../......',
		'oooooo/oooooo/oooooo/oooooo/oooooo/oooooo/oooooo/oooooo/oooooo/oooooo/oooooo'
	],
	1: [
		'ooooooooo/ooooooooo/ooooooooo/ooooooooo/ooooooo.o/........./.........',
		'oooooo/oooooo/oooooo/oooooo/o.o.oo/.....o/......',
		'oooooo/oooooo/oooooo/oooooo/oooooo/oooooo/oooooo/oooooo/oooooo'
	],
	2: [
		'oooooo/oooooo/oooooo/oooooo/oooooo/oooooo/oo.ooo/oooooo',
		'oooooo/oooooo/oooooo/oooooo/oooooo/oooooo/oooooo/oooooo',
		'oooooo/oooooo/oooooo/oooooo/oooooo/oooooo'
	],
	3: [
		'oooooo/oooooo/oooooo/oooooo/oooooo/oooooo/oooooo/o..o.o',
		'oooooooooo/oooooooooo/oooooooo../ooo......./ooo......./ooo......./ooo......./o.........',
		'oooooooooo/oooooooooo/oooooooooo/oooooooooo/oooooooooo/oooooooooo'
	],
	4: [
		'oooooooo/oooooooo/oooo..../o......./......../........',
		'oooooooo/oooooooo/.......o/......../......../........',
		'oooooooo/oooooooo/oooooooo/oooooooo/oooooooo/oooooooo/oooooooo/oooooooo'
	],
	5: [
		'ooooooo/ooooooo/ooooooo/ooooooo/ooooooo/ooooooo/oo..ooo',
		'oooooooooo/oooooooooo/oooooooooo/oooooooooo/oooooooooo/oooooooooo/oooooooooo',
		'oooooooooo/oooooooooo/oooooooooo/oooooooooo/oooooooooo/ooooooooo./ooooooooo.'
	],
	6: [
		'.oooooooooo/ooooooooooo/ooooooooooo/....ooooooo/....ooooooo/....ooooooo/........ooo/.........o.',
		'o./o./o./o./o./o./o./..',
		'../../o./oo/oo/oo/oo/o./o./o./o.'
	]
};
/** A block's seen nodes: face, i, j (a fifth of a cell in from the face's edges, as SEEN was read). */
const seenNodes = (b: number): V3[] => {
	const FACES = faces();
	const out: V3[] = [];
	SEEN[b].forEach((rows, kind) => {
		const k = faceIndex(b, kind as 0 | 1 | 2);
		const n = FACES[k].n;
		// a face one cell across is too thin to leave from
		if (n[0] < 2) return;
		rows.split('/').forEach((row, j) => {
			for (let i = 0; i < row.length; i++) if (row[i] === 'o') out.push([k, Math.min(n[0] - 0.2, Math.max(0.2, i)), Math.min(n[1] - 0.2, Math.max(0.2, j))]);
		});
	});
	return out;
};

type Box = [number, number, number, number];

/** A name's stem stands at least this far in from the frame's sides, and names in a row at least this
 *  far from each other (CSS px). */
const NAME_EDGE = 24;
const TAG_GAP = 24;

/**
 * The blocks that can be sources in this frame as its page now stands, best first. A block is ruled out
 * where any of its seen faces comes within CLEAR of the frame's words or its panel (the faces as their
 * seen nodes, each with half a cell round it), where no stem for its name can stand inside the
 * frame, or where too little of it is in the frame (SEEN_MIN); of the rest those the frame's sides leave
 * whole (CUT_MAX) come first and the most seen of them before the others, and the blocks ruled out follow,
 * named ones first, then the least in the way (for a frame that leaves too few: a low wide window, where the
 * words and the panel take up most of the frame's height). `ok`: the blocks not ruled out and whole. `at`: where each
 * block's name stands (wide photograph): over the top of the block, or, where that is outside the frame,
 * over the seen node of its roof nearest to it inside the frame. `measured`: the panel was there to
 * measure (it comes once the frame has a reading). `still`: the boxes all this rests on, rounded, to
 * tell when the page has stopped moving. Null where the frame is not on a page that can be measured.
 */
const castOn = (canvas: HTMLCanvasElement, crop: ArrayLike<number>, map: ArrayLike<number>) => {
	const host = canvas.closest('.scene, [data-film]');
	const W = canvas.clientWidth;
	const H = canvas.clientHeight;
	if (!host || W < 2 || H < 2) return null;
	// the page's boxes in the canvas's own CSS pixels (the frame may be scaled a little as it comes in)
	const cb = canvas.getBoundingClientRect();
	const sx = cb.width / W;
	const sy = cb.height / H;
	const local = (x0: number, y0: number, x1: number, y1: number): Box => [
		(x0 - cb.left) / sx - CLEAR,
		(y0 - cb.top) / sy - CLEAR,
		(x1 - cb.left) / sx + CLEAR,
		(y1 - cb.top) / sy + CLEAR
	];
	const boxes: Box[] = [];
	// the words: the lines they are set in, together
	let wx0 = Infinity;
	let wy0 = Infinity;
	let wx1 = -Infinity;
	let wy1 = -Infinity;
	for (const el of host.querySelectorAll('.words > *')) {
		const rg = document.createRange();
		rg.selectNodeContents(el);
		for (const r of rg.getClientRects()) {
			if (r.width < 1 || r.height < 1) continue;
			wx0 = Math.min(wx0, r.left);
			wy0 = Math.min(wy0, r.top);
			wx1 = Math.max(wx1, r.right);
			wy1 = Math.max(wy1, r.bottom);
		}
	}
	if (wx1 > wx0) boxes.push(local(wx0, wy0, wx1, wy1));
	const panel = host.querySelector('.panel .readout') ?? host.querySelector('.panel');
	if (panel) {
		const r = panel.getBoundingClientRect();
		boxes.push(local(r.left, r.top, r.right, r.bottom));
	}
	const toCss = (w: V): V => [(((w[0] - map[0]) / map[2] - crop[0]) / crop[2]) * W, (((w[1] - map[1]) / map[3] - crop[1]) / crop[3]) * H];
	const inside = (c: V) => c[0] >= NAME_EDGE && c[0] <= W - NAME_EDGE && c[1] >= 0 && c[1] <= H;
	const at = new Map<number, V>();
	for (const b of [TARGET, ...CANDIDATES]) {
		const from = NAME_FROM[b];
		const top = from ? node(faceIndex(b, from[0]), from[1], from[2]) : crown(b);
		const c = toCss(top);
		if (inside(c)) {
			at.set(b, top);
			continue;
		}
		const roof = faceIndex(b, 2);
		let best: V | null = null;
		let far = Infinity;
		for (const [k, i, j] of seenNodes(b)) {
			if (k !== roof) continue;
			const p = node(k, i, j);
			const q = toCss(p);
			const d = Math.abs(q[0] - c[0]);
			if (inside(q) && d < far) {
				far = d;
				best = p;
			}
		}
		if (best) at.set(b, best);
	}
	const FACES = faces();
	const rows = CANDIDATES.map((b) => {
		let seen = 0;
		let hit = 0;
		let all = 0;
		let cut = 0;
		for (const [k, i, j] of seenNodes(b)) {
			// the part of the face the node stands for: half a cell round it, up to the face's edges
			const n = FACES[k].n;
			const [ci, cj] = [Math.round(i), Math.round(j)];
			const [u0, u1, v0, v1] = [Math.max(0, ci - 0.5), Math.min(n[0], ci + 0.5), Math.max(0, cj - 0.5), Math.min(n[1], cj + 0.5)];
			const q = [toCss(node(k, u0, v0)), toCss(node(k, u1, v0)), toCss(node(k, u1, v1)), toCss(node(k, u0, v1))];
			const area = 0.5 * Math.abs(q.reduce((s, p, m) => s + p[0] * q[(m + 1) % 4][1] - q[(m + 1) % 4][0] * p[1], 0));
			const xs = q.map((p) => p[0]);
			const ys = q.map((p) => p[1]);
			// only what is inside the frame can be covered (a near block's base runs below the photograph)
			const [x0, x1, y0, y1] = [Math.max(0, Math.min(...xs)), Math.min(W, Math.max(...xs)), Math.max(0, Math.min(...ys)), Math.min(H, Math.max(...ys))];
			const p = toCss(node(k, i, j));
			all += area;
			if (p[0] < 0 || p[0] > W) cut += area;
			if (p[0] >= 0 && p[0] <= W && p[1] >= 0 && p[1] <= H) seen += area;
			if (x1 > x0 && y1 > y0 && boxes.some((r) => x1 > r[0] && x0 < r[2] && y1 > r[1] && y0 < r[3])) hit += area;
		}
		return { b, seen, hit, named: at.has(b), whole: cut <= all * CUT_MAX };
	});
	const good = rows.filter((x) => x.named && x.hit === 0 && x.seen >= SEEN_MIN).sort((x, y) => Number(y.whole) - Number(x.whole) || y.seen - x.seen);
	const rest = rows.filter((x) => !good.includes(x)).sort((x, y) => Number(y.named) - Number(x.named) || x.hit - y.hit || y.seen - x.seen);
	const still = [W, H, ...boxes.flat(), ...Array.from(crop, (v) => v * 1000), ...Array.from(map, (v) => v * 1000)].map((v) => Math.round(v / 4)).join(' ');
	return { list: [...good, ...rest].map((x) => x.b), ok: new Set(good.filter((x) => x.whole).map((x) => x.b)), at, measured: !!panel, still, px: toCss, W };
};

/** Where a's strokes leave a source from: its own list, or else eight of its seen nodes spread over the
 *  faces turned toward the target (the wall on the target's side and the roof). */
const fromOf = (b: number): V[] => {
	if (FROM[b]) return FROM[b].map(([kind, i, j]) => node(faceIndex(b, kind), i, j));
	const FACES = faces();
	const side = crown(b)[0] < crown(TARGET)[0] ? 1 : 0;
	const all = seenNodes(b).filter(([k]) => FACES[k].kind === side || FACES[k].kind === 2);
	return Array.from({ length: NS }, (_, q) => {
		const [k, i, j] = all[Math.min(all.length - 1, Math.floor(((q + 0.5) * all.length) / NS))];
		return node(k, i, j);
	});
};

export const transfer = (way: Way): Pick<Scene, 'frag' | 'create'> => {
	let text = '';
	return {
		get frag() {
			return (text ||= frag(way));
		},
		create(gl, prog, _shown, again) {
			const FACES = faces();
			const u = U(gl, prog);
			const real = gl !== noGL;
			const r_ = rng(57113 + way.charCodeAt(0));
			const roles = new Float32Array(28);
			const land = new Float32Array(NL * 4).fill(-1);
			const landW = new Float32Array(NL);
			const reads = new Float32Array(NM * 4);
			const readP = new Float32Array(NM * 3);
			const tagAt = new Float32Array(24);
			const tagRow = new Float32Array(16);
			// The cast (setCast, below): the usual one until the page can be measured, then what the page
			// leaves (castOn); the frame is built again when the phone turns, and the cast with it.
			let sources: number[] = [];
			let source = 0;
			let gone = false;

			// The target's read nodes.
			READ.forEach(([kind, i, j], n) => {
				const k = faceIndex(TARGET, kind);
				reads.set([k, i / FACES[k].n[0], j / FACES[k].n[1], 9], n * 4);
				readP.set(boxP(k, i, j), n * 3);
			});

			// Names: the target, and its source (or each of them), each from the top of its block (or where
			// the page, once measured, says it stands: `castOn`).
			const tags: { b: number; kind: number }[] = [];
			let nameAt = new Map<number, V>();
			// Names that would run into each other are set apart along their row, each kept inside the frame
			// (once the page is measured: `place`, the frame's width and the photograph-to-frame map, in CSS
			// pixels). True where that moved any of them.
			const tagDx = new Float32Array(6);
			let place: { px: (w: V) => V; W: number } | null = null;
			const spread = () => {
				const was = tagDx.join(' ');
				tagDx.fill(0);
				if (place && named) {
					const { px, W } = place;
					// each name's box as tagPlace sets it
					const row = tags
						.map((x, i) => {
							const note = x.kind !== 2;
							const r = x.kind === 1 ? 2 : 0;
							const half = Math.max(tagRow[r * 4], note ? tagRow[(r + 1) * 4] : 0) * 0.25;
							const h = note ? 32 : 14;
							const base = px([tagAt[i * 4], tagAt[i * 4 + 1]]);
							const foot = Math.min(Math.max(px([tagAt[i * 4], SKY])[1] - 4, NAME_TOP + h), base[1] - 24);
							const lo = 16 + half;
							const hi = Math.max(lo, W - 16 - half);
							return { i, x: base[0], at: clamp(base[0], lo, hi), half, top: foot - h, foot, lo, hi };
						})
						.sort((a, b) => a.at - b.at);
					const meet = (k: number) => row[k - 1].top < row[k].foot && row[k].top < row[k - 1].foot;
					const apart = (k: number) => row[k - 1].half + TAG_GAP + row[k].half;
					// left to right, each clear of the one before it in the same row; then back from the right
					// edge, each clear of the one after it; then the left edge
					for (let k = 1; k < row.length; k++) if (meet(k)) row[k].at = Math.max(row[k].at, row[k - 1].at + apart(k));
					for (let k = row.length - 1; k >= 0; k--) {
						row[k].at = Math.min(row[k].at, row[k].hi);
						if (k < row.length - 1 && meet(k + 1)) row[k].at = Math.min(row[k].at, row[k + 1].at - apart(k + 1));
					}
					for (const t of row) tagDx[t.i] = (Math.max(t.at, t.lo) - t.x) / W;
				}
				return tagDx.join(' ') !== was;
			};
			const nameAll = () => {
				tags.length = 0;
				tags.push({ b: TARGET, kind: 1 }, ...sources.map((b) => ({ b, kind: way === 'b' ? 2 : 0 })));
				tagAt.fill(0);
				tags.forEach((x, i) => {
					const from = NAME_FROM[x.b];
					const at = nameAt.get(x.b) ?? (from ? node(faceIndex(x.b, from[0]), from[1], from[2]) : crown(x.b));
					tagAt.set([at[0], at[1], x.kind, 0], i * 4);
				});
				spread();
			};
			let tex: WebGLTexture | null = null;
			let lang: Lang | '' = '';
			let named = false;
			const names = (l: Lang) => {
				if (!real || l === lang) return;
				lang = l;
				const draw = () => {
					// the frame may have been let go (or another language asked for) while the fonts came
					if (gone || lang !== l || !tex) return;
					const { cv, widths } = drawNames(l);
					widths.forEach((w, i) => (tagRow[i * 4] = w));
					const was = gl.getParameter(gl.ACTIVE_TEXTURE);
					gl.activeTexture(gl.TEXTURE7);
					gl.bindTexture(gl.TEXTURE_2D, tex);
					gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
					gl.generateMipmap(gl.TEXTURE_2D);
					gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
					gl.activeTexture(was);
					named = true;
					spread();
					// a frame held still draws again only when asked: the names come after its first frame
					again?.();
				};
				const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
				const family = l === 'ko' ? 'Pretendard Variable' : 'Instrument Sans Variable';
				if (fonts)
					Promise.all([fonts.load(`600 28px '${family}'`, NAMES[l].join('')), fonts.load(`400 28px '${family}'`, NAMES[l].join(''))])
						.catch(() => {})
						.then(draw);
				else draw();
			};
			if (real) {
				gl.activeTexture(gl.TEXTURE7);
				tex = gl.createTexture();
				gl.bindTexture(gl.TEXTURE_2D, tex);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
				gl.activeTexture(gl.TEXTURE0);
				gl.uniform1i(u('uTag'), 7);
				gl.uniform2f(u('uTagSize'), TAG_W, TAG_H);
				gl.uniform3fv(u('uReadP[0]'), readP);
			}

			const tl = faceIndex(TARGET, 0);
			const tr = faceIndex(TARGET, 1);
			const tt = faceIndex(TARGET, 2);

			// a: the strokes, source node to target node, paired left to right so they do not cross much.
			const strokes: { A: V; B: V; C: V; P: V3; start: number }[] = [];
			const s0 = new Float32Array(NS * 4);
			const s1 = new Float32Array(NS * 4);
			const sa = new Float32Array(NS);
			const stroke = () => {
				strokes.length = 0;
				const from = fromOf(source).sort((a, b) => a[0] - b[0]);
				const to = (
					[
						[tl, 1, 1],
						[tl, 3, 3],
						[tl, 4, 5],
						[tt, 4, 2],
						[tr, 2, 1],
						[tr, 4, 1],
						[tr, 6, 2],
						[tr, 8, 1]
					] as const
				)
					.map(([k, i, j]) => ({ at: node(k, i, j), p: boxP(k, i, j) }))
					.sort((a, b) => a.at[0] - b.at[0]);
				from.forEach((s, i) => {
					const A = iso(s);
					const C = iso(to[i].at);
					const dist = Math.hypot(C[0] - A[0], C[1] - A[1]);
					const B: V = [(A[0] + C[0]) / 2, Math.min(A[1], C[1]) - 0.04 - 0.2 * dist];
					strokes.push({ A, B, C, P: to[i].p, start: 0.13 * ((i * 5) % NS) });
				});
				strokes.forEach((s, i) => s0.set([s.A[0], s.A[1], s.C[0], s.C[1]], i * 4));
				if (real) gl.uniform4fv(u('uS0[0]'), s0);
			};

			// b: one round's flights, source nodes to target nodes, each from and to where it is seen.
			const flights: Flight[] = [];
			let mainFlights = 0;
			/** Where the move goes with the page's scroll: the flights are drawn from a run of numbers of their own, so they are
			 *  the same ones whenever the frame is built. */
			let scrolled = false;
			const launch = () => {
				const r = scrolled ? rng(57113 + sources.reduce((a, b) => a * 31 + b, 0)) : r_;
				flights.length = 0;
				const top = iso(crown(TARGET));
				const hub: V = [top[0], top[1] - 0.05];
				const onTarget = seenNodes(TARGET);
				const onSource = new Map(sources.map((b) => [b, seenNodes(b)]));
				const pick = (list: V3[]) => list[Math.floor(r() * list.length)];
				const make = (b: number, at: number, strength: number) => {
					const [ks, is, js] = pick(onSource.get(b)!);
					const s = iso(node(ks, is, js));
					const [kt, it, jt] = pick(onTarget);
					const ti = iso(node(kt, it, jt));
					// each source sends its own stream: up over its roof, across to a point over the target where
					// the streams gather, and down onto the target
					const top = iso(crown(b));
					const c1: V = [top[0] + (r() - 0.5) * 0.025, top[1] - 0.07 - 0.02 * r()];
					const c2: V = [hub[0] + (r() - 0.5) * 0.02, hub[1] - 0.015 * r()];
					// every flight lands before the target is let go (LEAVE), never on a fading block or across the turn of the round
					const dur = Math.min(2.2 + 0.8 * r(), LEAVE - at);
					flights.push({ s, t: ti, tp: boxP(kt, it, jt), c1, c2, at, dur, size: 1.1 + 0.6 * r(), strength });
				};
				sources.forEach((b, o) => {
					for (let i = 0; i < 14; i++) make(b, 0.12 * o + 1.0 * r(), 1);
				});
				// While the round holds, what the sources keep learning still comes in, a little at a time.
				if (!scrolled) for (let i = 0; i < 14; i++) make(sources[Math.floor(r() * sources.length)], 5.6 + i * 0.3 + 0.3 * r(), 0.5);
				flights.sort((a, b) => a.at - b.at);
				mainFlights = flights.filter((f) => f.strength === 1).length;
			};
			const p0 = new Float32Array(NP * 4);
			const p1 = new Float32Array(NP * 4);

			// c: the faces of the source and the target, corner by corner.
			const facesOf = (b: number) => ([0, 1, 2] as const).map((kind) => FACES[faceIndex(b, kind)]);
			const toF = facesOf(TARGET);
			let fromF = toF;
			const fly = new Float32Array(27);
			const flyN = new Float32Array(6);
			const quad = new Float64Array(8);
			const centre = (fs: typeof fromF): V => {
				const all = fs.flatMap((f) => f.q);
				return [all.reduce((a, p) => a + p[0], 0) / all.length, all.reduce((a, p) => a + p[1], 0) / all.length];
			};
			const ct = centre(toF);
			let cs = ct;
			const copy = () => {
				fromF = facesOf(source);
				fromF.forEach((f, j) => flyN.set(f.n, j * 2));
				cs = centre(fromF);
				if (real) {
					gl.uniform2fv(u('uFlyN[0]'), flyN);
					gl.uniform1f(u('uSrc'), source);
				}
			};
			/** The copy's faces: moved `move` of the way (0 on the source … 1 on the target), shaped `shape` of
			 * the way to the target's size and lean, lifted by `lift` (photograph heights). It moves and
			 * changes as one piece: every corner keeps to the block's centre. */
			const flyAt = (move: number, shape: number, lift: number) => {
				const mx = cs[0] + (ct[0] - cs[0]) * move;
				const my = cs[1] + (ct[1] - cs[1]) * move - lift;
				for (let j = 0; j < 3; j++) {
					const a = fromF[j].q;
					const b = toF[j].q;
					for (let i = 0; i < 4; i++) {
						const ox = a[i][0] - cs[0] + (b[i][0] - ct[0] - (a[i][0] - cs[0])) * shape;
						const oy = a[i][1] - cs[1] + (b[i][1] - ct[1] - (a[i][1] - cs[1])) * shape;
						quad[i * 2] = mx + ox;
						quad[i * 2 + 1] = my + oy;
					}
					backInto(fly, j * 9, quad);
				}
			};

			/** Learn on these blocks (best first; b takes two, a and c one): what each way draws from them. A
			 *  cast that comes in place of another comes on over a moment (`castT`, the film's time then). */
			let nowT = 0;
			let castT = -Infinity;
			const setCast = (list: number[], fade = true) => {
				sources = list.slice(0, way === 'b' ? 2 : 1);
				source = sources[0];
				castT = fade ? nowT : -Infinity;
				nameAll();
				if (way === 'a') stroke();
				else if (way === 'b') launch();
				else copy();
			};
			const usual = uprightNow() ? CAST_UPRIGHT : CAST_WIDE;
			setCast(usual, false);
			// The page is looked at now and then (twice a second at most) and the cast chosen from what it
			// leaves: the usual blocks where they are clear, the best of the rest for any that are not, and
			// each name where it can stand. Only a page that has held still since it was last looked at is
			// read (the frame and its words come in moving, and a window may be in the middle of changing),
			// so the cast is the same however the page came to stand as it does. A frame held still draws
			// only when asked, so it asks again until the page has stood still once.
			const canvas = real && typeof HTMLCanvasElement !== 'undefined' && gl.canvas instanceof HTMLCanvasElement ? gl.canvas : null;
			const cropAt = canvas && gl.getUniformLocation(prog, 'uCrop');
			const mapAt = canvas && gl.getUniformLocation(prog, 'uMap');
			let looked = -Infinity;
			let stood = '';
			let tries = 0;
			let retry: ReturnType<typeof setTimeout> | undefined;
			const later = () => {
				if (tries++ >= 40) return;
				clearTimeout(retry);
				retry = setTimeout(() => {
					looked = -Infinity;
					if (!gone) again?.();
				}, 300);
			};
			const look = () => {
				const now = performance.now();
				if (!canvas || !cropAt || !mapAt || now - looked < 500) return;
				looked = now;
				const got = castOn(canvas, gl.getUniform(prog, cropAt), gl.getUniform(prog, mapAt));
				if (!got) return;
				const was = stood;
				stood = got.still;
				if (!got.measured || got.still !== was) return later();
				tries = 0;
				const keep = usual.filter((b) => got.ok.has(b));
				const next = [...keep, ...got.list.filter((b) => !keep.includes(b))].slice(0, sources.length);
				const key = (m: Map<number, V>) => [TARGET, ...next].map((b) => m.get(b)?.join(' ') ?? '').join(',');
				const sameNames = key(got.at) === key(nameAt);
				nameAt = got.at;
				place = { px: got.px, W: got.W };
				if (!next.every((b) => sources.includes(b))) setCast(next);
				else if (!sameNames) nameAll();
				else if (!spread()) return;
				again?.();
			};

			// The panel: the target's load, read where it is read, and the forecast for it.
			const SIGMA = 0.07;
			const THETA = 0.5;
			const past = ring(48, 0.5);
			const truth = (t: number) => clamp(0.52 + 0.24 * Math.sin(0.4 * t + 1.1) + 0.08 * Math.sin(1.13 * t + 0.4));
			let noise = 0;
			let acc = 0;
			/** The last reading drawn on the panel, and when: the forecast starts from it. */
			let lastT = 0;
			let lastV = 0.5;
			/** How much of the move has come in (0 the target alone … 1 the model moved and tuned). */
			let moved = 0;
			const SPAN = 8;

			return warm({
				frame(t, dt, _clip, _filmed, _read, told) {
					nowT = t;
					if (told !== undefined && !scrolled) {
						scrolled = true;
						if (way === 'b') launch();
					}
					if (real) look();
					const still = told === undefined && dt === 0;
					const tau = told !== undefined ? toldAt(told) : still ? 9 : roundAt(t);
					noise += -THETA * noise * dt + SIGMA * Math.sqrt(2 * THETA * Math.max(dt, 0)) * gauss(r_);
					acc += dt;
					if (acc >= 0.25) {
						acc = 0;
						lastT = t;
						lastV = clamp(truth(t) + noise);
						past.push(lastV);
					}
					// the target is let go at the end of the round, before the next move
					const leave = still ? 1 : 1 - ease((tau - LEAVE) / 1.0);
					let fill = 0;
					land.fill(-1);
					landW.fill(0);
					if (way === 'a') {
						for (let i = 0; i < NS; i++) {
							const s = strokes[i];
							let head = 0,
								tail = 0,
								alpha = 0;
							if (still) {
								head = 1;
								alpha = 0.4;
							} else {
								// the move, then a stroke now and then while the round holds
								const k = tau >= 5.6 && tau < 12.2 ? Math.floor((tau - 5.6) / 1.4) : -1;
								const late = k >= 0 && k % NS === i ? tau - 5.6 - k * 1.4 : -1;
								const x = late >= 0 ? late : tau - s.start;
								alpha = late >= 0 ? 0.5 : 0.8;
								head = ease3(x / 1.05);
								tail = ease3((x - 0.8) / 0.9);
								if (x < 0 || tail >= 1) alpha = 0;
								const since = late >= 0 ? late - 1.05 : tau - s.start - 1.05;
								if (since >= 0) {
									land[i * 4] = s.P[0];
									land[i * 4 + 1] = s.P[1];
									land[i * 4 + 2] = s.P[2];
									land[i * 4 + 3] = since;
									landW[i] = (late >= 0 ? 0.6 : 1) * leave;
								}
							}
							s1[i * 4] = s.B[0];
							s1[i * 4 + 1] = s.B[1];
							s1[i * 4 + 2] = head;
							s1[i * 4 + 3] = tail;
							sa[i] = alpha;
						}
						fill = still ? 1 : ease((tau - 3.4) / 1.2);
						moved = still ? 1 : clamp((tau - 1.2) / 3) * leave;
						if (real) {
							gl.uniform4fv(u('uS1[0]'), s1);
							gl.uniform1fv(u('uSA[0]'), sa);
						}
					} else if (way === 'b') {
						// the swarm, then the trickle
						const at = still ? 1.9 : tau;
						let n = 0;
						let x0 = 9,
							y0 = 9,
							x1 = -9,
							y1 = -9;
						let landed = 0;
						let li = 0;
						for (const f of flights) {
							const x = (at - f.at) / f.dur;
							if (f.strength === 1 && x >= 1) landed++;
							const since = (x - 1) * f.dur;
							if (since >= 0 && since < 0.7 && li < NL) {
								land[li * 4] = f.tp[0];
								land[li * 4 + 1] = f.tp[1];
								land[li * 4 + 2] = f.tp[2];
								land[li * 4 + 3] = since;
								landW[li] = f.strength * leave;
								li++;
							}
							if (x <= 0 || x >= 1 || n >= NP) continue;
							// on its curve now, and a moment before (the mote is drawn a little long along its way)
							const e = ease3(x);
							const m = 1 - e;
							const ax = m * m * m * f.s[0] + 3 * m * m * e * f.c1[0] + 3 * m * e * e * f.c2[0] + e * e * e * f.t[0];
							const ay = m * m * m * f.s[1] + 3 * m * m * e * f.c1[1] + 3 * m * e * e * f.c2[1] + e * e * e * f.t[1];
							const e2 = ease3(Math.max(0, x - 0.002));
							const m2 = 1 - e2;
							const bx = m2 * m2 * m2 * f.s[0] + 3 * m2 * m2 * e2 * f.c1[0] + 3 * m2 * e2 * e2 * f.c2[0] + e2 * e2 * e2 * f.t[0];
							const by = m2 * m2 * m2 * f.s[1] + 3 * m2 * m2 * e2 * f.c1[1] + 3 * m2 * e2 * e2 * f.c2[1] + e2 * e2 * e2 * f.t[1];
							const fade = Math.min(1, x / 0.12, (1 - x) / 0.08) * f.strength * 0.8;
							p0[n * 4] = ax;
							p0[n * 4 + 1] = ay;
							p0[n * 4 + 2] = bx - ax;
							p0[n * 4 + 3] = by - ay;
							p1[n * 4] = fade;
							p1[n * 4 + 1] = f.size;
							x0 = Math.min(x0, ax, bx);
							y0 = Math.min(y0, ay, by);
							x1 = Math.max(x1, ax, bx);
							y1 = Math.max(y1, ay, by);
							n++;
						}
						for (let i = n; i < NP; i++) p1[i * 4] = 0;
						fill = still ? 1 : landed / mainFlights;
						moved = still ? 1 : fill * leave;
						if (real) {
							gl.uniform4fv(u('uP0[0]'), p0);
							gl.uniform4fv(u('uP1[0]'), p1);
							const pad = 0.02;
							gl.uniform4f(u('uPBox'), x0 - pad, y0 - pad, x1 + pad, y1 + pad);
						}
					} else {
						// lift (0–0.7 s), cross (0.7–2.5), settle (2.5–2.9); then the tuning
						let on = 0;
						let e = 0;
						let shape = 0;
						let lift = 0;
						if (still) {
							on = 0.5;
							e = 0.45;
							shape = 0.8;
							lift = 0.06;
						} else if (tau >= 0 && tau < 2.95) {
							const up = ease(tau / 0.7);
							const go = ease3((tau - 0.7) / 1.8);
							const settle = ease((tau - 2.5) / 0.4);
							e = go;
							// it takes the target's size in the first half of the crossing
							shape = ease((tau - 0.6) / 1.1);
							lift = (0.03 * up + 0.07 * Math.sin(Math.PI * go)) * (1 - settle);
							on = Math.min(1, tau / 0.25) * (1 - ease((tau - 2.75) / 0.2));
						}
						// held still: half tuned, so both the copied forecast and the tuned one show
						const tune = still ? 0.42 : clamp((tau - 3.0) / 3.6);
						if (real) {
							// the copy's faces only while it is in the air
							if (on > 0) {
								flyAt(e, shape, lift);
								gl.uniform3fv(u('uFly[0]'), fly);
							}
							gl.uniform1f(u('uFlyOn'), on);
							gl.uniform1f(u('uTune'), tune);
							gl.uniform1f(u('uBend'), still ? 0 : Math.sin(Math.PI * tune) * (tau < 12 ? 1 : 0));
						}
						fill = still ? 1 : tau >= 2.75 ? 1 : 0;
						moved = still ? 1 : clamp((tau - 2.75) / 3) * leave;
					}
					// The target's readings: one comes in now and then; while it is tuned they all do.
					for (let i = 0; i < NM; i++) {
						let since: number;
						if (still) since = 9;
						else if (told === undefined && tau >= 3.2 && tau < 5.6) since = tau - 3.2 - 0.35 * i;
						else {
							const every = 3.1;
							since = (((t + i * 0.83 * every) % (every * NM)) + every * NM) % (every * NM);
						}
						reads[i * 4 + 3] = since;
					}
					// a cast that came in place of another comes on, its skin and its names, over 0.6 s
					const show = still ? 1 : clamp((t - castT) / 0.6);
					roles.fill(0);
					for (const b of sources) {
						roles[b * 4] = 1;
						roles[b * 4 + 1] = show;
						roles[b * 4 + 2] = way === 'b' ? 0.7 : 1;
					}
					roles[TARGET * 4] = 2;
					roles[TARGET * 4 + 1] = 1;
					roles[TARGET * 4 + 2] = leave;
					for (let i = 0; i < tags.length; i++) tagAt[i * 4 + 3] = named ? (tags[i].b === TARGET ? 1 : show) : 0;
					if (real) {
						gl.uniform1f(u('uDpr'), Math.min(devicePixelRatio || 1, 2));
						gl.uniform4fv(u('uRole[0]'), roles);
						gl.uniform4fv(u('uLand[0]'), land);
						gl.uniform1fv(u('uLandW[0]'), landW);
						gl.uniform4fv(u('uRead4[0]'), reads);
						gl.uniform1f(u('uFill'), fill);
						gl.uniform4fv(u('uTagAt[0]'), tagAt);
						gl.uniform1fv(u('uTagDx[0]'), tagDx);
						gl.uniform4fv(u('uTagRow[0]'), tagRow);
					}
				},
				reading(l) {
					names(l);
					// What the target alone can say: its few readings hold the daily shape loosely. What the
					// moved model says: the shape learned on the source, kept to the target's level. Both start
					// from the last reading and go back to the day's shape as they look further ahead.
					const sd = 0.17 + (0.045 - 0.17) * moved;
					const off = lastV - truth(lastT);
					const ahead: number[] = [];
					const spread: number[] = [];
					for (let k = 0; k <= 16; k++) {
						const h = (SPAN * k) / 16;
						const back = Math.exp(-THETA * h);
						const bias = (1 - moved) * 0.1 * Math.sin(0.4 * (lastT + h) + 2.3) * (1 - back);
						ahead.push(clamp(truth(lastT + h) + off * back + bias));
						spread.push(1.64 * sd * Math.sqrt(1 - Math.exp(-2 * THETA * (h + 1.3))));
					}
					const pct = Math.round(spread[16] * 100);
					return {
						title:
							l === 'ko'
								? way === 'b'
									? '예측할 건물의 지금까지 부하와 예측, 주변 두 동을 학습한 모델로'
									: '예측할 건물의 지금까지 부하와 예측, 다른 한 동을 학습한 모델로'
								: way === 'b'
									? 'Load of the target block and its forecast, by a model learned on two blocks around it'
									: 'Load of the target block and its forecast, by a model learned on the source block',
						rows:
							l === 'ko'
								? [
										['예측할 건물의 측정 지점', `${NM}곳`],
										['예측 범위', `±${pct}%`]
									]
								: [
										['Read on the target', `${NM} points`],
										['Forecast spread', `±${pct}%`]
									],
						chart: { kind: 'forecast', past: past.values.slice(), ahead, spread, now: 0.6 }
					};
				},
				dispose() {
					gone = true;
					clearTimeout(retry);
					if (tex && real) gl.deleteTexture(tex);
					tex = null;
				}
			} satisfies Run);
		}
	};
};

/** Which way the address asks for ('' none). */
export const wayOf = (): Way | '' => {
	if (typeof location === 'undefined') return '';
	const q = new URLSearchParams(location.search);
	const v = q.get('ai') ?? '';
	// (where the stories go with the page's scroll, c is another frame altogether, ai-blinds.ts, and this one never)
	if (v === 'c' && q.get('by') === 'scroll') return '';
	return v === 'a' || v === 'b' || v === 'c' ? v : '';
};

/** What each way shows, for someone who cannot see it. */
export const aiTrialAlt: Record<Way, { en: string; ko: string }> = {
	a: {
		en: 'Apartment blocks of a city seen from above. One block, named Source, wears a fine blue triangle mesh on its walls and roof, each cell tinted by its load. Thin strokes of light leave its nodes and cross to another block, named Target, which has only a dashed outline and four marked points; from where each stroke lands, its mesh fills in as small dots.',
		ko: '위에서 본 도시의 아파트 여러 동. ‘학습한 건물’이라 적힌 한 동은 벽과 지붕이 가는 푸른 삼각 격자로 덮여 있고, 칸마다 부하만큼 푸르게 물들어 있다. 그 꼭짓점에서 가는 빛의 선이 뻗어 나와 점선 윤곽과 표시된 네 점만 있는 ‘예측할 건물’로 건너가고, 선이 닿은 자리에서부터 그 건물의 격자가 작은 점으로 채워진다.'
	},
	b: {
		en: 'Apartment blocks of a city seen from above. Two blocks, each named Source, wear fine blue triangle meshes on their walls and roofs, each cell tinted by its load. Small points of light rise from them, gather above another block, named Target, which has only a dashed outline and four marked points, and settle on it, filling its mesh cell by cell.',
		ko: '위에서 본 도시의 아파트 여러 동. ‘학습한 건물’이라 적힌 두 동은 벽과 지붕이 가는 푸른 삼각 격자로 덮여 있고, 칸마다 부하만큼 푸르게 물들어 있다. 거기서 작은 빛의 점들이 떠올라 점선 윤곽과 표시된 네 점만 있는 ‘예측할 건물’ 위에 모였다가 내려앉으며, 그 건물의 격자를 한 칸씩 채운다.'
	},
	c: {
		en: 'Apartment blocks of a city seen from above. One block, named Source, wears a fine blue triangle mesh on its walls and roof, each cell tinted by its load. A copy of the mesh lifts off, crosses to another block, named Target, which has only a dashed outline and four marked points, and takes its shape; then, spreading out from the four points, its colours turn to the target’s own.',
		ko: '위에서 본 도시의 아파트 여러 동. ‘학습한 건물’이라 적힌 한 동은 벽과 지붕이 가는 푸른 삼각 격자로 덮여 있고, 칸마다 부하만큼 푸르게 물들어 있다. 똑같은 격자 하나가 떠올라 점선 윤곽과 표시된 네 점만 있는 ‘예측할 건물’로 건너가 그 모양에 맞춰 자리 잡고, 이어 네 점에서부터 바깥으로 그 건물 고유의 빛깔로 바뀐다.'
	}
};
/** b's photograph, before anything is laid on the blocks. */
export const aiTransferPhotoAlt = {
	en: 'Pale apartment blocks round a street junction, seen from a rooftop under an overcast sky. Beyond them the city runs to the horizon.',
	ko: '흐린 하늘 아래 옥상에서 내려다본 도시. 교차로 둘레에 밝은 빛깔의 아파트가 여러 동 서 있고, 그 너머로 건물들이 지평선까지 이어진다.'
};
