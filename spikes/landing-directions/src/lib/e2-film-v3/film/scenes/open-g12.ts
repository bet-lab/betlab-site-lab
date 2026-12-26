// The double-skin tower through the year (open-g10.ts) with its summer's air drawn as the evening tower's was (open-g3b.ts), by
// day (`?open=g12`): the same tower, days and model as g10's.
//
// Fine threads stand side by side behind both faces, one to every metre and a half or so. They come in from over the street,
// behind the leaves of its trees, into the louvres over the lobby, go up behind the glass, come out between the louvres under the
// roof, each a little its own way, and thin away in the sky. Before the walls their way is drawn where it is, out from the wall
// and up, as the eye has it from the street corner. A few metres of each in every ten are bright, and are carried up it, from the
// street to the roof in some six seconds; outside the glass there is little of it but those. Where the threads bend, the bend goes
// up with the air. Their colour is the air's temperature: the street's 31 °C a cool blue-white, then cream, then the amber of the
// 37 °C at the top, as the model warms it, which pales over the roof as the sky takes it. While the air goes up, the glass behind
// it is as dark as glass in the shade is, so that light threads read on pale blinds.
import { U, noGL, type Run } from '../types.js';
import { openG10, towerAlts, towerFrag } from './open-g10.js';
import { WORDS, wordsOver } from './open-words.js';

const shared = `
const float OUT = 63.4; // where, between the louvres under the roof, the air turns out from the face (m)
const float APART = 1.4; // from thread to thread, along a face (m)
const float HALF = 0.12; // half a thread's width (m)
const float EVERY = 10.5; // from one bright stretch of a thread to the next (m)
const float FAST = 1.3; // how much faster than the tower's other ways (open-g10.ts) the air is shown going up
const float EYE = 40.6; // how far the eye is out from either face, and short of its near corner (m; the one a metre more or less than the other)
const float LEAN = 1.9, TURN = 4.8; // how far out from the face the air goes at the top (m), over how many metres up as they are seen: always rising
const float COMES = 0.075; // how far before the face it is where it is first seen to come in, of the eye's own distance
const float LOW = -3.2, FROM = -8.0; // the foot of the louvres over the lobby, and from how far under them the air is seen to come
const float GROWS = 0.06; // how much wider a thread is for every metre it has gone out (of its width)
const float KEEPS = 3.5, PALES = 5.5; // for how many metres out it is as dense as before, and over how many more it pales
const float PALE = 0.55, THIN = 4.5; // to how much of itself, and over how many metres the sky thins that
const float COOL = 9.0; // and takes its warmth
// The air's colour at a warmth: 0 the street's … 1 the warmest of the day.
vec3 heat(float k) {
	vec3 a = ok(0.930, 0.050, 232.0), b = ok(0.945, 0.040, 98.0), c = ok(0.910, 0.092, 86.0), e = ok(0.880, 0.118, 77.0);
	return labToLin(k < 0.30 ? mix(a, b, k / 0.30) : k < 0.65 ? mix(b, c, (k - 0.30) / 0.35) : mix(c, e, min((k - 0.65) / 0.35, 1.0)));
}
// How far up its way the air at a height is, in the measure it is moved by: it goes the faster the higher it is.
float way(float z) { return 90.0 * log(1.0 + max(z, -20.0) / 90.0); }
// Between which heights the air is, x along a face, as it first comes and as the seasons turn (t, how far a face has turned): it
// is cut off from below toward winter, and climbs in again toward summer. It keeps its own time from place to place, a little.
vec2 ends(float x, float side, float t) {
	float lag = 1.8 * sin(0.9 * x + 2.0 * side) + 1.2 * sin(2.3 * x), from = -40.0, to = uCome + lag;
	if (uBoth < 0.5) {
		if (uBack < 0.5) from = (t < 0.02 ? mix(-40.0, -14.0, t / 0.02) : (t - 0.02) * 900.0 - 14.0) + lag;
		else to = min(to, mix(100.0, -14.0, clamp((t - 0.06) / 0.90, 0.0, 1.0)) + lag);
	}
	return vec2(from, to);
}
float within(vec2 e, float z) { return smoothstep(e.x - 2.0, e.x + 9.0, z) * fall(e.y - 9.0, e.y, z); }
// A thread's own numbers (0 .. 1), the same on every graphics chip.
vec4 own(float i, float side) {
	uvec4 v = uvec4(uint(int(i) + 64), uint(side) + 3u, 11u, 29u) * 1664525u + 1013904223u;
	v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
	v ^= v >> 16u;
	v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
	return vec4(v >> 8u) / 16777216.0;
}
// How far the air's own stirring has moved a thread along the face, near ones alike. (y: its place in the rising air, so a bend
// goes up with it.)
float stir(float x, float y, float side) {
	return (texture(uAir, vec2(x / 150.0 + side * 0.37, y / 310.0)).r - 0.5) * 2.2 + (texture(uAir, vec2(x / 90.0 + side * 0.21, y / 170.0)).g - 0.5) * 0.7;
}
// How bright a thread is along itself: a few metres in every ten, filling toward their upper end and gone soon above it. (lo: the
// rest of it)
float stretch(float q, float lo) { return lo + (1.0 - lo) * smoothstep(0.42, 0.88, q) * fall(0.88, 0.98, q); }
// How far along a face and up it (m) the next pixel to the right is, and the next one down. (on: which way along it is on the
// photograph)
mat2 spans(mat3 m, vec2 w, float on) {
	vec3 f = m * vec3(w, 1.0);
	vec2 q = f.xy / f.z, a = uCrop.zw * uMap.zw / uRes, k = vec2(on * FW, FH) / f.z;
	return mat2((m[0].xy - q * m[0].z) * a.x * k, (m[1].xy - q * m[1].z) * a.y * k);
}
// What there is of the air at a point of a face's plane, x along it from the near corner, z up it (m): threads side by side,
// from under the louvres over the lobby to over the roof. (y: how much of their shade is on what is behind them.)
vec2 air(float x, float z, float side, mat2 px) {
	// under the louvres the further down the further before the face, so the further along it as the eye sees them: they come in
	// from over the street
	float under = max(LOW - z, 0.0) / (LOW - FROM), apart = 1.0 + COMES * under * under, lies = (x + EYE) * 2.0 * COMES * under / ((LOW - FROM) * apart * apart);
	x = (x + EYE) / apart - EYE;
	// at the top each comes out through the louvres, as far as it will, and goes on up
	float h = max(z - OUT, 0.0), q = h / TURN, e = exp(-q * q), seen = LEAN * (x + EYE) / EYE, out_ = seen * (1.0 - e), turns = seen * 2.0 * q * e / TURN;
	float y = way(z), rise = FAST * (side > 0.5 ? uUp.y : uUp.x);
	float st = stir(x, y - rise, side), sways = (mix(0.5, 0.9, smoothstep(0.0, 40.0, z)) + 0.10 * h) * smoothstep(LOW, 6.0, z);
	// (how that moving changes from place to place: over the roof it would tell in how thick they are)
	vec2 bent = h > 0.0 ? 2.0 * sways * vec2(stir(x + 0.5, y - rise, side) - st, (stir(x, y - rise + 0.5, side) - st) * 90.0 / (90.0 + z)) : vec2(0.0);
	x -= st * sways + 0.02 * pow(h, 1.6) * (side > 0.5 ? 1.0 : -1.0);
	// (they are as fine whichever way they run: their width is the screen's, across them)
	float wide = max(HALF / length(vec2(px[0].x, px[1].x)), 1.05) * (1.0 + GROWS * h);
	float lo = mix(0.20, 0.05, max(smoothstep(0.0, 3.0, h), 1.0 - smoothstep(-1.0, 9.0, z))); // (outside the glass, little but the bright)
	float s = 0.0, shade = 0.0, i0 = floor((x - out_) / APART);
	for (int j = -3; j <= 3; j++) {
		float i = i0 + float(j);
		if (i < 0.0 || (i + 0.7) * APART > FW) continue;
		vec4 o4 = own(i, side);
		// (each comes out as far as it will, and never keeps quite still)
		float at = (i + 0.5) * APART + 0.6 * (o4.x - 0.5), k = 0.72 + 0.34 * o4.y + 0.12 * sin(uTime * mix(0.55, 1.0, o4.w) + 6.2832 * o4.x);
		float d = (x - at - k * out_) / length((vec2(1.0 / apart, lies - k * turns) - bent) * px);
		float u = d / wide, v = (d + 0.8 * wide) / (2.0 * wide);
		float line = exp(-u * u), dark = exp(-v * v);
		if (max(line, dark) < 0.004) continue;
		float full = stretch(fract((y - rise * mix(0.92, 1.10, fract(61.0 * o4.x))) / EVERY + o4.z), lo) * mix(0.70, 1.0, o4.w);
		// (those from the far end of a face go out past its corner: less of them)
		full *= mix(1.0, fall(FW - 8.0, FW, at), smoothstep(0.0, 2.0, h));
		s = max(s, line * full);
		shade = max(shade, dark * full);
	}
	return vec2(s, shade) * mix(PALE * exp(-max(h - KEEPS, 0.0) / THIN), 1.0, fall(KEEPS, KEEPS + PALES, h));
}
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

const laid = `
	vec2 e = ends(x, side, T);
	float to = e.y; // (the winter's air fills in behind it)
	float there = (uBoth > 0.5 ? 1.0 - side : 1.0) * on * within(e, z);
	if (there > 0.003 && z < FH + 0.6) {
		float warm = z > 0.0 ? warmed(z, side) : 0.0;
		mat2 px = side > 0.5 ? spans(RIGHT, w, 1.0) : spans(LEFT, w, -1.0);
		vec3 c = heat(warm);
		if (tower && z > -5.0) {
			// (the glass as it is in the shade; not the sky that is seen beside it and through its far edge)
			float dim = there * d.g * smoothstep(-5.0, 5.0, z) * fall(EXHAUST - 0.6, EXHAUST + 0.6, z) * (1.0 - smoothstep(0.055, 0.072, -toLab(sum).z) * smoothstep(33.0, 34.0, x));
			lin *= mix(vec3(1.0), vec3(0.38, 0.44, 0.54), dim);
		}
		vec2 s = z > FROM ? air(x, z, side, px) : vec2(0.0);
		if (z < LOW) s *= mix(s.x, 1.0, smoothstep(LOW - 1.0, LOW, z)) * smoothstep(FROM, 0.5 * (FROM + LOW), z);
		s *= mix(2.1, 1.5, smoothstep(22.0, 46.0, z)) * mix(1.5, 1.0, smoothstep(0.0, 6.0, z)); // (paler air on paler blinds)
		// (behind the glass it is behind the frames and the floors' edges)
		if (glass) s *= smoothstep(0.35, 0.92, d.g) * (1.0 - 0.25 * smoothstep(0.72, 0.84, v));
		s *= there * d.g * clearOfWords() * (1.0 - smoothstep(0.10, 0.45, leaf) * (1.0 - bare)); // (the leaves of the street's trees are before it)
		lin *= 1.0 - 0.25 * min(s.y, 1.8);
		if (glass) lin = mix(lin, c, 0.10 * warm * there * d.g);
		// (where the page has its words over the picture it darkens the top of it for them: there the threads are as much brighter)
		if (uWords[0].w > 0.0) c *= mix(1.0, 1.5, smoothstep(24.0, 60.0, z));
		lin = mix(lin, c, clamp(s.x, 0.0, 0.95));
	}
`;

/** Over the roof: the threads go out from each face and on up, as warm as they came, then paler, till the sky has them. (Amber
 *  that is thin before a blue sky is grey: they stay dense as long as they are to look warm.) With both seasons on the one tower
 *  only the face in summer has air. */
const about = `
	if (!tower && w.y < 0.75) {
		vec2 over = wide(photo()); // (where the page has the picture stand lower, they go on over its edge as they would)
		for (int k = 0; k < 2; k++) {
			if (k == 1 && uBoth > 0.5) continue;
			float sd = float(k), most = k == 1 ? REACH.y : REACH.x;
			vec2 at = onFace(k == 1 ? RIGHT : LEFT, over);
			float X = (k == 1 ? at.x : 1.0 - at.x) * FW, Z = at.y * FH, h = Z - OUT;
			if (h < 0.0 || h > 20.0 || X < -6.0 || X > FW + 14.0) continue;
			vec2 s = air(X, Z, sd, k == 1 ? spans(RIGHT, over, 1.0) : spans(LEFT, over, -1.0));
			float a = s.x * 1.45 * within(ends(X, sd, T), Z) * on * d.g;
			if (a < 0.003) continue;
			// (it cools as it mixes with the street's air; and as much brighter as behind the glass)
			lin = mix(lin, heat(most * exp(-max(h - 0.6, 0.0) / COOL)) * (uWords[0].w > 0.0 ? 1.5 : 1.08), min(a, 0.94) * clearOfWords());
		}
	}
`;

export const openG12 = {
	...openG10,
	frag: towerFrag({ rises: shared, enters: '', laid, about }),
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean, again?: () => void): Run {
		const run = openG10.create(gl, prog, shown);
		if (gl === noGL) return run;
		const words = U(gl, prog)('uWords');
		const canvas = gl.canvas as HTMLCanvasElement;
		/** Frames until the words are looked for again: they move with the window, the language and their typeface. */
		let wait = 0;
		let [w, h] = [0, 0];
		let gone = false;
		// (a frame held still is drawn once: once more, then, when the words have their typeface)
		if (document.fonts.status !== 'loaded')
			void document.fonts.ready.then(() => {
				wait = 0;
				if (!gone) again?.();
			});
		return {
			...run,
			frame(...now) {
				if (now[1] === 0 || wait-- <= 0 || w !== canvas.width || h !== canvas.height) {
					[wait, w, h] = [20, canvas.width, canvas.height];
					gl.uniform4fv(words, wordsOver(canvas));
				}
				run.frame(...now);
			},
			dispose() {
				gone = true;
				run.dispose?.();
			}
		};
	}
};

/** What the frame shows, for those who cannot see it. */
export const openG12Alt = towerAlts(
	{
		en: 'The air is drawn as fine threads: they gather off the street into the louvres above the lobby, rise side by side between the two layers of glass, turning from a cool white to amber as the air warms, and go out through the louvres under the roof to come apart in the sky.',
		ko: '공기는 가는 실로 보인다. 거리에서 로비 위 루버로 모여 들어와 두 유리 사이를 나란히 오르고, 데워질수록 서늘한 흰빛에서 호박빛으로 바뀌며, 지붕 아래 루버로 빠져나가 하늘에서 풀어진다.'
	},
	{
		en: 'air, drawn as fine threads, gathers into the louvres above the lobby, rises between the two layers of glass, warming from a cool white to amber, and goes out through the louvres under the roof.',
		ko: '가는 실로 그린 공기가 로비 위 루버로 모여 들어와 두 유리 사이를 오르며 서늘한 흰빛에서 호박빛으로 데워지고 지붕 아래 루버로 나간다.'
	}
);
