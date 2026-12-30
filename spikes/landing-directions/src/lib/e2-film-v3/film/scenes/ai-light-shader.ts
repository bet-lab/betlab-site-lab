// The light of ?ai=e on the walls of its street, a pixel at a time. Every ledge of a front lets daylight past, a ray to a day:
// where along the ledge it left it is the day, and how far down the wall it reaches is how much electricity the building used on
// it. So a week is a patch of light and its weekend a gap, and a year runs over a front's ledges from its roof down. The light
// falls aslant, as one sun's does on two walls that stand across from one another.
//
// The camera that took the photograph is known (x to the right, y away from it, z up; metres), so the wall under a pixel is too.
import { HEAD } from '../glsl.js';

/** The photograph is so many times as wide as it is high. */
export const SHAPE = 4 / 3;
/** The six old fronts by where they stand along the street (from, to), and the ledges the light comes over (their height), the
 *  first of them the roof's own; a front with fewer than six has the last one's again. */
const FRONTS: readonly { y: readonly [number, number]; z: readonly number[] }[] = [
	{ y: [17.32, 23.58], z: [14.05, 10.9, 7.7, 4.5] },
	{ y: [24.15, 30.15], z: [17.2, 14.3, 11.05, 7.85, 4.6] },
	{ y: [30.41, 36.95], z: [21.1, 17.9, 14.6, 11.25, 7.95, 4.7] },
	{ y: [37.42, 43.3], z: [14, 10.85, 7.65, 4.45] },
	{ y: [43.93, 50.5], z: [17.35, 14.3, 11.1, 7.85, 4.65] },
	{ y: [50.97, 59.75], z: [21, 18.1, 14.75, 11.45, 8.1, 4.8] }
];
/** Those the new building runs like, by the same order. */
const ALIKE = [1, 0, 1, 1, 0, 1];
/** How strong the light is on each: dark brick gives little of it back, and it is to be seen there before it goes. (On the brick
 *  itself, not on what is white on it.) */
const LIT = [1, 2.6, 1, 1, 2.6, 1.4];
/** The new building's own ledges, its roof first, and the day of the year each one's row begins on (the last: where the last row
 *  ends). It opened on the 22nd of February, day 52. */
const LEDGES = [19.25, 14.72, 11.2, 7.69, 4.16];
export const OPENED = 52;
/** The first day that is not measured there. */
export const TOLD_FROM = 66;
const ROWS = [OPENED, 130, 208, 286, 365];
/** How wide a day is there (m), how far to the left the light goes on each metre it falls, and how far in from the front's edge
 *  each row begins. A row has eleven weeks and a day, and in the height of a storey the light goes on by eight: so the weekends
 *  run down through all four rows as one slanted shade, and the front is lit as by one sun. */
const DAY = 0.157;
const LEAN = 0.3568;
const INSET = [1.1, 0.74, 0.74, 0.743];

const f = (v: number) => (Number.isInteger(v) ? `${v}.0` : `${v}`);
const list = (type: string, v: readonly number[]) => `${type}[${v.length}](${v.map(type === 'int' ? String : f).join(', ')})`;

export const frag = `${HEAD}
float haloGate(vec2 q) { return 0.0; }
uniform sampler2D uDays;   // a day to a texel, a row to a building (the old fronts in the street's order, then the new one)
uniform float uNow;        // how far the year is told: the day the light is written to
uniform float uOld;        // how far the light has come up the street, 0 … 1
uniform float uOwn;        // … and over the new building's own two weeks
uniform float uOthers;     // what is left of the light of those that run otherwise
uniform vec2 uMonth;       // the month that is being written there (its first day, and the one after its last): the four's records
                           // of that month are blue as well
uniform float uWave;       // … how far they are

const float LEFT = -3.59, RIGHT = 9.78;
const float FROM[6] = ${list('float', FRONTS.map((o) => o.y[0]))};
const float TO[6] = ${list('float', FRONTS.map((o) => o.y[1]))};
const int MANY[6] = ${list('int', FRONTS.map((o) => o.z.length))};
const float ALIKE[6] = ${list('float', ALIKE)};
const float LIT[6] = ${list('float', LIT)};
const float OVER[36] = ${list('float', FRONTS.flatMap((o) => Array.from({ length: 6 }, (_, i) => o.z[Math.min(i, o.z.length - 1)])))};
const float LEDGE[5] = ${list('float', LEDGES)};
const float ROW[5] = ${list('float', ROWS)};
const float INSET[4] = ${list('float', INSET)};
// How far down from its ledge light is asked for, on the old fronts and on the new one (m).
const vec2 ENDS = vec2(4.6, 5.4);

// How much light a day's ray leaves at a point: t days beside its middle, o metres under the ledge, x its use, on a floor so
// many times as high as a common one; foot is how many days a pixel is wide there; g how much of it has come. (Seven of them
// are asked at a point: a ray is at its end where the next one takes its place.)
float ray(float t, float o, float x, float high, float foot, float g) {
	float L = (0.35 + 2.5 * x) * high * g + 0.02;
	float w = 1.45 * (0.42 + 0.25 * min(o / 2.5, 1.4));
	float wide = sqrt(w * w + 0.36 * foot * foot);
	float side = exp(-pow(abs(t) / wide, 2.4)) * w / wide * (1.0 - smoothstep(2.6, 3.5, abs(t)));
	float body = 1.0 / (1.0 + exp(clamp((o - L) / (0.05 + 0.16 * L), -30.0, 30.0)));
	return side * body * (0.08 + 0.92 * pow(min(x, 1.1), 1.3)) * g;
}
float use(int day, int row) { return texelFetch(uDays, ivec2(day, row), 0).r * 1.2; }
// Light begins softly under a ledge and thins out down the wall, to nothing where it is not asked for any more (end), and days
// that run into one another do not pile it up.
float spread(float i, float o, float off, float px, float end) {
	i *= (0.7 + 0.3 * exp(-o / 1.2)) * smoothstep(0.04 - px, 0.26 + px, off) * (1.0 - smoothstep(end - 1.2, end, off));
	return i / (1.0 + 0.28 * i);
}

// (daylight, the model's; and the shade that comes over those that run otherwise, soft at a front's edges. lit is how light the
// wall is there)
vec3 oldFronts(vec2 p, float lit) {
	if (p.x > 0.362) return vec3(0.0);
	float y = 0.9813 * -8.5 / (p.x - 0.5);
	int k = -1;
	for (int i = 0; i < 6; i++) if (y > FROM[i] && y < TO[i]) k = i;
	if (k < 0) return vec3(0.0);
	float z = 8.6 + (0.5623 - p.y) * y / (0.9813 * ${f(SHAPE)});
	float shade = (1.0 - uOthers) * (1.0 - ALIKE[k]) * smoothstep(0.0, 0.8, y - FROM[k]) * smoothstep(0.0, 0.8, TO[k] - y) * smoothstep(0.0, 1.4, OVER[k * 6] - z) * smoothstep(0.0, 3.0, z);
	float share = mix(uOthers, 1.15 - 0.15 * uOthers, ALIKE[k]);
	float g = smoothstep(0.0, 1.0, (uOld * 58.0 - (y - 16.7)) / 15.0);
	if (share * g < 0.002) return vec3(0.0, 0.0, shade);
	float px = y / (0.9813 * ${f(SHAPE)}) * uCrop.w / uRes.y;
	float per = 365.0 / float(MANY[k]);
	float day = (TO[k] - FROM[k]) / per;
	float foot = y / (0.5 - p.x) * uCrop.z / uRes.x / day;
	int low = MANY[k] - 1;
	while (low > 0 && OVER[k * 6 + low] < z - 0.06) low--;
	vec2 all = vec2(0.0);
	for (int n = 0; n < 2; n++) {
		int j = low - n;
		if (j < 0) break;
		float off = OVER[k * 6 + j] - z;
		if (off < -0.06 || off > ENDS.x) continue;
		float o = max(off, 0.0);
		// (a row has the days whose middles are in it, so that each is in one)
		float a = float(j) * per, b = float(j + 1) * per;
		float s = a + (y - FROM[k] - 0.6 * o) / day;
		float i0 = floor(s);
		vec2 sum = vec2(0.0);
		for (int q = -3; q <= 3; q++) {
			float i = i0 + float(q);
			if (i + 0.5 < a || i + 0.5 >= b || i < 0.0 || i > 364.0) continue;
			float read = clamp(i + 1.0 - uMonth.x, 0.0, 1.0) * clamp(uMonth.y - i, 0.0, 1.0) * uWave * ALIKE[k];
			sum += ray(s - i - 0.5, o, use(int(i), k), 0.94, foot, g) * vec2(1.0 - read, 1.3 * read);
		}
		float whole = sum.x + sum.y;
		if (whole > 0.0) all += sum * spread(whole, o, off, px, ENDS.x) / whole;
	}
	// (less of it reaches the foot of a street)
	return vec3(all * share * mix(LIT[k], 1.0, smoothstep(0.03, 0.12, lit)) * smoothstep(2.0, 9.0, z), shade);
}

vec2 newFront(vec2 p) {
	float x = -1.5 + (p.x - 0.5) * 40.0 / 0.9813;
	if (x < LEFT || x > RIGHT) return vec2(0.0);
	float z = 8.6 + (0.5623 - p.y) * 40.0 / (0.9813 * ${f(SHAPE)});
	if (z > LEDGE[0]) return vec2(0.0);
	float px = 40.0 / (0.9813 * ${f(SHAPE)}) * uCrop.w / uRes.y;
	int low = 3;
	while (low > 0 && LEDGE[low] < z - 0.06) low--;
	vec2 all = vec2(0.0);
	for (int n = 0; n < 2; n++) {
		int j = low - n;
		if (j < 0) break;
		float off = LEDGE[j] - z;
		if (off < -0.06 || off > ENDS.y) continue;
		float o = max(off, 0.0);
		float a = ROW[j], b = ROW[j + 1];
		float s = a + (x - LEFT - INSET[j] + ${LEAN} * o) / ${DAY};
		float foot = 40.0 / 0.9813 * uCrop.z / uRes.x / ${DAY};
		float high = (LEDGE[j] - LEDGE[j + 1]) / 3.52;
		float i0 = floor(s);
		vec2 sum = vec2(0.0);
		for (int q = -3; q <= 3; q++) {
			float i = i0 + float(q);
			if (i < a - 0.5 || i > b - 0.5) continue;
			bool own = i < ${f(TOLD_FROM)};
			float g = own ? smoothstep(0.0, 1.0, (uOwn * 19.0 - (i - ${f(OPENED)})) / 5.0) : smoothstep(0.0, 1.0, (uNow - i) / 9.0);
			if (g < 0.004) continue;
			float r = ray(s - i - 0.5, o, use(int(i), 6), high, foot, g);
			// (where it is being written it is a little brighter)
			float d = (uNow - i - 6.0) / 7.0;
			if (own) sum.x += r; else sum.y += r * (1.0 + 0.5 * exp(-d * d) * uWave);
		}
		float whole = sum.x + sum.y;
		if (whole > 0.0) all += sum * spread(whole, o, off, px, ENDS.y) / whole;
	}
	return all;
}

void main() {
	vec2 p = photo();
	vec3 c = toLin(grade(texture(uBase, p).rgb));
	vec3 on = p.x < 0.42 ? oldFronts(p, lum(c)) : vec3(newFront(p), 0.0);
	c *= 1.0 - 0.42 * on.z * uRead;
	// where it can fall: not under what stands out from a wall, and little of it is seen on glass
	vec2 light = on.xy * texture(uData, p).r * 1.25 * smoothstep(0.0, 1.0, uRead);
	if (light.x + light.y > 0.0) {
		// thin cloud goes by
		float cloud = 1.0 + 0.10 * sin(dot(p, vec2(5.1, 2.3)) - 0.31 * uTime) + 0.07 * sin(dot(p, vec2(-7.7, 6.1)) + 0.43 * uTime + 1.7);
		vec3 wall = mix(c, vec3(lum(c)), 0.45);
		c += wall * cloud * (light.x * 4.4 * vec3(1.05, 0.98, 0.87) + light.y * 3.3 * vec3(0.26, 0.6, 1.3));
	}
	o = vec4(toSrgb(c) + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
