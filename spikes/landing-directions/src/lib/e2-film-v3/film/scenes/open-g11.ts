// The double-skin tower through the year (open-g10.ts) with its summer's air drawn as air that is being warmed and is on its
// way out (`?open=g11`): the same tower, days and model.
//
// It is drawn as lines, thin and unbroken from the street to the sky, one behind about every other window: in off the street to
// the louvres over the lobby, up behind the glass, out between the louvres under the roof, away from the face and up into a light
// breeze. Up each line run strokes with an arrow's point, the faster and the farther apart the higher they are. Their colour is the
// air's temperature: the street's 31 °C is white, and it turns cream, then the gold the panel writes its 37 °C in, as the model
// warms it on its way.
import { U, noGL, type Run } from '../types.js';
import { openG10, towerFrag } from './open-g10.js';

/** What is each line's own, from the corner on: the window it goes up behind (how many along, to its middle), how far it leans out
 *  over the roof and how far the breeze takes it (0 .. 1 each), where its strokes begin (0 .. 1), and how far over the louvres the
 *  sky has it (m; on the left face less the farther it is from the corner, for the page's words end beside the roof there). They are
 *  written out so that the lines stand alike on every graphics chip: the shader's hash() differs from one to the next. */
type Own = [window: number, lean: number, breeze: number, strokes: number, high: number];
const OWN: { left: Own[]; right: Own[] } = {
	left: [
		[1.5, 0.33, 0.01, 0.86, 19.9],
		[3.5, 0.34, 0.31, 0.32, 20.5],
		[5.5, 0.32, 0.34, 0.62, 17.3],
		[6.5, 0.44, 0.66, 0.49, 18.8],
		[8.5, 0.06, 0.86, 0.56, 17.3],
		[10.5, 0.3, 0.17, 0.83, 11.9],
		[13.5, 0.97, 0.22, 0.46, 11.6],
		[15.5, 0.4, 0.01, 0.08, 10.8]
	],
	right: [
		[1.5, 0.81, 0.39, 0.19, 15.1],
		[2.5, 0.92, 0.27, 0.3, 19.3],
		[5.5, 0.07, 0.79, 0.36, 19.1],
		[7.5, 0.08, 0.63, 0.53, 18.7],
		[8.5, 0.7, 0.43, 0.91, 16.7],
		[10.5, 0.53, 0.25, 0.46, 20.7],
		[12.5, 0.88, 0.37, 0.01, 16.0],
		[14.5, 0.61, 0.97, 0.41, 16.6]
	]
};
const LINES = OWN.left.length;
const all = [...OWN.left, ...OWN.right];
const f1 = (x: number) => x.toFixed(2);

/** The page's words that stand over the picture, at most so many lines of them: on a window near square the tower's roof is right under
 *  them, and the lines of air are to be gone before they get there. */
const WORDS = 6;
/** Those lines: from where to where across the frame each has the sky, down to where no air is drawn there, and from where on all of
 *  it is (0 .. 1 of the frame; all 0 where there is none). */
const wordsOver = (canvas: HTMLCanvasElement) => {
	const out = new Float32Array(WORDS * 4);
	const words = canvas.closest('.scene')?.querySelector('.words');
	const frame = canvas.getBoundingClientRect();
	if (!words || !frame.width || !frame.height) return out;
	const lines: DOMRect[] = [];
	const text = document.createRange();
	const nodes = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
	while (nodes.nextNode()) {
		text.selectNodeContents(nodes.currentNode);
		lines.push(...text.getClientRects());
	}
	lines
		.filter((r) => r.width > 0 && r.bottom > frame.top && (r.top + r.bottom) / 2 < frame.top + frame.height / 2)
		.sort((a, b) => b.bottom - a.bottom)
		.slice(0, WORDS)
		.forEach((r, i) => {
			out.set([(r.left - frame.left) / frame.width, (r.right - frame.left) / frame.width, (r.bottom + 2 - frame.top) / frame.height, (r.bottom + 40 - frame.top) / frame.height], i * 4);
		});
	return out;
};

const shared = `
// The air's colour at a warmth: 0 the street's … 1 the warmest of the day.
vec3 heat(float k) {
	vec3 a = ok(0.945, 0.022, 236.0), b = ok(0.945, 0.060, 92.0), c = ok(0.89, 0.118, 82.0), e = ok(0.835, 0.140, 72.0);
	return labToLin(k < 0.35 ? mix(a, b, k / 0.35) : k < 0.7 ? mix(b, c, (k - 0.35) / 0.35) : mix(c, e, min((k - 0.7) / 0.3, 1.0)));
}
// How far up its way the air at a height is, in the measure its streams are moved by: it goes the faster the higher it is.
float way(float z) { return 90.0 * log(1.0 + max(z, -20.0) / 90.0); }
// Between which heights the air is, x along a face, as it first comes and as the seasons turn (t, how far a face has turned): it
// is cut off from below toward winter, and climbs in again toward summer. It keeps its own time from place to place, a little: a
// line that of where it goes up, all its way; the glass that of where it is.
vec2 ends(float x, float side, float t) {
	float lag = 1.8 * sin(0.9 * x + 2.0 * side) + 1.2 * sin(2.3 * x), from = -40.0, to = uCome + lag;
	if (uBoth < 0.5) {
		if (uBack < 0.5) from = (t < 0.02 ? mix(-40.0, -14.0, t / 0.02) : (t - 0.02) * 900.0 - 14.0) + lag;
		else to = min(to, mix(100.0, -14.0, clamp((t - 0.06) / 0.90, 0.0, 1.0)) + lag);
	}
	return vec2(from, to);
}
float within(vec2 e, float z) { return smoothstep(e.x - 2.0, e.x + 9.0, z) * fall(e.y - 9.0, e.y, z); }
// How much of the air may be drawn here for the page's words.
uniform vec4 uWords[${WORDS}];
float clearOfWords() {
	vec2 at = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes;
	float k = 1.0;
	for (int i = 0; i < ${WORDS}; i++) {
		vec4 q = uWords[i];
		if (q.w > 0.0) k = min(k, max(smoothstep(q.z, q.w, at.y), 1.0 - smoothstep(-0.02, 0.0, at.x - q.x) * fall(0.0, 0.02, at.x - q.y)));
	}
	return k;
}
`;

/** The lines the air goes along, one behind about every other window, and what runs up each. */
const lines = `
const float OUT = 63.4; // where, between the louvres under the roof, a line turns out from the face (m)
const int LINES = ${LINES};
const vec4 OWN[${2 * LINES}] = vec4[${2 * LINES}](${all.map(([n, lean, breeze, at]) => `vec4(${[n, lean, breeze, at].map(f1).join(', ')})`).join(', ')});
const float HIGH[${2 * LINES}] = float[${2 * LINES}](${all.map((o) => f1(o[4])).join(', ')});
int which(float i, float side) { return int(i) + (side > 0.5 ? LINES : 0); }
// Where a line is at a height, along the face: up behind its window (the glass is a little wider at the top of the photograph than
// at its foot), then out between the blades, away from the face, and on up, each a little differently, all of them in the one
// light breeze.
float along(float i, float z, float side) {
	vec4 own = OWN[which(i, side)];
	float n = own.x, h = max(z - OUT, 0.0); z = min(z, OUT);
	float x = side > 0.5 ? (n + 0.24063 - 0.00035 * z) / (0.43539 + 0.00024 * z) : (n - 0.00684 + 0.00118 * z) / (0.50956 + 0.0004 * z);
	if (h <= 0.0) return x;
	float gone = mix(1.5, 3.3, own.y) * (1.0 - exp(-h * h / (8.0 + 3.4 * h))), drift = mix(0.030, 0.060, own.z) * pow(h, 1.6) * (1.0 + 0.10 * sin(uTime * 0.35 + i));
	return x + (x + 41.0) * gone / 40.0 + (side > 0.5 ? drift : -drift);
}
// Which line is nearest: its number, how far off it is (screen pixels), how many pixels a metre up the face is there, and the
// height of the line's own point that is nearest.
vec4 nearest(float x, float z, float side, vec2 w) {
	float best = 1e4, own = -1.0;
	for (int j = 0; j < LINES; j++) {
		float d = x - along(float(j), z, side);
		if (abs(d) < abs(best)) { best = d; own = float(j); }
	}
	mat3 m = side > 0.5 ? RIGHT : LEFT;
	vec3 f = m * vec3(w, 1.0);
	vec2 q = f.xy / f.z, per = vec2(uCrop.z * uMap.z / uRes.x, uCrop.w * uMap.w / uRes.y), size = vec2(side > 0.5 ? FW : -FW, FH);
	vec2 px = (m[0].xy - q * m[0].z) / f.z * per.x * size, py = (m[1].xy - q * m[1].z) / f.z * per.y * size;
	float bend = (along(own, z + 0.25, side) - along(own, z - 0.25, side)) / 0.5;
	// (straight away from the line on the screen, and how the height goes there)
	vec2 off = vec2(px.x - bend * px.y, py.x - bend * py.y), up = vec2(px.y, py.y);
	return vec4(own, abs(best) / length(off), 1.0 / length(up), z - best * dot(off, up) / dot(off, off));
}
// How much of a line is there: off pixels from it, y how far along it, m pixels to the metre, warm its air. It is the stronger the
// warmer its air is. The line itself is quiet; up it run strokes, each with a slim point the way it goes and a long tail. (h: how
// far over the louvres it is, where it widens and loses its edge.)
float run(float off, float y, float own, float side, float m, float warm, float h) {
	float half_ = max(mix(0.060, 0.098, warm) * m, 0.6) * (1.0 + 0.08 * h), soft = 0.5 + 0.010 * m * h, apart = 27.0;
	float q = fract(y / apart + OWN[which(own, side)].w), back = (0.95 - q) * apart * m, tail = back > 0.0 ? exp(-back / m / 8.0) * smoothstep(0.0, 0.25, q) : 0.0;
	// (beside the point the stroke is no wider than the point is, or its end would be blunt)
	float point = max(1.5 * m, 9.0) * (1.0 + 0.05 * h), wide = back > 0.0 && back < point ? 0.21 * back : -1.0, body = half_ * (1.0 + tail);
	if (wide > 0.0) body = min(body, max(wide, half_));
	float thin = 1.0 - smoothstep(half_ - soft, half_ + soft, off), thick = 1.0 - smoothstep(body - soft, body + soft, off);
	// (and over the roof it is laid on thicker: the blue behind it would turn its gold to a dull brown)
	return max(max(min(mix(0.36, 0.74, warm) + 0.18 * smoothstep(0.0, 5.0, h), 0.92) * thin, thick * tail * 0.96), 1.0 - smoothstep(wide - soft, wide + soft, off));
}
`;

/** On its way in: off the street, up to the blades, and in. */
const enters = `
// Where a line on its way in is seen on the face, o metres out before it: it comes from before the building, a little from the
// corner's side, up from the street to the louvres, and round up behind the glass.
vec2 inAt(float o, float xi, vec3 eye) {
	float k = 1.0 - o / eye.y;
	return vec2((xi - o * (eye.x + 0.66 * (xi - eye.x)) / eye.y) / k, eye.z + (-2.3 + 2.0 * exp(-o / 0.7) - 0.36 * o * sqrt(o) - eye.z) / k);
}
float entering(float x, float z, vec3 eye, float rise, float side, float m, float t) {
	const float FAR = 5.4;
	float s = 0.0;
	for (int j = 0; j < LINES; j++) {
		float xi = along(float(j), 0.0, side);
		if (x < xi - 1.0 || x > inAt(FAR, xi, eye).x + 1.0) continue;
		// (the line's own point that is nearest: from where it has this point's place along the face, a few steps along it)
		float o = clamp((x - xi) / max((x - eye.x - 0.66 * (xi - eye.x)) / eye.y, 0.05), 0.0, FAR);
		for (int n = 0; n < 4; n++) {
			vec2 q = inAt(o, xi, eye), d = (inAt(o + 0.02, xi, eye) - q) / 0.02;
			o = clamp(o + dot(vec2(x, z) - q, d) / dot(d, d), 0.0, FAR);
		}
		float y = way(-0.3) - 1.3 * o - (2.0 - 2.0 * exp(-o / 0.7)) - rise;
		s = max(s, run(length(vec2(x, z) - inAt(o, xi, eye)) * m, y, float(j), side, m, 0.35, 0.0) * (1.0 - smoothstep(0.5 * FAR, FAR, o)) * within(ends(xi, side, t), z));
	}
	return s;
}
`;

const laid = `
	float rise = side > 0.5 ? uUp.y : uUp.x;
	vec2 e = ends(x, side, T);
	float to = e.y; // (the winter's air fills in behind it)
	float there = (uBoth > 0.5 ? 1.0 - side : 1.0) * on;
	if (there > 0.003 && z < FH + 0.6 && z > e.x - 8.0 && z < e.y + 6.0) {
		vec4 n = nearest(x, z, side, w);
		float a = 0.0, warm = z > 0.0 ? warmed(z, side) : 0.0, air = there * within(e, z);
		if (z > -0.4 && on36) a = run(n.y, way(n.w) - rise, n.x, side, n.z, warm, max(z - OUT, 0.0)) * there * within(ends(along(n.x, 0.0, side), side, T), z);
		if (glass) {
			// (it is behind the frames and the floors' edges, and what is beside it is a little darker, a blind the most)
			lin *= 1.0 - 0.34 * warm * exp(-n.y * n.y / (0.16 * n.z * n.z)) * air * d.g;
			a *= smoothstep(0.35, 0.92, d.g) * (1.0 - 0.5 * smoothstep(0.72, 0.84, v));
			// (the air itself, by its warmth: thin, and thinner before a blind, for it is not the room's)
			a = max(a, 0.17 * warm * mix(1.0, 0.45, smoothstep(0.30, 0.62, lum(sum))) * air);
			lin *= 1.0 - 0.24 * air * d.g * smoothstep(0.0, 6.0, z);
		}
		vec3 c = heat(warm);
		if (z < 0.6) {
			float comes = entering(x, z, eye, rise, side, n.z, T) * there;
			if (comes > a) { a = comes; c = heat(0.0); }
		}
		lin = mix(lin, c, clamp(a * d.g, 0.0, 1.0));
	}
`;

/** Over the roof: each line goes out from its face and on up, and the sky has it. With both seasons on the one tower only the face
 *  in summer has lines. */
const about = `
	if (!tower && w.y < 0.75) {
		vec2 over = wide(photo()); // (where the page has the picture stand lower, they go on over its edge as they would)
		for (int k = 0; k < 2; k++) {
			if (k == 1 && uBoth > 0.5) continue;
			float sd = float(k), most = k == 1 ? REACH.y : REACH.x;
			vec2 at = onFace(k == 1 ? RIGHT : LEFT, over);
			float X = (k == 1 ? at.x : 1.0 - at.x) * FW, Z = at.y * FH, h = Z - OUT;
			if (h < 0.0 || h > 21.0 || X < -6.0 || X > FW + 12.0) continue;
			vec4 n = nearest(X, Z, sd, over);
			float far = HIGH[which(n.x, sd)];
			float a = run(n.y, way(n.w) - (k == 1 ? uUp.y : uUp.x), n.x, sd, n.z, most, h) * fall(max(0.38 * far, 5.2), far, h) * within(ends(along(n.x, 0.0, sd), sd, T), Z) * on * d.g;
			if (a < 0.003) continue;
			a *= clearOfWords();
			// (as the sky takes its warmth back it pales; and it is brighter than behind the glass, the more so where the page has
			// its words over the picture, for it darkens the sky for them)
			lin = mix(lin, mix(1.0, uWords[0].w > 0.0 ? 1.65 : 1.2, smoothstep(2.0, 9.0, h)) * heat(most * (1.0 - 0.50 * smoothstep(5.2, 0.8 * far, h))), a);
		}
	}
`;

export const openG11 = {
	...openG10,
	frag: towerFrag({ rises: shared + lines, enters, laid, about }),
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
		const run = openG10.create(gl, prog, shown);
		if (gl === noGL) return run;
		const words = U(gl, prog)('uWords');
		/** Frames until the words are looked for again: they move with the window, the language and their typeface. */
		let wait = 0;
		return {
			...run,
			frame(...now) {
				if (now[1] === 0 || wait-- <= 0) {
					wait = 20;
					gl.uniform4fv(words, wordsOver(gl.canvas as HTMLCanvasElement));
				}
				run.frame(...now);
			}
		};
	}
};
