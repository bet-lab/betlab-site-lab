// AI-driven forecasting and control, as transfer learning. A model learned on a block with a long
// record of its load is moved to a block that has only a few readings, and fills in the rest of that
// block. Each block the model works on is drawn the way the model holds it: a triangulated skin on
// its walls and roof, laid on each face in the photograph's own perspective (ai-blocks.ts) and hidden
// where a nearer block stands in front of it. The source's skin is full: every node read, every cell
// coloured by its load. The target has its outline and a few read nodes; what it gets from the source
// fills in the rest, drawn as dots (a forecast, not a reading). Three ways of showing the move, chosen
// by the address (?ai=a|b|c):
//   a  one source, one target. Strokes grow from nodes of the source over to nodes of the target and
//      die away; the target's skin spreads over its walls from where each lands.
//   b  five sources, one target. What the sources know lifts off them as particles that drift up,
//      gather over the target and settle on it; the target's skin is assembled cell by cell as they
//      come in.
//   c  one source, one target. A copy of the source's skin lifts off, crosses to the target and takes
//      its shape; then it bends to the target's few readings and its colours turn to the target's own
//      from them outward (fine-tuning).
// The panel draws the target's load and its forecast: its spread is wide while the target has only its
// own few readings and narrows once the model is moved.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { U, clamp, gauss, noGL, ring, rng, warm, type Run, type Scene } from '../types.js';
import { FACES, MESH_GLSL, crown, faceIndex, invert, node, squareTo, type M3 } from './ai-blocks.js';

export type Way = 'a' | 'b' | 'c';

const ISO = 16 / 9;
type V = [number, number];
type V3 = [number, number, number];
const iso = (p: V): V => [p[0] * ISO, p[1]];

const SOURCE = 5;
const TARGET = 3;
const SOURCES_B = [1, 2, 4, 5, 6];
/** One round of the film: the move, the target filling in, a long hold, then the target is let go. */
const T0 = 2.2;
const ROUND = 14;
const NS = 8;
const NL = 12;
const NP = 64;
const NM = 4;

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
	const f = FACES[k];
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
// names: xy where (wide photograph), z the row of the name texture, w how much it shows
uniform vec4 uTagAt[6];
uniform vec4 uTagRow[4]; // x the row's ink width, in texture pixels
uniform vec2 uTagSize;
${way === 'a' ? `uniform vec4 uS0[${NS}]; uniform vec4 uS1[${NS}]; uniform float uSA[${NS}];` : ''}
${way === 'b' ? `uniform vec4 uP0[${NP}]; uniform vec4 uP1[${NP}]; uniform vec4 uPBox;` : ''}
${way === 'c' ? 'uniform vec3 uFly[9]; uniform vec2 uFlyN[3]; uniform float uFlyOn; uniform float uTune; uniform float uBend;' : ''}
${MESH_GLSL}
const float ISO = ${ISO.toFixed(6)};
float haloGate(vec2 q) { return 1.0; }
vec2 isoOf(vec2 w) { return vec2(w.x * ISO, w.y); }
float pxIso() { return uCrop.w * uMap.w / uRes.y; }
vec2 toPx(vec2 w) {
	vec2 pp = (w - uMap.xy) / uMap.zw;
	vec2 uv = (pp - uCrop.xy) / uCrop.zw;
	return vec2(uv.x * uRes.x, uRes.y - uv.y * uRes.y);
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
// A dot in each triangle, as big as the forecast for it: the target's skin where it is forecast,
// not read. Gone where the cells are too small on the screen to hold one.
float dots(Skin s, float v) {
	vec2 g = fract(s.f);
	vec2 o = g - mix(vec2(1.0 / 3.0), vec2(2.0 / 3.0), s.tri.z);
	float r = length(inverse(s.Jf) * o);
	float cell = 1.0 / max(length(vec2(s.Jf[0].x, s.Jf[1].x)), length(vec2(s.Jf[0].y, s.Jf[1].y)));
	return cover(r, cell * (0.03 + 0.15 * v)) * smoothstep(5.0, 9.0, cell);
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
				c = stain(c, amt * 0.85, 0.22 + 0.7 * v, 252.0, 0.145, 0.82, 0.14);
				lines = max(lines, on * (0.5 * s.line + 0.95 * s.edge));
				spark = max(spark, on * s.node * 0.85);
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
				float v = mix(load(${SOURCE}.0 + FNk.z * 3.0, s.tri, uTime), load(float(id) + FNk.z * 3.0, s.tri, uTime), tuned);
				amt = on * got;
				c = stain(c, amt * 0.32, 0.2 + 0.6 * v, 252.0, 0.145, 0.82, 0.14);
				c = mix(c, ink, on * got * front * 0.3);
				c = mix(c, mix(ink, bright, 0.3), on * got * dots(s, v) * mix(0.45, 0.85, tuned));`
		: `				float v = load(float(id) + FNk.z * 3.0, s.tri, uTime);
				amt = on * got;
				c = stain(c, amt * 0.32, 0.2 + 0.6 * v, 252.0, 0.145, 0.82, 0.14);
				c = mix(c, mix(ink, bright, 0.3), on * got * dots(s, v) * 0.85);`
}
				// the outline is dashed while the target is still unknown
				vec2 gU = vec2(J[0].x, J[1].x), gV = vec2(J[0].y, J[1].y);
				float eu = min(uv.y, 1.0 - uv.y) / max(length(gV), 1e-6);
				float ev = min(uv.x, 1.0 - uv.x) / max(length(gU), 1e-6);
				float dash = step(0.42, fract((eu < ev ? s.f.x : s.f.y) + 0.21));
				lines = max(lines, on * (mix(0.8 * dash, 0.9, got) * s.edge + mix(0.13, 0.42, got) * s.line));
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
			lines = max(lines, cover(dpx, lw * 1.3 * taper) * drawn * uSA[i] * all_);
			glow = max(glow, exp(-dpx * dpx / (40.0 * uDpr * uDpr)) * drawn * uSA[i] * 0.4 * all_);
		}
	}`
		: ''
}
${
	way === 'b'
		? `	// The particles: each a short streak along its motion.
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
			spark = max(spark, cover(r, size * (1.0 - 0.45 * hh)) * b.x * (1.0 - 0.6 * hh) * all_);
			glow = max(glow, exp(-r * r / (size * size * 10.0)) * b.x * 0.5 * all_);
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
			float v = load(${SOURCE}.0 + float(j) * 3.0, s.tri, uTime);
			c = stain(c, uFlyOn * 0.55 * all_, 0.22 + 0.7 * v, 252.0, 0.145, 0.82, 0.14);
			lines = max(lines, uFlyOn * all_ * (0.6 * s.line + s.edge));
			spark = max(spark, uFlyOn * all_ * s.node * 0.8);
			glow = max(glow, uFlyOn * all_ * s.edge * 0.5);
			break;
		}
	}`
		: ''
}
	c = mix(c, ink, clamp(lines * 0.92, 0.0, 1.0));
	c = toSrgb(toLin(c) + toLin(ink) * glow * 0.3);
	c = mix(c, bright, clamp(spark, 0.0, 1.0));
	c = under(c, p);
	// The names: above the block they name, at a steady size on the screen.
	vec2 fp = gl_FragCoord.xy;
	float k14 = 14.0 / 28.0 * uDpr;
	for (int i = 0; i < 6; i++) {
		vec4 T = uTagAt[i];
		if (T.w <= 0.0) continue;
		int row = int(T.z + 0.5);
		// the target's name stands above it; a source's lies on its own roof
		vec2 base = toPx(T.xy);
		vec2 at = base + vec2(0.0, row == 1 ? 30.0 * uDpr : 0.0);
		// the target's name stands on a short stem from its roof
		if (row == 1) {
			float stem = cover(abs(fp.x - base.x), 0.5 * uDpr) * step(base.y + 3.0 * uDpr, fp.y) * step(fp.y, base.y + 20.0 * uDpr);
			c = mix(c, vec3(0.92), stem * 0.75 * T.w * all_);
		}
		float wpx = uTagRow[row].x;
		// kept inside the screen, with a margin
		float half_ = wpx * 0.5 * k14, edge_ = 16.0 * uDpr;
		at.x = clamp(at.x, edge_ + half_, max(edge_ + half_, uRes.x - edge_ - half_));
		vec2 l = (fp - at) / k14;
		vec2 tx = vec2(l.x + wpx * 0.5 + 16.0, float(row) * 64.0 + 32.0 - l.y);
		if (tx.x < 0.0 || tx.x > uTagSize.x || l.y < -32.0 || l.y > 32.0) continue;
		vec4 g = texture(uTag, tx / uTagSize);
		c = mix(c, g.rgb, g.a * T.w * all_);
	}
	o = vec4(finish(grain(c, max(amt, glow)), p), 1.0);
}`;

/** The names, one row each. */
const NAMES: Record<Lang, [string, string][]> = {
	en: [
		['Source', 'long record'],
		['Target', 'few readings'],
		['Source', ''],
		['Target', '']
	],
	ko: [
		['소스', '오래 쌓은 기록'],
		['타깃', '측정값 몇 개'],
		['소스', ''],
		['타깃', '']
	]
};

const TAG_W = 512;
const TAG_H = 256;

/** The name texture: white on clear, with a soft dark edge so it reads on a pale wall. */
const drawNames = (lang: Lang) => {
	const cv = document.createElement('canvas');
	cv.width = TAG_W;
	cv.height = TAG_H;
	const g = cv.getContext('2d')!;
	const widths: number[] = [];
	const family = lang === 'ko' ? `'Pretendard Variable', Pretendard, system-ui, sans-serif` : `'Instrument Sans Variable', system-ui, sans-serif`;
	NAMES[lang].forEach(([name, more], row) => {
		const y = row * 64 + 32;
		g.textBaseline = 'middle';
		g.font = `600 28px ${family}`;
		const w0 = g.measureText(name).width;
		const rest = more ? `  ${more}` : '';
		g.font = `400 28px ${family}`;
		const w1 = rest ? g.measureText(rest).width : 0;
		// a soft dark glow first, so the name reads over the grid and a pale wall; then the name
		const put = (fill: string, alpha: number, blur: number) => {
			g.shadowColor = `rgba(6, 10, 14, ${alpha})`;
			g.shadowBlur = blur;
			g.font = `600 28px ${family}`;
			g.fillStyle = fill === 'ink' ? 'rgba(255, 255, 255, 1)' : fill;
			g.fillText(name, 16, y);
			if (rest) {
				g.font = `400 28px ${family}`;
				g.fillStyle = fill === 'ink' ? 'rgba(255, 255, 255, 0.86)' : fill;
				g.fillText(rest, 16 + w0, y);
			}
		};
		put('rgba(6, 10, 14, 0.55)', 0.9, 14);
		put('ink', 0.85, 6);
		widths.push(w0 + w1);
	});
	return { cv, widths };
};

type Flight = { s: V; t: V; tp: V3; c1: V; c2: V; at: number; dur: number; size: number; strength: number };

export const transfer = (way: Way): Pick<Scene, 'frag' | 'create'> => ({
	frag: frag(way),
	create(gl, prog) {
		const u = U(gl, prog);
		const real = gl !== noGL;
		const r = rng(57113 + way.charCodeAt(0));
		const roles = new Float32Array(28);
		const land = new Float32Array(NL * 4).fill(-1);
		const landW = new Float32Array(NL);
		const reads = new Float32Array(NM * 4);
		const readP = new Float32Array(NM * 3);
		const tagAt = new Float32Array(24);
		const tagRow = new Float32Array(16);
		const sources = way === 'b' ? SOURCES_B : [SOURCE];

		// The target's read nodes.
		READ.forEach(([kind, i, j], n) => {
			const k = faceIndex(TARGET, kind);
			reads.set([k, i / FACES[k].n[0], j / FACES[k].n[1], 9], n * 4);
			readP.set(boxP(k, i, j), n * 3);
		});

		// Names: the target, and its source (or each of them).
		const tags: { b: number; row: number }[] = [{ b: TARGET, row: 1 }, ...sources.map((b) => ({ b, row: way === 'b' ? 2 : 0 }))];
		tags.forEach((x, i) => {
			const roof = FACES[faceIndex(x.b, 2)];
			const at = x.b === TARGET ? crown(x.b) : node(faceIndex(x.b, 2), roof.n[0] / 2, roof.n[1] / 2);
			tagAt.set([at[0], at[1], x.row, 0], i * 4);
		});
		let tex: WebGLTexture | null = null;
		let lang: Lang | '' = '';
		let named = false;
		const names = (l: Lang) => {
			if (!real || l === lang) return;
			lang = l;
			const draw = () => {
				if (lang !== l || !tex) return;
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
			};
			const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
			const family = l === 'ko' ? 'Pretendard Variable' : 'Instrument Sans Variable';
			if (fonts)
				Promise.all([fonts.load(`600 28px '${family}'`, NAMES[l].flat().join('')), fonts.load(`400 28px '${family}'`, NAMES[l].flat().join(''))])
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
		const roofS = faceIndex(SOURCE, 2);
		const leftS = faceIndex(SOURCE, 0);
		const from = (
			[
				[roofS, 2, 1],
				[roofS, 5, 1],
				[roofS, 8, 2],
				[roofS, 3, 3],
				[roofS, 6, 4],
				[leftS, 1, 0],
				[leftS, 2, 1],
				[leftS, 3, 2]
			] as const
		)
			.map(([k, i, j]) => node(k, i, j))
			.sort((a, b) => a[0] - b[0]);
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
		const strokes = from.map((s, i) => {
			const A = iso(s);
			const C = iso(to[i].at);
			const dist = Math.hypot(C[0] - A[0], C[1] - A[1]);
			const B: V = [(A[0] + C[0]) / 2, Math.min(A[1], C[1]) - 0.04 - 0.2 * dist];
			return { A, B, C, P: to[i].p, start: 0.13 * ((i * 5) % NS) };
		});
		const s0 = new Float32Array(NS * 4);
		const s1 = new Float32Array(NS * 4);
		const sa = new Float32Array(NS);
		strokes.forEach((s, i) => s0.set([s.A[0], s.A[1], s.C[0], s.C[1]], i * 4));
		if (real && way === 'a') gl.uniform4fv(u('uS0[0]'), s0);

		// b: one round's flights, source nodes to target nodes.
		const flights: Flight[] = [];
		if (way === 'b') {
			const tfaces = [tl, tr, tt];
			const top = iso(crown(TARGET));
			const hub: V = [top[0], top[1] - 0.05];
			const pickTarget = () => {
				const k = tfaces[Math.floor(r() * 3)];
				const f = FACES[k];
				const i = 1 + Math.floor(r() * (f.n[0] - 1));
				// on the right wall, past its third bay, only the top floors are seen (a nearer block stands
				// in front of the rest)
				const j = f.kind === 2 ? Math.floor(r() * (f.n[1] + 1)) : Math.floor(r() * (f.kind === 1 && i > 2 ? 2 : 5));
				return { at: node(k, i, j), p: boxP(k, i, j) };
			};
			const pickSource = (b: number): V => {
				const ks = ([0, 1, 2] as const).map((kind) => faceIndex(b, kind)).filter((k) => FACES[k].n[0] > 1);
				const k = ks[Math.floor(r() * ks.length)];
				const f = FACES[k];
				// Only the upper part of a wall: what stands low is often hidden.
				const j = f.kind === 2 ? Math.floor(r() * (f.n[1] + 1)) : Math.floor(r() * Math.min(f.n[1], 3));
				return node(k, Math.floor(r() * (f.n[0] + 1)), j);
			};
			const make = (b: number, at: number, strength: number) => {
				const s = iso(pickSource(b));
				const t = pickTarget();
				const ti = iso(t.at);
				// each source sends its own stream: up over its roof, across to a point over the target where
				// the streams gather, and down onto the target
				const top = iso(crown(b));
				const c1: V = [top[0] + (r() - 0.5) * 0.025, top[1] - 0.07 - 0.02 * r()];
				const c2: V = [hub[0] + (r() - 0.5) * 0.02, hub[1] - 0.015 * r()];
				flights.push({ s, t: ti, tp: t.p, c1, c2, at, dur: 2.0 + 0.8 * r(), size: 1.0 + 0.9 * r(), strength });
			};
			SOURCES_B.forEach((b, o) => {
				for (let i = 0; i < 11; i++) make(b, 0.12 * o + 1.0 * r(), 1);
			});
			// While the round holds, what the sources keep learning still comes in, a little at a time.
			for (let i = 0; i < 26; i++) make(SOURCES_B[Math.floor(r() * SOURCES_B.length)], 5.6 + i * 0.24 + 0.2 * r(), 0.5);
			flights.sort((a, b) => a.at - b.at);
		}
		const mainFlights = flights.filter((f) => f.strength === 1).length;
		const p0 = new Float32Array(NP * 4);
		const p1 = new Float32Array(NP * 4);

		// c: the faces of the source and the target, corner by corner.
		const facesOf = (b: number) => ([0, 1, 2] as const).map((kind) => FACES[faceIndex(b, kind)]);
		const fromF = facesOf(SOURCE);
		const toF = facesOf(TARGET);
		const fly = new Float32Array(27);
		const flyN = new Float32Array(6);
		fromF.forEach((f, j) => flyN.set(f.n, j * 2));
		if (real && way === 'c') gl.uniform2fv(u('uFlyN[0]'), flyN);
		/** The copy's faces: moved `move` of the way (0 on the source … 1 on the target), shaped `shape` of
		 * the way to the target's size and lean, lifted by `lift` (photograph heights). It moves and
		 * changes as one piece: every corner keeps to the block's centre. */
		const centre = (fs: typeof fromF): V => {
			const all = fs.flatMap((f) => f.q);
			return [all.reduce((a, p) => a + p[0], 0) / all.length, all.reduce((a, p) => a + p[1], 0) / all.length];
		};
		const cs = centre(fromF);
		const ct = centre(toF);
		const flyAt = (move: number, shape: number, lift: number) => {
			fromF.forEach((f, j) => {
				const q = f.q.map((p, i) => {
					const t = toF[j].q[i];
					const ox = p[0] - cs[0] + (t[0] - ct[0] - (p[0] - cs[0])) * shape;
					const oy = p[1] - cs[1] + (t[1] - ct[1] - (p[1] - cs[1])) * shape;
					return [cs[0] + (ct[0] - cs[0]) * move + ox, cs[1] + (ct[1] - cs[1]) * move + oy - lift] as V;
				});
				const m: M3 = invert(squareTo(q));
				fly.set(m, j * 9);
			});
		};

		// The panel: the target's load, read where it is read, and the forecast for it.
		const SIGMA = 0.07;
		const THETA = 0.5;
		const past = ring(48, 0.5);
		const truth = (t: number) => clamp(0.52 + 0.24 * Math.sin(0.4 * t + 1.1) + 0.08 * Math.sin(1.13 * t + 0.4));
		let noise = 0;
		let acc = 0;
		let time = 0;
		/** How much of the move has come in (0 the target alone … 1 the model moved and tuned). */
		let moved = 0;
		const SPAN = 8;

		return warm({
			frame(t, dt) {
				time = t;
				const still = dt === 0;
				const tau = still ? 9 : roundAt(t);
				noise += -THETA * noise * dt + SIGMA * Math.sqrt(2 * THETA * Math.max(dt, 0)) * gauss(r);
				acc += dt;
				if (acc >= 0.25) {
					acc = 0;
					past.push(clamp(truth(t) + noise));
				}
				// the target is let go at the end of the round, before the next move
				const leave = still ? 1 : 1 - ease((tau - 12.6) / 1.0);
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
							alpha = 0.45;
						} else {
							// the move, then a stroke now and then while the round holds
							const k = tau >= 5.6 && tau < 12.2 ? Math.floor((tau - 5.6) / 1.4) : -1;
							const late = k >= 0 && k % NS === i ? tau - 5.6 - k * 1.4 : -1;
							const x = late >= 0 ? late : tau - s.start;
							alpha = late >= 0 ? 0.6 : 0.95;
							head = ease3(x / 1.05);
							tail = ease3((x - 0.8) / 0.9);
							if (x < 0 || tail >= 1) alpha = 0;
							const since = late >= 0 ? late - 1.05 : tau - s.start - 1.05;
							if (since >= 0) {
								land.set([s.P[0], s.P[1], s.P[2], since], i * 4);
								landW[i] = (late >= 0 ? 0.6 : 1) * leave;
							}
						}
						s1.set([s.B[0], s.B[1], head, tail], i * 4);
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
					const box = [9, 9, -9, -9];
					let landed = 0;
					let li = 0;
					for (const f of flights) {
						const x = (at - f.at) / f.dur;
						if (f.strength === 1 && x >= 1) landed++;
						const since = (x - 1) * f.dur;
						if (since >= 0 && since < 0.7 && li < NL) {
							land.set([f.tp[0], f.tp[1], f.tp[2], since], li * 4);
							landW[li] = f.strength * leave;
							li++;
						}
						if (x <= 0 || x >= 1 || n >= NP) continue;
						const pos = (e: number): V => {
							const m = 1 - e;
							return [
								m * m * m * f.s[0] + 3 * m * m * e * f.c1[0] + 3 * m * e * e * f.c2[0] + e * e * e * f.t[0],
								m * m * m * f.s[1] + 3 * m * m * e * f.c1[1] + 3 * m * e * e * f.c2[1] + e * e * e * f.t[1]
							];
						};
						const a = pos(ease3(x));
						const b = pos(ease3(Math.max(0, x - 0.03)));
						const fade = Math.min(1, x / 0.08, (1 - x) / 0.05) * f.strength * (still ? 0.85 : 1);
						p0.set([a[0], a[1], b[0] - a[0], b[1] - a[1]], n * 4);
						p1.set([fade, f.size, 0, 0], n * 4);
						box[0] = Math.min(box[0], a[0], b[0]);
						box[1] = Math.min(box[1], a[1], b[1]);
						box[2] = Math.max(box[2], a[0], b[0]);
						box[3] = Math.max(box[3], a[1], b[1]);
						n++;
					}
					for (let i = n; i < NP; i++) p1[i * 4] = 0;
					fill = still ? 1 : landed / mainFlights;
					moved = still ? 1 : fill * leave;
					if (real) {
						gl.uniform4fv(u('uP0[0]'), p0);
						gl.uniform4fv(u('uP1[0]'), p1);
						const pad = 0.02;
						gl.uniform4f(u('uPBox'), box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad);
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
						flyAt(e, shape, lift);
						gl.uniform3fv(u('uFly[0]'), fly);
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
					else if (tau >= 3.2 && tau < 5.6) since = tau - 3.2 - 0.35 * i;
					else {
						const every = 3.1;
						since = (((t + i * 0.83 * every) % (every * NM)) + every * NM) % (every * NM);
					}
					reads[i * 4 + 3] = since;
				}
				roles.fill(0);
				for (const b of sources) roles.set([1, 1, way === 'b' ? 0.7 : 1, 0], b * 4);
				roles.set([2, 1, leave, 0], TARGET * 4);
				tags.forEach((_, i) => (tagAt[i * 4 + 3] = named ? 1 : 0));
				if (real) {
					gl.uniform1f(u('uDpr'), Math.min(devicePixelRatio || 1, 2));
					gl.uniform4fv(u('uRole[0]'), roles);
					gl.uniform4fv(u('uLand[0]'), land);
					gl.uniform1fv(u('uLandW[0]'), landW);
					gl.uniform4fv(u('uRead4[0]'), reads);
					gl.uniform1f(u('uFill'), fill);
					gl.uniform4fv(u('uTagAt[0]'), tagAt);
					gl.uniform4fv(u('uTagRow[0]'), tagRow);
				}
			},
			reading(l) {
				names(l);
				// What the target alone can say: its few readings hold the daily shape loosely. What the
				// moved model says: the shape learned on the source, kept to the target's level.
				const sd = 0.17 + (0.045 - 0.17) * moved;
				const ahead: number[] = [];
				const spread: number[] = [];
				for (let k = 0; k <= 16; k++) {
					const h = (SPAN * k) / 16;
					const bias = (1 - moved) * 0.1 * Math.sin(0.4 * (time + h) + 2.3);
					ahead.push(clamp(truth(time + h) + noise * Math.exp(-THETA * h) + bias));
					spread.push(1.64 * sd * Math.sqrt(1 - Math.exp(-2 * THETA * (h + 1.3))));
				}
				const pct = Math.round(spread[16] * 100);
				const n = SOURCES_B.length;
				return {
					title:
						l === 'ko'
							? way === 'b'
								? `타깃 동의 부하와 예측 — 주변 ${n}개 동에서 배운 모델로`
								: '타깃 동의 부하와 예측 — 소스 동에서 배운 모델로'
							: way === 'b'
								? `Load of the target block and its forecast, by a model learned on ${n} blocks around it`
								: 'Load of the target block and its forecast, by a model learned on the source block',
					rows:
						l === 'ko'
							? [
									['타깃에서 잰 곳', `${NM}곳`],
									['예측의 폭', `± ${pct} %`]
								]
							: [
									['Read on the target', `${NM} points`],
									['Forecast spread', `± ${pct} %`]
								],
					chart: { kind: 'forecast', past: past.values.slice(), ahead, spread, now: 0.6 }
				};
			},
			dispose() {
				if (tex && real) gl.deleteTexture(tex);
			}
		} satisfies Run);
	}
});

/** Which way the address asks for ('' none). */
export const wayOf = (): Way | '' => {
	if (typeof location === 'undefined') return '';
	const v = new URLSearchParams(location.search).get('ai') ?? '';
	return v === 'a' || v === 'b' || v === 'c' ? v : '';
};
