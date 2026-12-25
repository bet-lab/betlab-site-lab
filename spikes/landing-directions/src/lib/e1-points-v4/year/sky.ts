// The light of a year over the lab: across, its days; down, the hours from midnight to midnight. A dot's light is the
// sky's at its own day and hour, the sun's height there gives it (sun.ts), and the nights have their moons.
import { CLOCK, COLS, PAD, PLACE, table } from './sun.js';
import type { Numbers } from '../dots/field.js';

type RGB = [number, number, number];

/** the sky by the sun's height (°): its colour, how much its light is lifted, and the size of its dots */
const STOPS: [number, string, number, number][] = [
	[-90, '#060d16', 1, 0],
	[-18, '#07111e', 1, 0.3],
	[-14, '#0a1a36', 1, 0.5],
	[-10.5, '#12285a', 1, 0.68],
	[-7.5, '#2a3a7a', 1, 0.8],
	[-5, '#574585', 1, 0.9],
	[-3.2, '#91507f', 1, 0.98],
	[-1.7, '#cf6167', 1.04, 1.03],
	[-0.2, '#f5824a', 1.16, 1.07],
	[1.6, '#ffa957', 1.2, 1.06],
	[4, '#ffd08d', 1.08, 1.02],
	[7.5, '#ecdab6', 0.96, 0.98],
	[12, '#b9cfd2', 0.92, 0.95],
	[19, '#7bb2d2', 0.92, 0.93],
	[29, '#589fcd', 0.94, 0.92],
	[43, '#5fadde', 0.95, 0.94],
	[60, '#7cc3ee', 0.97, 0.98],
	[79, '#a0dafb', 1, 1.02]
];

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const srgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const lab = (hex: string): RGB => {
	const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
	];
};
const rgb = ([L, a, b]: RGB): RGB => {
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	const f = (x: number) => srgb(Math.min(1, Math.max(0, x)));
	return [
		f(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
		f(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
		f(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
	];
};
const LABS = STOPS.map((s) => lab(s[1]));

/** The sky at a height of the sun: colour (sRGB, may pass 1 where it glows) and the size of a dot. Mixed in OKLab, so
 *  that the way from the violet through the fire to the blue never goes through grey. */
export const sky = (h: number): [number, number, number, number] => {
	let i = 0;
	while (i < STOPS.length - 2 && h > STOPS[i + 1][0]) i++;
	const a = STOPS[i], b = STOPS[i + 1], k = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0])));
	const c = rgb([0, 1, 2].map((n) => LABS[i][n] + (LABS[i + 1][n] - LABS[i][n]) * k) as RGB), up = a[2] + (b[2] - a[2]) * k;
	return [c[0] * up, c[1] * up, c[2] * up, a[3] + (b[3] - a[3]) * k];
};

/** the heights the ramp holds, its first and last texel (°) */
const LOW = -20, HIGH = 80, STEPS = 1024;
export const ramp = (): Numbers => {
	const data = new Float32Array(STEPS * 4);
	for (let i = 0; i < STEPS; i++) data.set(sky(LOW + ((HIGH - LOW) * i) / (STEPS - 1)), i * 4);
	return { w: STEPS, h: 1, data, per: 4 };
};

/** the tables of the years shown, one under the other */
export const tables = (years: number[]): Numbers => {
	const data = new Float32Array(COLS * 2 * 4 * years.length);
	years.forEach((y, i) => data.set(table(y), i * COLS * 2 * 4));
	return { w: COLS, h: 2 * years.length, data, per: 4 };
};

const R = Math.PI / 180;

/** what both the smooth sky and its dots read */
const shared = /* glsl */ `
uniform sampler2D uSun;
uniform sampler2D uRamp;
uniform sampler2D uDays;
uniform vec4 uBand;   // px where the hours start and end, and those hours
uniform vec4 uYear;   // the year shown, the one it gives way to, how far, its days
uniform float uDawn;  // the year waking, 0…1
uniform float uAwake; // how far its moons have come
uniform float uAir;   // how much the clouds show
uniform float uTop;   // where the head line ends in the picture (px)
uniform vec4 uText;   // the words' box (px)
uniform float uClear; // how much the dots keep out of it
uniform float uFoot;  // where the days of the news have their foot (px)
uniform vec4 uTell;   // the box of the title told beside its day (px)
uniform float uTold;  // how much the air has cleared round it
uniform float uMoon;  // a moon's radius (px)
const float PI = 3.14159265;
const float SL = ${Math.sin(PLACE.lat * R).toFixed(6)}, CL = ${Math.cos(PLACE.lat * R).toFixed(6)};

vec4 daily(float d, float h, float year, int row) {
	float x = clamp(d + (h - 12.0) / 24.0 + ${PAD}.0, 0.0, ${COLS - 1}.0);
	int i = int(floor(x)), y = int(year) * 2 + row;
	return mix(texelFetch(uSun, ivec2(i, y), 0), texelFetch(uSun, ivec2(min(i + 1, ${COLS - 1}), y), 0), fract(x));
}
// the sine of the sun's and the moon's height, and how much of the moon is lit
vec3 lights(float d, float h, float year) {
	vec4 a = daily(d, h, year, 0);
	float H = (h + a.y + ${CLOCK.toFixed(4)} - 12.0) * PI / 12.0;
	float sun = SL * sin(a.x) + CL * cos(a.x) * cos(H);
	float moon = SL * sin(a.w) + CL * cos(a.w) * cos(H - a.z);
	return vec3(sun, moon, daily(d, h, year, 1).x);
}
vec4 rampAt(float deg) {
	float x = clamp((deg - (${LOW}.0)) / ${HIGH - LOW}.0, 0.0, 1.0) * ${STEPS - 1}.0;
	int i = int(x);
	return mix(texelFetch(uRamp, ivec2(i, 0), 0), texelFetch(uRamp, ivec2(min(i + 1, ${STEPS - 1}), 0), 0), fract(x));
}
// day (0…its days) and hour of a place of the picture
vec2 when(vec2 p) {
	return vec2(p.x / uRes.x * uYear.w, mix(uBand.z, uBand.w, (p.y - uBand.x) / (uBand.y - uBand.x)));
}
// how thick the air is: days that differ a little from their neighbours, and clouds that pass slowly
float air(vec2 dh) {
	float day = floor(dh.x);
	float veil = noise(vec2(dh.x * 0.16, 3.1)) * 0.6 + noise(vec2(day * 0.71, 9.7)) * 0.4;
	float t = uTime * 0.05;
	float pass = noise(vec2(dh.x * 0.34 - t, dh.y * 0.5 + day * 0.37)) * 0.6 + noise(vec2(dh.x * 1.1 - t * 1.7, dh.y * 1.1 + day * 1.9)) * 0.4;
	return smoothstep(0.34, 0.86, veil * 0.55 + pass * 0.6) * uAir;
}
// The year wakes as a day does, all of its days at once: the hours come down from the night, so that the light is first
// at midsummer's dawn and goes from there to both ends of the year, and leaves midsummer's evening last. How far a
// place has woken (x), and how fresh its light is (y).
vec2 waking(vec2 dh, float loose) {
	// (it lingers over the mornings and the evenings, and is quick through the day)
	float past = 2.6 + 25.0 * uDawn - 1.2 * sin(4.0 * PI * (uDawn - 0.148)) - dh.y + (loose - 0.5) * 1.3;
	return vec2(smoothstep(0.0, 1.8, past), exp(-max(past, 0.0) / 2.6) * (1.0 - smoothstep(0.8, 1.0, uDawn)));
}
// the sky's colour and dot, and whether it is night
vec4 skyAt(vec2 dh, float clear, out float night) {
	// a picture that opens earlier, to leave the words the dark, opens on more night: not on the evening before
	dh.y = max(dh.y, -2.0);
	vec3 a = lights(dh.x, dh.y, uYear.x);
	if (uYear.z > 0.0) a = mix(a, lights(dh.x, dh.y, uYear.y), uYear.z);
	float deg = asin(clamp(a.x, -1.0, 1.0)) / PI * 180.0;
	vec4 c = rampAt(deg);
	float w = air(dh) * (1.0 - clear);
	float low = 1.0 - smoothstep(0.0, 14.0, abs(deg - 1.0));
	// thick air takes the fire out of a low sun and the depth out of a high one
	vec3 dull = mix(vec3(dot(c.rgb, vec3(0.3, 0.5, 0.2))) * vec3(0.72, 0.8, 0.98), c.rgb, 0.42);
	c.rgb = mix(c.rgb, dull * mix(1.0, 0.7, low), w * mix(0.7, 0.62, low) * smoothstep(-12.0, -2.0, deg));
	c.a *= 1.0 - 0.2 * w;
	night = 1.0 - smoothstep(-16.0, -7.0, deg);
	return c;
}
// how far a place is from a box (px)
float off(vec2 p, vec4 box) {
	return length(max(max(box.xy - p, p - box.xy - box.zw), 0.0));
}
// How much the air clears for the title told: whole behind its words, and from there less and less, unevenly, into the
// day around it, so that it has neither edge nor corner
float cleared(vec2 p) {
	if (uTold <= 0.0) return 0.0;
	vec2 half_ = uTell.zw * 0.5, q = abs(p - uTell.xy - half_) / (half_ + 26.0);
	float d = pow(dot(q * q, q), 1.0 / 3.0) * mix(0.84, 1.16, noise(p / 19.0 + 5.0));
	return uTold * (1.0 - smoothstep(0.86, 1.5, d));
}
// Each night's moon, at the hour it stands highest over the lab: the disc as it is lit then, its right side while it
// waxes and its left while it wanes. The light, and how much of the place the disc covers. A new moon passes at noon.
vec4 moons(vec2 p, vec2 dh, float soft) {
	float perHour = (uBand.y - uBand.x) / (uBand.w - uBand.z), perDay = uRes.x / uYear.w;
	// (they stand apart as long as a day's delay is more than a disc)
	float room = smoothstep(1.3, 1.9, 0.84 * perHour / (2.0 * uMoon)) * uAwake;
	if (room <= 0.0) return vec4(0.0);
	int y = int(uYear.x), reach = int(ceil((uMoon + 1.0) / perDay));
	for (int i = -reach; i <= reach; i++) {
		float day = floor(dh.x) + float(i);
		if (day < 0.0 || day >= uYear.w) continue;
		vec4 a = daily(day, 12.0, float(y), 0);
		float top = 12.0 - a.y - ${CLOCK.toFixed(4)} + a.z * 12.0 / PI;
		top += 24.0 * floor((dh.y - top) / 24.0 + 0.5);
		// (it goes on along its way between noon and then)
		a = daily(day, top, float(y), 0);
		float late = 12.0 - a.y - ${CLOCK.toFixed(4)} + a.z * 12.0 / PI;
		top = late + 24.0 * floor((top - late) / 24.0 + 0.5);
		vec2 mid = vec2((day + 0.5) * perDay, uBand.x + (top - uBand.z) * perHour);
		if (length(p - mid) > uMoon * (1.0 + soft)) continue;
		// (it comes and goes by its size: at the end of its night, and by the words, the menu and the names of the months)
		float sun = SL * sin(a.x) + CL * cos(a.x) * cos((top + a.y + ${CLOCK.toFixed(4)} - 12.0) * PI / 12.0);
		float on = room * (1.0 - smoothstep(-0.25, -0.2, sun)) * smoothstep(6.0, 16.0, uFoot - mid.y) * smoothstep(uTop + 6.0, uTop + 16.0, mid.y);
		on *= mix(1.0, smoothstep(12.0, 20.0, off(mid, uText)), uClear);
		if (on < 0.3) continue;
		vec2 at = (p - mid) / (uMoon * on);
		float far = length(at);
		// the line between its day and its night is half an ellipse
		float edge = sqrt(max(0.0, 1.0 - at.y * at.y)) * cos(a.z), side = sin(a.z) >= 0.0 ? at.x : -at.x;
		float lit = smoothstep(-soft, soft, side - edge), full = 0.5 - 0.5 * cos(a.z);
		vec3 c = mix(vec3(0.075, 0.1, 0.145), mix(vec3(0.56, 0.62, 0.7), vec3(1.0, 0.96, 0.86), full * full) * mix(0.72, 1.04, full * full), lit);
		return vec4(c, 1.0 - smoothstep(1.0 - soft, 1.0 + soft, far));
	}
	return vec4(0.0);
}
`;

export const back = /* glsl */ `${shared}
uniform float uWhole;
vec3 back(vec2 p) {
	vec2 dh = when(p);
	vec3 ground = vec3(6.0, 13.0, 22.0) / 255.0;
	if (dh.y < uBand.z - 0.01 || p.y > uBand.y) return ground;
	float night, clear = cleared(p);
	vec4 c = skyAt(dh, clear, night);
	vec2 w = waking(dh, 0.5);
	// (round the title told the sky is whole)
	vec3 col = mix(ground, c.rgb, mix(uWhole, 1.0, clear) * w.x * (1.0 + 0.8 * w.y * (1.0 - clear)) * (1.0 - night));
	if (night > 0.0) {
		vec4 m = moons(p, dh, 0.6 / (uMoon * uDpr));
		col = mix(col, m.rgb, m.a);
	}
	return col;
}
`;

export const ink = /* glsl */ `${shared}
uniform vec4 uMark;  // the day being read, how strong, how wide (days)
uniform vec3 uNow;   // the day and hour it is now, how strong
// the days of the news: in daylight, and on into the night
const vec3 GOLD = vec3(1.0, 0.93, 0.7), LAMP = vec3(1.0, 0.75, 0.42);

vec4 ink(inout vec2 p, vec2 cell, vec3 r) {
	if (p.y < uBand.x - uCell || (p.y > uBand.y && abs(p.y - uFoot) > uCell)) return vec4(0.0);
	vec2 dh = when(p);
	float night, clear = cleared(p);
	vec4 c = skyAt(dh, clear, night);
	vec2 w = waking(dh, r.y);
	// before it wakes the year is there already, faint
	vec3 col = c.rgb * mix(0.16, 1.0, w.x);
	float size = c.a * mix(0.62, 1.0, w.x);
	// where the light has just come it stands higher
	col *= 1.0 + 0.9 * w.y;
	size *= 1.0 + 0.16 * w.y;
	col *= 0.86 + 0.28 * r.z;

	// at night: a few stars (they keep out of the words' way)
	float edge = smoothstep(9.0, 26.0, uFoot - p.y) * smoothstep(uTop, uTop + 36.0, p.y);
	edge *= mix(1.0, smoothstep(6.0, 40.0, off(p, uText)), uClear);
	float star = step(r.z, 0.01) * night * edge * mix(0.4, 1.0, w.x);
	col += vec3(0.5, 0.58, 0.72) * star * (0.25 + 0.45 * r.x);
	size = max(size, star * 0.5);

	// the days of the news: (how much, pointed at or read, a line, not a veil) of the strongest day this dot covers
	float days = uYear.w / uRes.x;
	float hour = (uBand.w - uBand.z) / (uBand.y - uBand.x);
	float reach = max(0.5, uCell * days * 0.5);
	bool foot = abs((cell.y + 0.5) * uCell - uFoot) < uCell * 0.5;
	vec3 hit = vec3(0.0);
	float hitDay = 0.0;
	int a = int(floor(dh.x - reach + 0.5)), b = int(ceil(dh.x + reach - 0.5));
	if (foot) {
		// their foot: a dot a day over the names of the months, or a dot for every few where a day is narrower than a dot
		float n = ceil(uCell * days), k = ceil(cell.x * uCell * days / n - 0.5);
		hitDay = (k + 0.5) * n;
		a = int(k * n);
		b = hitDay < (cell.x + 1.0) * uCell * days ? a + int(n) - 1 : a - 1;
	}
	for (int i = a; i <= min(b, a + 4); i++) {
		if (i < 0 || i > 365) continue;
		vec4 t = texelFetch(uDays, ivec2(i, int(uYear.x)), 0), u = texelFetch(uDays, ivec2(i, int(uYear.y)), 0);
		t.xy *= 1.0 - uYear.z;
		u.xy *= uYear.z;
		if (u.x + u.y > t.x + t.y) t = u;
		if (t.x + t.y > hit.x + hit.y) {
			hit = t.xyz;
			if (!foot) hitDay = float(i) + 0.5;
		}
	}
	if (foot) {
		float on = step(0.01, hit.x) * w.x;
		p = mix(p, vec2(hitDay / days, uFoot), on);
		col = mix(col, LAMP * (1.0 + 0.6 * hit.y), on);
		size = mix(size, 0.86 + 0.3 * hit.y, on);
		return vec4(col, size);
	}
	if (hit.x + hit.y > 0.0) {
		// A day is one line, from the evening before down to its foot, finer as the night goes on. Between the first and
		// the last day of a longer stay there is a veil of the same light: so many of its dots.
		float deg = asin(clamp(lights(dh.x, dh.y, uYear.x).x, -1.0, 1.0)) / PI * 180.0, up = smoothstep(-4.0, 9.0, deg);
		float from = dh.y < 12.5 ? exp(min(0.0, deg + 2.0) / 12.0) * smoothstep(-3.5, 1.0, dh.y) : 1.0, line = hit.z;
		float on = step(p.y, uFoot) * mix(1.0, smoothstep(6.0, 30.0, off(p, uText)), uClear) * smoothstep(uTop, uTop + 44.0, p.y) * w.x;
		on *= mix(step(fract(52.9829 * fract(dot(cell, vec2(0.06711, 0.00584)))), hit.x + 0.24 * hit.y), min(1.0, hit.x + hit.y), line) * from;
		if (on > 0.04) {
			float l = (hitDay - 0.5) / days, e = min(1.5, 0.5 / days);
			p.x = clamp(p.x, l + e, l + 1.0 / days - e);
			col = mix(LAMP, GOLD * 1.06, up) * (1.0 + 0.3 * hit.y) * mix(1.0, 0.86 + 0.28 * r.z, 0.5);
			size = mix(mix(0.66, 0.92, line), mix(0.9, 1.1, line), up) * (1.0 + 0.12 * hit.y) * sqrt(on);
		}
	}
	// the day being read, a soft light that moves along the year
	float far = (dh.x + 0.5 - uMark.x) / uMark.z;
	float glow = exp(-far * far) * uMark.y;
	col = mix(col, max(col * 1.4, vec3(0.42, 0.4, 0.36)), glow * 0.7);
	size = mix(size, 1.1, glow * 0.6);
	// (the dots give way to the title told, and to the moons)
	size *= 1.0 - clear;
	if (night > 0.0) size *= 1.0 - moons(p, dh, 0.35).a;

	// now: one dot that breathes, in the light of a lamp
	vec2 to = vec2(uNow.x / days, uBand.x + (uNow.y - uBand.z) / hour);
	if (uNow.z > 0.0 && to.y > uTop + 8.0 && floor(to / uCell) == cell) {
		p = to;
		col = mix(col, vec3(1.0, 0.84, 0.6) * (1.9 + 0.9 * sin(uTime * 1.3)), uNow.z);
		size = mix(size, 2.1, uNow.z);
	}
	return vec4(col, size);
}
`;
