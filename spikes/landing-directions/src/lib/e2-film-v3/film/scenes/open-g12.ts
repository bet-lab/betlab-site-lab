// The double-skin tower through the year (open-g10.ts) with its summer's air drawn as smoke shows it (`?open=g12`): the same
// tower, days and model.
//
// Fine soft strands stand side by side behind both faces, one to every metre and a half. They gather off the street into the
// louvres over the lobby, go up behind the glass and turn out between the louvres under the roof. Stretches of each are
// brighter, and are carried up it, from the street to the roof in some six seconds: they fill from below, and are gone softly
// above their heads. Over the roof each stretch goes on alone, wider and thinner, till the sky has it. Where the strands bend,
// the bend goes up with the air. Their colour is the air's temperature: the street's 31 °C a cool white, then cream, then the
// amber of the 37 °C at the top, as the model warms it, and back again as it mixes with the street's air over the roof. While
// the air goes up, the glass behind it is as dark as glass in the shade is, so that light air reads on pale blinds.
import { U, noGL, type Run } from '../types.js';
import { openG10, towerAlts, towerFrag } from './open-g10.js';
import { WORDS, wordsOver } from './open-words.js';

const shared = `
const float OUT = 63.4; // where, between the louvres under the roof, the air turns out from the face (m)
const float APART = 1.5; // from strand to strand, along a face (m)
const float FAST = 1.3; // how much faster than the tower's other ways (open-g10.ts) the air is shown going up
const float TURN = 3.6; // over how many metres up it turns out
const float THIN = 4.5; // over how many metres the sky thins it
const float COOL = 3.0; // and takes its warmth
// The air's colour at a warmth: 0 the street's … 1 the warmest of the day.
vec3 heat(float k) {
	vec3 a = ok(0.950, 0.024, 235.0), b = ok(0.945, 0.040, 98.0), c = ok(0.910, 0.092, 86.0), e = ok(0.880, 0.118, 77.0);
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
// A strand's own numbers (0 .. 1), the same on every graphics chip.
vec4 own(float i, float side) {
	uvec4 v = uvec4(uint(int(i) + 64), uint(side) + 3u, 11u, 29u) * 1664525u + 1013904223u;
	v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
	v ^= v >> 16u;
	v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
	return vec4(v >> 8u) / 16777216.0;
}
// How far the air's own stirring has moved a strand along the face: near ones alike, so none cross. (y: its place in the rising
// air, so a bend goes up with it.)
float stir(float x, float y, float side) {
	return (texture(uAir, vec2(x / 150.0 + side * 0.37, y / 310.0)).r - 0.5) * 2.2 + (texture(uAir, vec2(x / 90.0 + side * 0.21, y / 170.0)).g - 0.5) * 0.7;
}
// A brighter stretch on its way up: it fills from below, and is gone softly above its head.
float stretch(float q) { return smoothstep(0.18, 0.82, q) * fall(0.82, 1.0, q); }
// The strands: x along the face (their stirring and the breeze taken off it), y how far up its way the air here is and rise how
// far it has come, turned how far it has turned out from the face; wide a strand's half width (m), steep how much wider than it
// is it is cut along the face. Gives how much of them there is, and how much of their shade on what is behind them.
vec2 strands(float x, float y, float rise, float side, float turned_, float turns, float wide, float steep, float h) {
	float s = 0.0, shade = 0.0;
	float i0 = floor((x - 2.4 * turned_) / (1.0 + 2.4 * turned_ / 41.0) / APART);
	for (int j = -2; j <= 2; j++) {
		float i = i0 + float(j);
		if (i < 0.0 || (i + 0.7) * APART > FW) continue;
		vec4 o4 = own(i, side);
		float at = (i + 0.5 + 0.55 * (o4.x - 0.5)) * APART, lean = (at + 41.0) / 41.0 * mix(1.8, 3.1, o4.y);
		float k = lean * turns, w = wide * mix(0.9, 1.15, o4.y);
		float d = (x - at - lean * turned_) / sqrt(steep * steep + k * k);
		float u = d / w, v = (d + 0.22) / (w * 2.4);
		float line = exp(-u * u), dark = exp(-v * v);
		if (max(line, dark) < 0.004) continue;
		// (how fast and where along it are numbers apart: from one they would come to go in step)
		float up = rise * mix(0.90, 1.12, fract(61.0 * o4.x));
		float a = stretch(fract((y - up) / 14.0 + o4.z)), b = stretch(fract((y - up) / 9.5 + o4.w));
		// (a strand is there between them too, but not over the roof: there each stretch goes on alone)
		float low = 0.22 * fall(0.0, 5.0, h);
		float full = mix(low, 1.12, max(a, 0.72 * b)) * mix(0.75, 1.04, fract(61.0 * o4.y));
		// (the sky has them by degrees, some sooner; those from the far end of a face go out past its corner: less of them)
		full *= mix(1.0, mix(0.35, 1.0, fall(FW - 7.0, FW, at)), smoothstep(0.0, 2.0, h));
		full *= exp(-max(h - 3.0, 0.0) / (THIN * mix(0.75, 1.35, o4.x) * mix(0.45, 1.0, fall(FW - 9.0, FW - 1.0, at)))) * fall(15.0, 19.0, h);
		s = 1.0 - (1.0 - s) * (1.0 - line * full);
		shade = max(shade, dark * full);
	}
	return vec2(s, shade);
}
// How many metres of a face a pixel spans, across.
float pixel(mat3 m, vec2 w) {
	vec3 f = m * vec3(w, 1.0);
	vec2 q = f.xy / f.z;
	return abs((m[0].x - q.x * m[0].z) / f.z) * uCrop.z * uMap.z / uRes.x * FW;
}
// What there is of the air at a point of a face's plane from the louvres over the lobby on up: x along it, z up it.
vec2 rising(float x, float z, float side, float px) {
	float h = max(z - OUT, 0.0), q = h * h / (TURN * TURN), y = way(z), rise = FAST * (side > 0.5 ? uUp.y : uUp.x);
	float turned_ = 1.0 - exp(-q), turns = exp(-q) * 2.0 * h / (TURN * TURN);
	float breeze = 0.015 * pow(h, 1.6) * (side > 0.5 ? 1.0 : -1.0);
	float moved = stir(x, y - rise, side) * (mix(0.2, 1.2, smoothstep(0.0, 55.0, z)) + 0.14 * h);
	return strands(x - breeze - moved, y, rise, side, turned_, turns, max(mix(0.175, 0.13, smoothstep(58.0, 66.0, z)) * (1.0 + 0.45 * h), 0.95 * px), 1.0, h);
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

/** On its way in: off the street, up to the blades, and in. */
const enters = `
// Before the building a strand is seen o metres out from the face: it comes from a little toward the corner, up from the street
// to the louvres, and round up behind the glass. How high it is there, and where that is on the face's plane for the eye.
float low(float o) { return -2.3 + 2.0 * exp(-o / 0.7) - 0.36 * o * sqrt(o); }
float seen(float o, vec3 eye) { return eye.z + (low(o) - eye.z) / (1.0 - o / eye.y); }
vec2 entering(float x, float z, vec3 eye, float side, float px) {
	const float FAR = 6.4;
	if (z > seen(0.0, eye) || z < seen(FAR, eye)) return vec2(0.0);
	float a = 0.0, b = FAR; // how far out the strands at this height of the plane are
	for (int n = 0; n < 9; n++) { float c = 0.5 * (a + b); if (seen(c, eye) > z) a = c; else b = c; }
	float o = 0.5 * (a + b), k = 1.0 - o / eye.y, e = o + 0.05, kk = 1.0 - e / eye.y;
	float xi = (x * k + 0.34 * o * eye.x / eye.y) / (1.0 - 0.66 * o / eye.y); // where along the face the strand here goes up
	float to = (xi - e * (eye.x + 0.66 * (xi - eye.x)) / eye.y) / kk, slope = (to - x) / (seen(e, eye) - z), wider = (1.0 - 0.66 * o / eye.y) / k;
	float rise = FAST * (side > 0.5 ? uUp.y : uUp.x), y = way(-0.3) - 1.3 * o - (2.0 - 2.0 * exp(-o / 0.7));
	xi -= stir(xi, y - rise, side) * 0.25;
	return min(1.45 * strands(xi, y, rise, side, 0.0, 0.0, max(0.135, 0.95 * px), sqrt(1.0 + slope * slope) / wider, 0.0), 1.0) * fall(0.40 * FAR, FAR, o);
}
`;

const laid = `
	vec2 e = ends(x, side, T);
	float to = e.y; // (the winter's air fills in behind it)
	float there = (uBoth > 0.5 ? 1.0 - side : 1.0) * on * within(e, z);
	if (there > 0.003 && z < FH + 0.6) {
		float warm = z > 0.0 ? warmed(z, side) : 0.0, px = pixel(side > 0.5 ? RIGHT : LEFT, w);
		vec3 c = heat(warm);
		if (tower && z > -5.0) {
			// (the glass as it is in the shade; not the sky that is seen beside it and through its far edge)
			float dim = there * d.g * smoothstep(-5.0, 5.0, z) * fall(EXHAUST - 0.6, EXHAUST + 0.6, z) * (1.0 - smoothstep(0.055, 0.072, -toLab(sum).z) * smoothstep(33.0, 34.0, x));
			lin *= mix(vec3(1.0), vec3(0.42, 0.49, 0.60), dim);
		}
		vec2 s = z > -0.3 && on36 ? rising(x, z, side, px) : vec2(0.0);
		if (z < 0.4) s = max(s, entering(x, z, eye, side, px));
		// (behind the glass it is behind the frames and the floors' edges)
		if (glass) s *= smoothstep(0.35, 0.92, d.g) * (1.0 - 0.45 * smoothstep(0.72, 0.84, v));
		s *= there * d.g * clearOfWords();
		if (glass) {
			lin *= 1.0 - 0.30 * s.y;
			lin = mix(lin, c, 0.10 * warm * there * d.g);
		}
		// (where the page has its words over the picture it darkens the top of it for them: there the strands are as much brighter)
		if (uWords[0].w > 0.0) c *= mix(1.0, 1.5, smoothstep(24.0, 60.0, z));
		lin = mix(lin, c, clamp(s.x * mix(0.80, 1.12, warm), 0.0, 0.94));
	}
`;

/** Over the roof: the stretches go out from each face and on up, wider, thinner and cooler, and the sky has them. With both
 *  seasons on the one tower only the face in summer has air. */
const about = `
	if (!tower && w.y < 0.75) {
		vec2 over = wide(photo()); // (where the page has the picture stand lower, they go on over its edge as they would)
		for (int k = 0; k < 2; k++) {
			if (k == 1 && uBoth > 0.5) continue;
			float sd = float(k), most = k == 1 ? REACH.y : REACH.x;
			vec2 at = onFace(k == 1 ? RIGHT : LEFT, over);
			float X = (k == 1 ? at.x : 1.0 - at.x) * FW, Z = at.y * FH, h = Z - OUT;
			if (h < 0.0 || h > 20.0 || X < -6.0 || X > FW + 14.0) continue;
			vec2 s = rising(X, Z, sd, pixel(k == 1 ? RIGHT : LEFT, over));
			float a = s.x * mix(1.12, 0.80, smoothstep(1.0, 7.0, h)) * within(ends(X, sd, T), Z) * on * d.g;
			if (a < 0.003) continue;
			// (it cools as it mixes with the street's air; and as much brighter as behind the glass)
			lin = mix(lin, heat(most * exp(-max(h - 0.6, 0.0) / COOL)) * (uWords[0].w > 0.0 ? 1.5 : 1.08), min(a, 0.94) * clearOfWords());
		}
	}
`;

export const openG12 = {
	...openG10,
	frag: towerFrag({ rises: shared, enters, laid, about }),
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
