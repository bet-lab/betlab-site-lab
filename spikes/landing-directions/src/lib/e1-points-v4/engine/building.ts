// The first place's building as a solid thing: a box of dots that carries the photographed facade, the facade's first
// bays on its two ends, and the light its windows throw on the wet ground before it. Every window keeps two looks, lit
// and dark, so that each copy of the building can have an evening of its own.
//
// The dots are drawn once for each copy (instances). However far off or aslant a wall stands, it is drawn with the
// grain of the photograph: the shader keeps just as many of its dots as the wall has room for on the screen. The
// boxes go into the depth buffer first, so that a building hides what stands behind it; a second pass draws all of it
// again upside down, as the wet ground and the pond mirror it.
import { coarser, mulberry32, type Grid } from './cloud.js';
import { common, wind } from './shaders.js';

/** The picture of the facade, cut from the photograph: its windows, in shares of the picture. The ground floor has
 *  taller ones. `top`: the upper edge of the wall (the plant room stands above it, from `pent` to `pent`). */
export const face = {
	cols: 10,
	rows: 6,
	x0: 0.0748,
	dx: 0.09405,
	y0: 0.1573,
	dy: 0.1249,
	ww: 0.0679,
	wh: 0.0649,
	lit: '100101100000101000101010010001010000101001101000111001001000',
	low: { y: 0.9387, h: 0.102, ww: 0.0738, lit: '0001001111' },
	top: 0.0588,
	pent: [0.2036, 0.7988]
};

/** half its width, its height and depth, the height of its foot, and where the middle of its facade stands */
export type Size = { half: number; high: number; deep: number; foot: number; x: number; z: number };

export type BuildingData = {
	/** x, y, z from the middle of the foot of the facade · kind: 0 wall, 1 window, 3 light on the ground, +4 on an end wall */
	pos: Float32Array;
	/** window (-1 none), floor (0 the ground floor), rank (0…1, the dots are sorted by it), size factor */
	aux: Float32Array;
	/** the lit look, and whether the photograph shows the window lit */
	lit: Uint8Array;
	dark: Uint8Array;
	count: number;
	/** the dots of the facade and its roof, then those of the end walls: where each part starts, how many it has, and the
	 *  share of them whose rank is below k / 64, for k from 0 to 64 */
	parts: { from: number; count: number; share: Float32Array }[];
	/** distance between two dots of a wall */
	step: number;
	size: Size;
};

/** floats kept for each copy */
export const COPY = 16;

/** `rows`: rows of dots from the foot of the wall to its top. */
export function buildBuilding(pic: Grid, size: Size, rows: number, seed: number): BuildingData {
	const rand = mulberry32(seed);
	const gauss = () => Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-9))) * Math.cos(2 * Math.PI * rand());
	const { half, high, deep } = size;
	const step = high / rows, across = Math.round((2 * half) / step);
	// one cell of the picture for each dot
	const g = coarser(pic, Math.min(pic.w, across), Math.min(pic.h, Math.round(rows / (1 - face.top))));
	const at = (u: number, v: number) => {
		// (the picture's very edge holds a little of the sky)
		const x = Math.min(0.986, Math.max(0.014, u)), y = Math.min(0.985, Math.max(0, v));
		const o = (Math.min(g.h - 1, Math.floor(y * g.h)) * g.w + Math.min(g.w - 1, Math.floor(x * g.w))) * 4;
		return [g.data[o], g.data[o + 1], g.data[o + 2]];
	};
	const lum = (c: number[]) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
	const { cols, x0, dx, y0, dy, ww, wh, low } = face;
	const isLit = (id: number) => (id < 60 ? face.lit[id] : low.lit[id - 60]) === '1';
	const all = Array.from({ length: 70 }, (_, i) => i);
	const pick = (id: number, want: boolean) => {
		const from = all.filter((i) => i >= 60 === id >= 60 && isLit(i) === want);
		return from[(id * 7 + 3) % from.length];
	};
	/** the window a point of the picture lies in, and where in it (0…1 each way) */
	const owner = (u: number, v: number): [number, number, number] | null => {
		const c = Math.round((u - x0) / dx);
		if (c < 0 || c >= cols) return null;
		const below = v > low.y - low.h / 2 - 0.004;
		const w = below ? low.ww : ww, h = below ? low.h : wh, r = below ? 6 : Math.round((v - y0) / dy);
		const fu = (u - (x0 + c * dx)) / w + 0.5, fv = (v - (below ? low.y : y0 + r * dy)) / h + 0.5;
		return r < 0 || r > (below ? 6 : 5) || fu < 0 || fu > 1 || fv < 0 || fv > 1 ? null : [r * cols + c, fu, fv];
	};
	const look = (id: number, fu: number, fv: number) => {
		const r = Math.floor(id / cols), c = id % cols, below = r === 6;
		return at(x0 + c * dx + (fu - 0.5) * (below ? low.ww : ww), (below ? low.y : y0 + r * dy) + (fv - 0.5) * (below ? low.h : wh));
	};
	const side = Math.round(deep / step), roof = Math.round((rows * face.top) / (1 - face.top)), wide = Math.round(across * (face.pent[1] - face.pent[0]));
	const most = Math.ceil(across * rows * 1.4) + 2 * side * rows + roof * wide;
	const pos = new Float32Array(most * 4), aux = new Float32Array(most * 4), lit = new Uint8Array(most * 4), dark = new Uint8Array(most * 4);
	let n = 0;
	const put = (x: number, y: number, z: number, kind: number, id: number, floor: number, rank: number, sizeK: number, a: number[], b: number[], on = 0) => {
		if (n >= most) return;
		const o = n++ * 4;
		pos[o] = x;
		pos[o + 1] = y;
		pos[o + 2] = z;
		pos[o + 3] = kind;
		aux[o] = id;
		aux[o + 1] = floor;
		aux[o + 2] = rank;
		aux[o + 3] = sizeK;
		lit[o] = a[0];
		lit[o + 1] = a[1];
		lit[o + 2] = a[2];
		lit[o + 3] = on;
		dark[o] = b[0];
		dark[o + 1] = b[1];
		dark[o + 2] = b[2];
	};
	// The rank says which dots go first when a wall has room for fewer: a sequence that fills the wall evenly, however
	// many are taken. A dark part of the wall has fewer dots to begin with: its ranks run past 1 sooner.
	const even = (i: number, j: number) => (i * 0.7548776662466927 + j * 0.5698402909980532) % 1;
	const wall = (bays: number, u0: (x: number) => number, to: (x: number, y: number) => [number, number, number], end: number) => {
		for (let j = 0; j < rows; j++)
			for (let i = 0; i < bays; i++) {
				const x = (i + 0.5 + (rand() - 0.5) * 0.62) * step, y = (j + 0.5 + (rand() - 0.5) * 0.62) * step;
				const u = u0(x), v = 1 - (y / high) * (1 - face.top), r = even(i + end * 57, j);
				const w = owner(u, v);
				if (w) {
					const [id, fu, fv] = w, on = isLit(id);
					const a = look(on ? id : pick(id, true), fu, fv), b = look(on ? pick(id, false) : id, fu, fv);
					put(...to(x, y), end ? 5 : 1, id + end * 100, 6 - Math.floor(id / cols), r, 0.86 + 0.4 * lum(a), a, b, on ? 255 : 0);
				} else {
					const c = at(u, v), rank = r / (0.3 + 0.7 * Math.min(1, lum(c) * 4.6));
					if (rank < 1) put(...to(x, y), end ? 4 : 0, -1, 6 - Math.floor((v - 0.06) / 0.1249), rank, 0.9, c, c);
				}
			}
	};
	wall(across, (x) => x / (2 * half), (x, y) => [x - half, y, 0], 0);
	wall(side, (x) => x / (2 * half), (x, y) => [-half, y, x], 1);
	wall(side, (x) => 1 - x / (2 * half), (x, y) => [half, y, x], 2);
	// the plant room on the roof, set back from the edge
	for (let j = 0; j < roof; j++)
		for (let i = 0; i < wide; i++) {
			const u = face.pent[0] + (i + 0.5) / across, y = (j + 0.5) * step, c = at(u, face.top - (y / high) * (1 - face.top));
			put((u - 0.5) * 2 * half, high + y, deep * 0.25, 0, -1, 6, even(i, j), 0.85, c, c);
		}
	// what the windows throw on the wet ground
	for (let i = 0, windows = n; i < windows; i++) {
		if (pos[i * 4 + 3] !== 1 || rand() > 0.5) continue;
		const r = Math.pow(rand(), 1.25) * half * 1.02;
		put(pos[i * 4] + gauss() * 0.05 * (1 + r), 0.003, -0.03 - r, 3, aux[i * 4], aux[i * 4 + 1], rand(), 0.8, [lit[i * 4], lit[i * 4 + 1], lit[i * 4 + 2]], [0, 0, 0], lit[i * 4 + 3]);
	}

	// each part sorted by rank (counted into bins, which is quick): the first share of it is an even thinning of the whole
	const BINS = 4096, bin = (i: number) => (pos[i * 4 + 3] > 3.5 ? BINS : 0) + Math.min(BINS - 1, Math.floor(aux[i * 4 + 2] * BINS));
	const starts = new Uint32Array(2 * BINS + 1);
	for (let i = 0; i < n; i++) starts[bin(i) + 1]++;
	for (let i = 0; i < 2 * BINS; i++) starts[i + 1] += starts[i];
	const P = new Float32Array(n * 4), A = new Float32Array(n * 4), L = new Uint8Array(n * 4), D = new Uint8Array(n * 4);
	const parts = [0, BINS].map((b) => {
		const from = starts[b], count = starts[b + BINS] - from;
		return { from, count, share: Float32Array.from({ length: 65 }, (_, k) => (starts[b + (k * BINS) / 64] - from) / Math.max(1, count)) };
	});
	for (let i = 0; i < n; i++) {
		const o = i * 4, q = starts[bin(i)]++ * 4;
		for (let k = 0; k < 4; k++) {
			P[q + k] = pos[o + k];
			A[q + k] = aux[o + k];
			L[q + k] = lit[o + k];
			D[q + k] = dark[o + k];
		}
	}
	return { pos: P, aux: A, lit: L, dark: D, count: n, step, size, parts };
}

const stand = /* glsl */ `
layout(location = 4) in vec4 iAt;    // where it turns about (x, z), and how far it has turned (cos, sin)
layout(location = 5) in vec4 iSay;   // its seed · its share of lit windows before and after the choice · how far the choice has climbed it
layout(location = 6) in vec4 iHow;   // the point of the facade it turns about · which half of it stands (-1, 1; 0 both) · alpha · how far it is as photographed
layout(location = 7) in vec4 iMore;  // the side of the street it is on · how far it steps back into the dark · 0 · 0
uniform vec4 uBox;                   // half width, height, depth, y of the foot
uniform float uMirror;               // 1: upside down, in the wet ground
uniform vec4 uPond;                  // y of the water, z of its near edge (at x = 0) and of its far one, and how the near edge slants

// depth as the hardware keeps it: straight in 1/z, so that slanted walls sort rightly (0.05 … 160)
float deepOf(float z) { return 1.0006252 - 0.10003126 / z; }
vec3 placed(vec3 a) {
	vec2 d = vec2(a.x - iHow.x, a.z);
	return vec3(iAt.x + d.x * iAt.z + iMore.x * d.y * iAt.w, uBox.w + a.y, iAt.y - iMore.x * d.x * iAt.w + d.y * iAt.z);
}
`;

export const buildingVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPos;
layout(location = 1) in vec4 aAux;
layout(location = 2) in vec4 aLit;
layout(location = 3) in vec4 aDark;
uniform float uDot;        // a dot's diameter (CSS px), the same at every distance beyond uZr
uniform float uZr;         // the distance at which the dots of a wall stand a cell apart
uniform float uGain;
uniform float uAlpha;
uniform vec2 uFog;         // where the night air starts to dim what stands in it, and how fast
${common}
${stand}

// whether a window is lit: the copy's share of lit windows against the window's own number, which changes now and then
float lamp(float id, float seed, float share) {
	float beat = 6.0 + 9.0 * hash(vec2(id * 1.7, seed));
	float tk = uTime / beat + hash(vec2(id, seed + 5.0)) * 7.0, k = floor(tk), f = (tk - k) * beat;
	float now = hash(vec2(id + k * 17.0, seed)), before = hash(vec2(id + (k - 1.0) * 17.0, seed));
	return mix(step(before, share), step(now, share), smoothstep(0.0, 0.4, f));
}

void main() {
	float kind = aPos.w, rank = aAux.z;
	bool ground = kind > 2.5 && kind < 3.5, end = kind > 3.5, glass = aAux.x >= 0.0;
	if (iHow.z <= 0.002 || aPos.x * iHow.y < 0.0 || (ground && uMirror > 0.5)) { cull(); return; }
	vec3 a = aPos.xyz;
	float h = a.y, water = 1.0;
	vec3 p = placed(a);
	float r1 = hash(vec2(rank * 917.0, 3.1)), r2 = hash(vec2(rank * 533.0, 7.7));
	if (uMirror > 0.5) {
		// the still water before the buildings mirrors them, and draws their lights out downward
		float d = p.y - uPond.x;
		d = max(0.0, d + (r2 - 0.32) * (glass ? 0.10 + 0.26 * d : 0.05 + 0.1 * d));
		float y = uPond.x - d;
		// (the paving on the near side of the pond mirrors nothing)
		vec2 hit = uCam.xz + (p.xz - uCam.xz) * (uPond.x - uCam.y) / (y - uCam.y);
		if (hit.y < uPond.y + uPond.w * hit.x) { cull(); return; }
		p.y = y;
	}
	vec3 q = p - uCam;
	if (q.z < 0.08) { cull(); return; }
	vec2 scr = toScreen(q);
	if (uMirror > 0.5) {
		// It breaks them into the crests of its ripples, which lie closer together far off: the dots gather on the
		// crests, and each crest carries its piece a little to one side.
		float s = max(0.0, scr.y - uRes.y * 0.5 - uShift.y) / uF * 1500.0;
		float pitch = 4.6 + s * 0.026;
		float x = scr.x / uF, near = min(1.0, s / 380.0);
		float ph = 6.2832 / 0.026 * log(1.0 + s * 0.026 / 4.6) + 1.9 * sin(x * 34.0 + uTime * 0.45) + 1.3 * sin(x * 71.0 - s * 0.05 - uTime * 0.7) + uTime * 1.5 - uCam.z * 9.0;
		// here and there the water lies smoother, and the crests give way
		float calm = 0.5 + 0.5 * sin(x * 13.0 + s * 0.021 + uTime * 0.23) * sin(x * 29.0 - s * 0.034 - uTime * 0.17);
		water = 0.62 + 0.75 * pow(0.5 + 0.5 * sin(ph * 0.21 + x * 50.0), 2.0);
		scr.x += (sin(ph * 0.5 + r1 * 0.7) * 0.010 + sin(ph * 0.23) * 0.013) * (0.6 + s * 0.012) * uF * 0.17;
		scr.y += (-(0.86 - 0.3 * near) * (0.45 + 0.55 * calm) * sin(ph) / 6.2832 + (r1 - 0.5) * 0.7 * near) * pitch * uF / 1500.0;
	}
	if (scr.x < -60.0 || scr.x > uRes.x + 60.0 || scr.y < -60.0 || scr.y > uRes.y + 60.0) { cull(); return; }

	// how squarely the wall faces the eye, and how many of its dots there is room for
	vec3 n = ground ? vec3(0.0, 1.0, 0.0) : end ? vec3(sign(a.x) * iAt.z, 0.0, -iMore.x * sign(a.x) * iAt.w) : vec3(-iMore.x * iAt.w, 0.0, -iAt.z);
	float square = -dot(n, q) / q.z;
	if (square <= 0.004) { cull(); return; }
	// (a light drawn out over the water or the wet ground takes more of them)
	float room = uZr * uZr / (q.z * q.z) * square * (uMirror > 0.5 ? (glass ? 1.4 : 0.45) : 1.0);
	float keep = 1.0 - smoothstep(min(room, 1.0) * 0.86, min(room, 1.0), rank);
	if (room < 1.0 && keep <= 0.0) { cull(); return; }
	if (room >= 1.0) keep = 1.0;

	// the choice climbs it floor by floor
	float seed = iSay.x, own = hash(vec2(aAux.x * 1.31 + 0.5, seed));
	float climb = clamp(iSay.w * 10.0 - aAux.y - own * 1.4, 0.0, 1.0);
	float share = mix(iSay.y, iSay.z, climb), shot = iHow.w * (1.0 - climb);
	vec3 col;
	float al = 1.0;
	if (glass) {
		// (the photograph shows no end wall)
		float then = end ? step(0.62, hash(vec2(aAux.x, 13.0))) : step(0.5, aLit.a);
		float on = mix(lamp(aAux.x, seed, share), then, shot);
		float tone = hash(vec2(aAux.x, seed + 2.7)), bright = mix(0.6, 1.3, hash(vec2(aAux.x * 2.1, seed + 4.0)));
		vec3 warm = aLit.rgb * mix(mix(vec3(1.05, 0.80, 0.50), vec3(1.0, 0.93, 0.82), tone * tone) * bright, vec3(1.0), shot);
		float flash = climb * (1.0 - climb) * 4.0 * step(iSay.y, iSay.z);
		vec3 cold = aDark.rgb * mix(vec3(0.85, 1.02, 1.28), vec3(1.0), shot);
		col = mix(cold, warm * (1.12 + 0.6 * flash), on);
		al = mix(0.5, 1.0, on);
		if (ground) {
			float r = -a.z / uBox.x;
			al = on * 0.9 * (1.0 - r) * (1.0 - r) * exp(-aAux.y * 0.08);
		}
	} else {
		// the walls stand in the light of their windows, or in that of the night
		float w = smoothstep(0.05, 0.7, share);
		col = aLit.rgb * mix(mix(vec3(0.50, 0.68, 1.0), vec3(1.42, 1.08, 0.74), w), vec3(1.0), shot);
		al = 0.8;
	}
	if (uMirror > 0.5) {
		float low = -q.y / length(q);
		al *= mix(1.0, 0.5, smoothstep(0.1, 0.7, low)) * exp(-h * 0.45) * water;
	}
	float dist = length(q);
	al *= exp(-max(0.0, dist - uFog.x) * uFog.y) * iHow.z * (1.0 - iMore.y) * keep;
	float core = uDot * aAux.w * sqrt(max(1.0, room));
	float energy, soft;
	float size = lens(core, q.z, energy, soft);
	al *= thin(energy, fract(rank * 7919.0));
	// (a lit window is the brightest thing of the view: behind the names of the head line it goes down further than the rest)
	if (glass) al *= mix(0.3, 1.0, smoothstep(uNav - 6.0, uNav + 60.0, scr.y));
	if (al <= 0.002) { cull(); return; }
	finish(scr, size, soft, pow(col, vec3(0.8)) * uGain, al * uAlpha, 1.0);
	gl_Position.z = deepOf(max(q.z * 0.994, 0.0505));
}
`;

export const boxVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec3 aCorner;   // 0…1 each way
uniform vec3 uCam;
uniform float uF;
uniform vec2 uRes;
uniform vec2 uShift;
${stand}
out float vA;
void main() {
	float x0 = iHow.y > 0.5 ? 0.0 : -uBox.x, x1 = iHow.y < -0.5 ? 0.0 : uBox.x;
	vec3 p = placed(vec3(mix(x0, x1, aCorner.x), aCorner.y * uBox.y, 0.003 + aCorner.z * uBox.z));
	if (uMirror > 0.5) p.y = 2.0 * uBox.w - p.y;
	vec3 q = p - uCam;
	vA = iHow.z;
	// kept in the clip space of the hardware, which cuts a wall that runs past the eye
	gl_Position = vec4(2.0 * (uShift.x * q.z + uF * q.x) / uRes.x, -2.0 * (uShift.y * q.z - uF * q.y) / uRes.y, 1.0006252 * q.z - 0.10003126, q.z);
}
`;
export const boxFrag = /* glsl */ `#version 300 es
precision highp float;
in float vA;
uniform vec4 uInk;
out vec4 outColor;
void main() { outColor = uInk * vA; }
`;

// (a sheet of light is no dot: it goes out where the wind between two places has come, and comes in behind it)
const still = /* glsl */ `
uniform vec2 uRes;
uniform vec3 uGust;
in vec4 vClip;
${wind}
float still() { return calm(vec2(0.5 + 0.5 * vClip.x / vClip.w, 0.5 - 0.5 * vClip.y / vClip.w) * uRes); }
`;

// The air in front of a lit facade, and the wet ground below it, take on its light: two soft sheets for each copy, one
// standing before the facade and one lying on the ground.
export const airVert = /* glsl */ `#version 300 es
precision highp float;
uniform vec3 uCam;
uniform float uF;
uniform vec2 uRes;
uniform vec2 uShift;
uniform vec2 uFog;
uniform float uGround;     // 1: the sheet on the ground
${stand}
out vec2 vAt;
out vec3 vCol;
out vec4 vClip;
void main() {
	vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
	vAt = c;
	vec3 a = uGround > 0.5
		? vec3(mix(-1.35, 1.35, c.x) * uBox.x, 0.0, -c.y * uBox.x * 1.15)
		: vec3(mix(-1.3, 1.3, c.x) * uBox.x, mix(-0.15, 1.15, c.y) * uBox.y, -0.12);
	vec3 p = placed(a);
	vec3 q = p - uCam;
	float climb = clamp(iSay.w * 1.4 - 0.2, 0.0, 1.0);
	float share = mix(iSay.y, iSay.z, climb * climb * (3.0 - 2.0 * climb));
	vec3 night = vec3(0.05, 0.10, 0.20), lamp = vec3(1.0, 0.60, 0.27);
	float w = smoothstep(0.08, 0.7, share);
	vCol = (mix(night * 0.28, lamp * 0.85, w)) * iHow.z * (1.0 - iHow.w * (1.0 - climb)) * (abs(iHow.y) > 0.5 ? 0.6 : 1.0);
	float dist = length(placed(vec3(0.0, 0.5, 0.0)) - uCam);
	vCol *= exp(-max(0.0, dist - uFog.x) * uFog.y);
	gl_Position = vClip = vec4(2.0 * (uShift.x * q.z + uF * q.x) / uRes.x, -2.0 * (uShift.y * q.z - uF * q.y) / uRes.y, 1.0006252 * q.z - 0.10003126, q.z);
}
`;
export const airFrag = /* glsl */ `#version 300 es
precision highp float;
in vec2 vAt;
in vec3 vCol;
uniform float uGround;
uniform float uAir;
${still}
out vec4 o;
void main() {
	float x = vAt.x * 2.0 - 1.0;
	float across = exp(-x * x * 2.6) - 0.074;
	float along = uGround > 0.5 ? 0.62 * smoothstep(0.0, 0.3, vAt.y) * pow(1.0 - vAt.y, 1.6) : pow(sin(3.1416 * vAt.y), 1.6);
	float a = max(0.0, across) * max(0.0, along) * uAir * still();
	o = vec4(vCol * a, 0.0);
}
`;

// The night air at the end of the street, in the light of both sides.
export const endVert = /* glsl */ `#version 300 es
precision highp float;
uniform vec3 uCam;
uniform float uF;
uniform vec2 uRes;
uniform vec2 uShift;
uniform vec4 uAt;          // x, y, z of its middle, and its reach
uniform float uWet;        // 1: what the wet street carries of it toward the eye
out vec2 vAt;
out vec4 vClip;
void main() {
	vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
	vAt = c;
	vec3 q = uAt.xyz + vec3(c * uAt.w * vec2(1.0, mix(1.0, 2.6, uWet)), 0.0) - uCam;
	gl_Position = vClip = vec4(2.0 * (uShift.x * q.z + uF * q.x) / uRes.x, -2.0 * (uShift.y * q.z - uF * q.y) / uRes.y, 1.0006252 * q.z - 0.10003126, q.z);
}
`;
export const endFrag = /* glsl */ `#version 300 es
precision highp float;
in vec2 vAt;
uniform vec4 uGlow;        // how warm it is on the left and on the right (0…1), how strong, 0
uniform float uWet;
${still}
out vec4 o;
void main() {
	if (uWet > 0.5) {
		// a long streak down the middle of the street, spreading as it comes
		float d = -vAt.y;
		if (d < 0.0) discard;
		float wide = 0.12 + 0.6 * d;
		float off = vAt.x / wide, a = exp(-off * off) * exp(-d * 2.4) * (1.0 - smoothstep(0.7, 1.0, d)) * smoothstep(0.0, 0.06, d);
		vec3 c = mix(vec3(0.10, 0.17, 0.30), vec3(1.0, 0.62, 0.30), mix(uGlow.x, uGlow.y, smoothstep(-1.6 * wide, 1.6 * wide, vAt.x)));
		o = vec4(c * a * uGlow.z * 0.3 * still(), 0.0);
		return;
	}
	float r = length(vAt * vec2(1.0, 1.25));
	float a = exp(-r * r * 9.0) * 0.75 + exp(-r * r * 60.0) * 0.6;
	a *= 1.0 - smoothstep(0.75, 1.0, r);
	float w = mix(uGlow.x, uGlow.y, smoothstep(-0.6, 0.6, vAt.x));
	vec3 c = mix(vec3(0.10, 0.17, 0.30), vec3(1.0, 0.62, 0.30), w);
	o = vec4(c * a * uGlow.z * still(), 0.0);
}
`;
