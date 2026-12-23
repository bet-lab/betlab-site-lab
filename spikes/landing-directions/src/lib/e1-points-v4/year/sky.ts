// The light of a year over the lab: across, its days; down, the hours from midnight to midnight. A dot's light is the
// sky's at its own day and hour — the sun's height there gives it (sun.ts), the moon's what is left at night.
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
	[7, '#efe2bd', 0.96, 0.98],
	[10.5, '#afd0d2', 0.9, 0.94],
	[16, '#6ea9c6', 0.9, 0.92],
	[26, '#4588b5', 0.9, 0.9],
	[42, '#316fa3', 0.9, 0.9],
	[60, '#275e93', 0.9, 0.9],
	[79, '#215285', 0.9, 0.9]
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
uniform float uAir;   // how much the clouds show
uniform float uTop;   // where the head line ends in the picture (px)
uniform vec4 uText;   // the words' box (px)
uniform float uClear; // how much the dots keep out of it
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
// the sky's colour and dot, and what is left of the light at night
vec4 skyAt(vec2 dh, out float night, out float moon) {
	vec3 a = lights(dh.x, dh.y, uYear.x);
	if (uYear.z > 0.0) a = mix(a, lights(dh.x, dh.y, uYear.y), uYear.z);
	float deg = asin(clamp(a.x, -1.0, 1.0)) / PI * 180.0;
	vec4 c = rampAt(deg);
	float w = air(dh);
	float low = 1.0 - smoothstep(0.0, 14.0, abs(deg - 1.0));
	// thick air takes the fire out of a low sun and the depth out of a high one
	vec3 dull = mix(vec3(dot(c.rgb, vec3(0.3, 0.5, 0.2))) * vec3(0.72, 0.8, 0.98), c.rgb, 0.42);
	c.rgb = mix(c.rgb, dull * mix(1.0, 0.7, low), w * mix(0.7, 0.62, low) * smoothstep(-12.0, -2.0, deg));
	c.a *= 1.0 - 0.2 * w;
	night = 1.0 - smoothstep(-16.0, -7.0, deg);
	moon = night * pow(a.z, 1.4) * smoothstep(-0.05, 0.62, a.y);
	return c;
}
`;

export const back = /* glsl */ `${shared}
uniform float uWhole;
vec3 back(vec2 p) {
	vec2 dh = when(p);
	vec3 ground = vec3(6.0, 13.0, 22.0) / 255.0;
	if (dh.y < uBand.z - 0.01 || p.y > uBand.y) return ground;
	float night, moon;
	vec4 c = skyAt(dh, night, moon);
	vec2 w = waking(dh, 0.5);
	vec2 o = max(max(uText.xy - p, p - uText.xy - uText.zw), 0.0);
	float free = smoothstep(uTop - 20.0, uTop + 60.0, p.y) * smoothstep(0.0, 70.0, uBand.y - p.y) * mix(1.0, smoothstep(0.0, 90.0, length(o)), uClear);
	return mix(ground, c.rgb, uWhole * w.x * (1.0 + 0.8 * w.y) * (1.0 - night)) + vec3(0.05, 0.075, 0.115) * moon * w.x * free;
}
`;

export const ink = /* glsl */ `${shared}
uniform vec4 uMark;  // the day being read, how strong, how wide (days), its kind
uniform vec3 uNow;   // the day and hour it is now, how strong
uniform float uFoot; // where the days of the news have their foot (px)
const vec3 TINT[4] = vec3[4](vec3(0.86, 0.88, 0.9), vec3(0.56, 0.8, 0.95), vec3(1.0, 0.72, 0.4), vec3(1.0, 0.98, 0.94));

vec4 ink(inout vec2 p, vec2 cell, vec3 r) {
	if (p.y < uBand.x - uCell || (p.y > uBand.y && abs(p.y - uFoot) > uCell)) return vec4(0.0);
	vec2 dh = when(p);
	float night, moon;
	vec4 c = skyAt(dh, night, moon);
	vec2 w = waking(dh, r.y);
	// before it wakes the year is there already, faint
	vec3 col = c.rgb * mix(0.16, 1.0, w.x);
	float size = c.a * mix(0.62, 1.0, w.x);
	// where the light has just come it stands higher
	col *= 1.0 + 0.9 * w.y;
	size *= 1.0 + 0.16 * w.y;
	col *= 0.86 + 0.28 * r.z;

	// at night: a few stars
	float edge = smoothstep(9.0, 26.0, uFoot - p.y) * smoothstep(uTop, uTop + 36.0, p.y);
	// (they keep out of the words' way)
	vec2 o = max(max(uText.xy - p, p - uText.xy - uText.zw), 0.0);
	edge *= mix(1.0, smoothstep(6.0, 40.0, length(o)), uClear);
	float star = step(r.z, 0.01) * night * edge * mix(0.4, 1.0, w.x);
	col += vec3(0.62, 0.7, 0.82) * star * (0.3 + 0.5 * r.x);
	size = max(size, star * 0.6);
	// each night's moon where it stands highest, as large as it is full
	float days = uYear.w / uRes.x;
	float hour = (uBand.w - uBand.z) / (uBand.y - uBand.x);
	vec2 mid = when((cell + 0.5) * uCell);
	float one = floor(mid.x) + 0.5;
	vec4 orb = daily(one - 0.5, 12.0, uYear.x, 0);
	float top = 12.0 - orb.y - ${CLOCK.toFixed(4)} + orb.z * 12.0 / PI;
	top += 24.0 * floor((mid.y - top) / 24.0 + 0.5);
	if (abs(top - mid.y) < hour * uCell * 0.5 && days < 0.7) {
		vec3 there = lights(one - 0.5, top, uYear.x);
		float full = there.z, dark = 1.0 - smoothstep(-0.2, -0.12, there.x);
		float on = dark * edge * smoothstep(0.06, 0.5, full) * mix(0.3, 1.0, w.x);
		if (on > 0.02) {
			p = vec2(one / days, uBand.x + (top - uBand.z) / hour);
			col = mix(col, mix(vec3(0.42, 0.5, 0.62), vec3(0.98, 0.96, 0.88), full * full) * mix(0.8, 1.12, full), on);
			size = mix(0.7, 1.75, pow(full, 1.6)) * smoothstep(0.0, 0.3, on);
			return vec4(col, size);
		}
	}

	// the days of the news: (how much, pointed at or read, its kind) of the strongest day this dot covers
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
		// (of two days alike, the award's or the post's)
		if (t.x + t.y > 0.0 && t.x + t.y + 0.01 * t.z > hit.x + hit.y + 0.01 * hit.z) hit = t.xyz;
	}
	vec3 tint = TINT[int(hit.z + 0.5)];
	if (foot) {
		float on = step(0.01, hit.x) * w.x;
		p = mix(p, vec2(hitDay / days, uFoot), on);
		col = mix(col, tint * (0.95 + 0.6 * hit.y), on);
		size = mix(size, 0.86 + 0.3 * hit.y, on);
		return vec4(col, size);
	}
	float on = clamp(hit.x + hit.y, 0.0, 1.0) * w.x;
	if (on > 0.0) {
		// the light of that day is clear and high, and falls out of it into the night, down toward its foot
		float deg = asin(clamp(lights(dh.x, dh.y, uYear.x).x, -1.0, 1.0)) / PI * 180.0;
		float up = smoothstep(-3.0, 5.0, deg);
		float spill = exp(min(0.0, deg + 1.0) / 13.0) * (1.0 - up) * step(12.5, dh.y) * step(p.y, uFoot) * hit.x * hit.x;
		vec3 day = mix(c.rgb, vec3(0.8, 0.93, 1.0), 0.3 + 0.2 * hit.y) * (1.02 + 0.3 * hit.y);
		// (it thins out as its dots grow small, not as they grow dull)
		vec3 lit = mix(mix(col, max(col, tint * (0.6 + 0.5 * hit.y)), smoothstep(0.03, 0.25, spill)), day, up);
		col = mix(col, lit, on);
		size = mix(size, max(size, mix(0.92 * pow(spill, 0.55) * step(0.03, spill), 1.06, up)), on);
	}
	// the day being read, a soft light that moves along the year
	float far = (dh.x + 0.5 - uMark.x) / uMark.z;
	float glow = exp(-far * far) * uMark.y;
	col = mix(col, max(col * 1.7, vec3(0.3, 0.36, 0.44)), glow * 0.7);
	size = mix(size, 1.1, glow * 0.6);

	// now: one dot that breathes, in the light of a lamp
	vec2 to = vec2(uNow.x / days, uBand.x + (uNow.y - uBand.z) / hour);
	if (uNow.z > 0.0 && floor(to / uCell) == cell) {
		p = to;
		col = mix(col, vec3(1.0, 0.84, 0.6) * (1.9 + 0.9 * sin(uTime * 1.3)), uNow.z);
		size = mix(size, 2.1, uNow.z);
	}
	return vec4(col, size);
}
`;
