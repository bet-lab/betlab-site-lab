// Renewable energy systems as one October day (`?renew=a`): the sun goes down, and the ground goes on giving.
//
// The photograph is the frame's own, relit by calculation: nothing is drawn on it. By day the roof works. A gap in the
// cloud lets a patch of sun through, which crosses the town, the lawn and the school from the west, and the roof's
// output rises and falls with it. At dusk the sky goes down after the ground, the roof comes to nothing, and lamps come
// on in six classrooms, one after another. The air cools and the ground does not: from the moment the air falls below the
// ground's 15 °C, the grass round the heads of the boreholes glows, those nearest the plant room first, and the warmth
// runs under the lawn along the pipes, always toward the plant room, whose tank warms from its top down. How bright the
// ground is goes with how much warmer it is than the air, max(0, ground − air), and with nothing else.
//
// Light is added up in linear light: what is there by day, what is left at dusk, and what gives light of its own. The
// ground's light is multiplied by the photograph, so the grass keeps its blades, the concrete collars their grain and the
// iron lids stay dark. Where that light falls, how far along the pipes each point is from the plant room, the classrooms'
// panes and the order the sun comes in are measured on the photograph and baked into textures (notes/e2-film-v3.md).
import type { Lang } from '#lib/site/topics.js';
import { media } from '../../context.js';
import { HEAD } from '../glsl.js';
import { U, clamp, noGL, type Mark, type Reading, type Run, type Scene } from '../types.js';
import { UPRIGHT } from '../upright.js';

// ---------------------------------------------------------------- which version the address asks for

let heard: string | null = null;
let kindNow: 'a' | null = null;
/** The version the address asks for, if any. The address is read again only when it has changed. */
export const renewAsked = (): 'a' | null => {
	if (typeof location === 'undefined') return null;
	const q = location.search;
	if (q !== heard) {
		heard = q;
		kindNow = q && new URLSearchParams(q).get('renew') === 'a' ? 'a' : null;
	}
	return kindNow;
};

// ---------------------------------------------------------------- the day

/** One round of the day (s). */
export const ROUND = 20;
/** The ground, all day long (°C). */
export const GROUND = 15;
/** The moment that stands for the scene where nothing moves: deep in the night (s). */
const STILL = 14.6;

/** A smooth line through points (monotone cubic, Fritsch and Carlson): it never overshoots them. */
const through = (pts: readonly (readonly [number, number])[]) => {
	const n = pts.length;
	const d = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0]));
	const m = pts.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
	return (x: number) => {
		if (x <= pts[0][0]) return pts[0][1];
		if (x >= pts[n - 1][0]) return pts[n - 1][1];
		let i = 0;
		while (x > pts[i + 1][0]) i++;
		const h = pts[i + 1][0] - pts[i][0];
		const s = (x - pts[i][0]) / h;
		return (
			(1 + 2 * s) * (1 - s) ** 2 * pts[i][1] + s * (1 - s) ** 2 * h * m[i] + s * s * (3 - 2 * s) * pts[i + 1][1] + s * s * (s - 1) * h * m[i + 1]
		);
	};
};
/** The hour of the day at a moment of the round: ten in the morning to ten the next. The day takes its time, the small
 *  hours a little less, the morning is short. */
export const hourAt = through([[0, 10], [2, 11.6], [3.9, 13.2], [5, 15], [6.4, 17.6], [8, 19.1], [11, 22], [14, 25.6], [17, 30], [18.4, 31.8], [20, 34]]);
/** The outside air through the day (°C): 19 early in the afternoon, the ground's 15 a little after seven, 6 before sunrise. */
export const airAt = through([[10, 16.6], [12, 18.2], [14.3, 19], [16.5, 18], [18, 16.4], [19.1, 15], [20.4, 13], [22, 11], [24, 9], [27, 7], [30, 6], [31.3, 7.2], [32.6, 11], [33.4, 14.4], [34, 16.6]]);
/** The sun a clear October sky would give the roof (W/m²), up at half past six and down a little before six. */
const clearAt = (h: number) => {
	const x = ((h % 24) - 6.5) / (17.8 - 6.5);
	return x <= 0 || x >= 1 ? 0 : 920 * Math.sin(Math.PI * x) ** 1.15;
};
/** The roof: 148 modules of 545 W, and what of their rating reaches the building's wires. */
const ROOF = { kwp: 80.7, of: 0.84 };
/** Under a full cover of cloud the ground takes a quarter of a clear sky's sun (Kasten and Czeplak 1980). */
const OVERCAST = 1 - 0.75 * (8 / 8) ** 3.4;
/** Where the patch of sun is, in the order it reaches things (texture d, green), and how wide it is. */
const sunAt = through([[0, -0.32], [1, -0.02], [3.7, 0.6], [4.4, 0.82], [5.4, 1.35], [20, 1.4]]);
const PATCH = [0.185, 0.29] as const;
/** The modules lie between these two in that order. */
const MODULES = [0.46, 0.78] as const;
const ease = (a: number, b: number, x: number) => {
	const s = clamp((x - a) / (b - a));
	return s * s * (3 - 2 * s);
};
/** How much of the roof the patch covers. */
export const coveredAt = (t: number) => {
	const at = sunAt(t);
	let sum = 0;
	for (let i = 0; i < 24; i++) sum += 1 - ease(PATCH[0], PATCH[1], Math.abs(at - (MODULES[0] + ((MODULES[1] - MODULES[0]) * (i + 0.5)) / 24)));
	return sum / 24;
};
/** What the roof gives (kW). */
export const roofAt = (t: number) => (((clearAt(hourAt(t)) * (OVERCAST + (1 - OVERCAST) * coveredAt(t))) / 1000) * ROOF.kwp * ROOF.of);
/** How much warmer the ground is than the air, 0 … 1 (9 K, the coldest of the night). */
export const giveAt = (t: number) => clamp((GROUND - airAt(hourAt(t))) / 9);

/** When each classroom's lamps come on in the evening and go off in the morning (s), and those of the plant room. */
const LAMPS: readonly (readonly [number, number])[] = [[5.7, 18.3], [6.1, 17.9], [6.45, 18.6], [6.9, 18.05], [7.25, 18.45], [7.55, 17.75], [9.3, 18.7]];

// ---------------------------------------------------------------- the round, kept beyond the frame

/** Where the day is. It is kept here, not in a run: a window folded, a phone turned, the other language and the area's
 *  own page all build the frame again, and the day goes on in it. */
const story = { at: 0, sky: 0, flow: 0, seen: -Infinity };
/** The moment of the round the day is at (s). */
export const clock = () => story.at;
/** Where the day goes with the page's scroll (film/story.ts): the moment it is at, for how far it has been told — the sun
 *  crosses and goes down, the lamps come on, the ground begins to give; then the night, and there it stays. */
const toldAt = through([[0, 1], [0.3, 5], [0.55, 8.4], [0.9, STILL], [1, STILL]]);
/** Left for longer than this (s), the day begins again when the frame is come back to. */
const AWAY = 5;

// ---------------------------------------------------------------- the shader

/** The parts of the wide photograph the ground's and the lamps' textures cover (x, y, width, height). */
const LAWN = [0, 1109 / 1440, 1638 / 2560, 331 / 1440] as const;
const HOUSE = [947 / 2560, 813 / 1440, 998 / 2560, 483 / 1440] as const;
/** The longest way to the plant room along the pipes, and the shortest (m). */
const FAR = 40.15;
const NEAR = 11.95;
const v4 = (v: readonly number[]) => `vec4(${v.map((x) => x.toFixed(6)).join(', ')})`;

const frag = `${HEAD}
uniform sampler2D uSky; // the sky without the town (its upper half), and the grain of its cloud (its lower half)
uniform sampler2D uGround; // red: the warmth round the boreholes' heads, green: along the pipes, blue: the way to the plant room
uniform sampler2D uLamp; // red: lit panes, green: their light on the wall, blue: whose they are (the last: the tank, its height in green)
uniform float uDay; // daylight on the ground, and in the sky (it goes later)
uniform float uSkyDay;
uniform float uDusk; // the blue light that is left
uniform vec4 uGlow; // the light along the horizon: colour, and how much of it
uniform float uGlowX;
uniform float uSun; // where the patch of sun is
uniform float uBeam;
uniform float uGive; // how much warmer the ground is than the air
uniform float uReach; // how far along the pipes it has begun
uniform float uFlow;
uniform float uTank;
uniform float uOn[7];
uniform float uTown;
uniform float uDrift;
float haloGate(vec2 q) { return 1.0; }
const vec3 AMBIENT = vec3(0.084, 0.119, 0.190);
// (tubes, as a school has them: warm light here is the ground's alone)
const vec3 LAMP = vec3(0.78, 0.92, 1.0);
const vec3 WARM = vec3(1.0, 0.50, 0.16);
const vec3 DEEP = vec3(1.0, 0.405, 0.095);
float mirror(float x) { return 1.0 - abs(1.0 - mod(x, 2.0)); }
// The sky at a point, the cloud carried east: two copies of the photograph's sky slide one after the other, each seen
// only while it is near its own place, so the cloud goes on moving and never starts again.
vec4 skyAt(vec2 w) {
	float v = 0.0011 + 0.0068 * pow(clamp(1.0 - w.y / 0.47, 0.0, 1.0), 0.8);
	float y = clamp(w.y / 0.56, 0.003, 0.997) * 0.5;
	vec4 s = vec4(0.0);
	for (int i = 0; i < 2; i++) {
		float f = fract(uDrift / 15.0 + 0.5 + 0.5 * float(i));
		float k = 1.0 - abs(2.0 * f - 1.0);
		float x = mirror(w.x - v * 15.0 * (f - 0.5));
		s += k * vec4(toLin(texture(uSky, vec2(x, y)).rgb), texture(uSky, vec2(x, y + 0.5)).g + 0.6);
	}
	return s;
}
void main() {
	vec2 p = photo();
	vec2 w = wide(p);
	vec3 d = texture(uData, p).rgb;
	vec3 a = toLin(texture(uBase, p).rgb);
	float L = lum(a);
	bool panels = w.x > 0.2905 && w.x < 0.918;
	float pv = panels ? d.r : 0.0;
	// The day: overcast, and the sun where the gap in the cloud lets it through.
	float sun = uBeam * (1.0 - smoothstep(${PATCH[0].toFixed(3)}, ${PATCH[1].toFixed(3)}, abs(uSun - d.g)));
	vec3 c = a * uDay * (1.0 + sun * vec3(1.42, 1.22, 0.92) * (1.0 + 0.55 * pv)) + pv * sun * uDay * vec3(0.030, 0.021, 0.008);
	// What is left at dusk. The panels hold a little of the sky.
	c += a * AMBIENT * uDusk + pv * vec3(0.0035, 0.0052, 0.0095) * uDusk;
	c += a * uGlow.rgb * uGlow.a * 0.16;
	// The lamps in the classrooms and in the plant room, and the tank.
	vec2 q = (w - ${v4(HOUSE)}.xy) / ${v4(HOUSE)}.zw;
	if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) {
		vec3 l = texture(uLamp, q).rgb;
		float who = texelFetch(uLamp, ivec2(q * vec2(textureSize(uLamp, 0))), 0).b * 9.0;
		if (who < 8.0) {
			float on = uOn[int(who)];
			c += on * (l.r * LAMP * 0.54 + l.g * l.g * a * LAMP * 1.3);
		} else {
			// (hot water stands on cold: the tank warms from its top down)
			float full = 1.0 - smoothstep(uTank * 1.25 - 0.25, uTank * 1.25, l.g);
			c += l.r * full * uGive * WARM * (0.030 + 1.7 * a);
		}
	}
	// The ground.
	vec2 g = (w - ${v4(LAWN)}.xy) / ${v4(LAWN)}.zw;
	if (uGive > 0.0 && g.x > 0.0 && g.x < 1.0 && g.y > 0.0) {
		vec3 e = texture(uGround, g).rgb;
		float on = smoothstep(0.0, 0.085, uReach - e.b);
		// the warmth runs down the pipes to the plant room, in long soft swells
		float run = mix(1.0, 2.3 * pow(0.5 + 0.5 * cos(6.2831853 * (e.b * ${(FAR / 9.5).toFixed(4)} + uFlow)), 2.6), 0.76);
		// the light on what is there: the blades keep their light and dark, the pale collars are held back
		float t = L / 0.040;
		t = min(t, 1.0 + (t - 1.0) * 0.18);
		float much = e.r * 0.215 + e.g * 0.345 * run;
		c += much * t * (DEEP * 0.6 + a / max(0.040, L * 0.72) * WARM * 0.4) * uGive * on;
	}
	// The far town's windows.
	if (!panels) c += d.r * LAMP * 0.30 * uTown;
	// The sky.
	if (d.b > 0.002) {
		vec4 s = skyAt(w);
		float cloud = pow(clamp(s.a, 0.7, 1.4), 1.5);
		float v = clamp(w.y / 0.52, 0.0, 1.0);
		vec3 dusk = mix(vec3(0.0118, 0.0190, 0.0375), vec3(0.033, 0.050, 0.087), pow(clamp(v / 0.66, 0.0, 1.0), 1.2));
		dusk = mix(dusk, vec3(0.098, 0.088, 0.102), pow(clamp((v - 0.55) / 0.45, 0.0, 1.0), 2.0));
		// (an overcast sky is darker toward the horizon; there white type has to be read on it)
		vec3 sky = s.rgb * uSkyDay * mix(0.80, 0.64, smoothstep(0.12, 0.42, w.y)) + dusk * cloud * uDusk;
		// the light along the horizon, and a little of it under the cloud
		float side = exp(-pow((w.x - uGlowX) / 0.62, 2.0));
		float up = max(0.0, 0.47 - w.y);
		sky += uGlow.rgb * uGlow.a * ((0.30 + 0.70 * side) * exp(-up / 0.075) + 0.16 * side * exp(-up / 0.26) * smoothstep(0.9, 1.35, s.a));
		c = mix(c, sky, d.b);
	}
	// The rail and the parapet in front.
	vec4 f = texture(uFront, p - uPar);
	vec3 r = toLin(f.rgb);
	c = mix(c, r * (uDay * (1.0 + 0.5 * uBeam * smoothstep(0.7, 1.0, uSun)) + AMBIENT * uDusk), f.a);
	vec3 s = toSrgb(c);
	s = mix(s, 0.80 + 0.2 * (1.0 - exp(-(s - 0.80) / 0.2)), step(0.80, s));
	s = grade(s);
	// (a dark sky is a few steps of light from top to foot: grain keeps them from showing)
	float n = hash(gl_FragCoord.xy + fract(uTime) * 61.0) + hash(gl_FragCoord.yx + 17.0 + fract(uTime) * 37.0) - 1.0;
	o = vec4(s + n / 255.0 * mix(1.0, 1.9, uDusk), 1.0);
}`;

// ---------------------------------------------------------------- words

/** The day's air as the panel draws it: 0 … 1 over 4 … 21 °C, one value every half hour from ten to ten. */
const LOW = 4;
const HIGH = 21;
const upTo = (c: number) => (c - LOW) / (HIGH - LOW);
const CURVE = Array.from({ length: 49 }, (_, i) => upTo(airAt(10 + i / 2)));

const degrees = (x: number) => `${Math.round(x)}°`;

const WORDS = {
	en: { title: 'The sun sets, the ground stays at 15°', roof: 'Roof', air: 'Air', ground: 'Ground', day: 'Day', night: 'Night' },
	ko: { title: '해는 져도 땅은 15 °C에 머문다', roof: '지붕', air: '바깥 공기', ground: '땅', day: '낮', night: '밤' }
} as const;

/** The panel's reading at a moment of the round; `shown`: its values stand in it, not on the picture. */
const says = (lang: Lang, at: number, shown: boolean): Reading => {
	const w = WORDS[lang];
	const h = hourAt(at);
	return {
		title: w.title,
		rows: [
			[w.air, degrees(airAt(h))],
			[w.ground, degrees(GROUND)],
			[w.roof, `${Math.round(roofAt(at))} kW`]
		],
		chart: {
			kind: 'day',
			air: CURVE,
			ground: upTo(GROUND),
			now: (h - 10) / 24,
			names: [w.air, w.ground],
			words: [
				{ at: (14 - 10) / 24, word: w.day },
				{ at: (26 - 10) / 24, word: w.night }
			],
			shown
		}
	};
};

/** (a window held upright that is wide for its height sees the lawn whole, and less sky) */
const TALL: [number, number] = [0.5, 0.8];

export const renewDusk: Scene = {
	stem: 'own/renew-a',
	more: { uSky: 's.webp', uGround: 'g.webp', uLamp: 'l.webp' },
	silent: true,
	frag,
	focus: [0.5, 0.62],
	// The boreholes stand from an eighth of the photograph's width, the lit classrooms to seven tenths: a window that
	// shows less than all of it keeps those.
	focusIn: (share) => [share > 0.985 ? 0.5 : Math.min(0.118, (1 - share) * 0.5) / (1 - share), 0.62],
	upright: [0.24, 0, 0.5, 1],
	uprightFocus: TALL,
	ink: { l: 0.78, c: 0.13, h: 72 },
	film: { box: [0, 0, 1, 1], matte: 0 },
	shade: 0.62,
	high: true,
	create(gl, prog, shown, _again, told) {
		const u = U(gl, prog);
		const paper = gl === noGL;
		const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
		/** A frame taken over where it stood goes on where the day is, however long it was away. */
		let goes = !!shown;
		/** Where a day begins: at its start, or, where the scene's still stood until now, at the night it shows. */
		const dawn0 = told ? STILL : 0;
		let at = calm ? STILL : dawn0;
		const on = new Float32Array(LAMPS.length);
		const here = () => {
			if (calm) return STILL;
			const now = performance.now() / 1000;
			return now - story.seen > AWAY && (paper || !goes) ? dawn0 : story.at;
		};
		return {
			frame(_t, dt, _clip, _filmed, read = 1, told) {
				if (paper) {
					at = told === undefined ? here() : toldAt(told);
					return;
				}
				if (told !== undefined) {
					// (the clock kept beyond the frame is the timed day's; this one is the page's)
					at = toldAt(told);
					story.sky += dt;
					story.flow = (story.flow + dt * 0.62) % 1;
				} else if (!calm) {
					at = here();
					// (the day waits for the page: while the frame is still coming in, it is not yet begun)
					if (read > 0.02) {
						goes = false;
						story.at = at = (at + dt) % ROUND;
						story.seen = performance.now() / 1000;
					}
					story.sky += dt;
					story.flow = (story.flow + dt * 0.62) % 1;
				}
				const dusk = ease(5.3, 8.2, at);
				const dawn = ease(17.1, 19.7, at);
				const night = dusk * (1 - dawn);
				const give = giveAt(at);
				// the light goes from the ground first, and from the sky after it; in the morning both come together
				gl.uniform1f(u('uDay'), Math.max((1 - ease(4.9, 7.9, at)) ** 1.6, ease(17.2, 19.9, at) ** 1.5));
				gl.uniform1f(u('uSkyDay'), Math.max((1 - ease(5.4, 8.6, at)) ** 1.5, ease(16.9, 19.7, at) ** 1.4));
				gl.uniform1f(u('uDusk'), night);
				// the evening's light stands low in the west, the morning's is pale, in the east, and spread
				const evening = ease(5.2, 6.9, at) * (1 - 0.8 * ease(7.2, 10.5, at)) * (1 - ease(10.5, 14, at));
				const morning = ease(16.3, 18.2, at) * (1 - ease(18.3, 19.8, at));
				if (morning > 0) gl.uniform4f(u('uGlow'), 0.4, 0.33, 0.34, morning * 0.85);
				else gl.uniform4f(u('uGlow'), 0.62, 0.285, 0.15, evening);
				gl.uniform1f(u('uGlowX'), morning > 0 ? 0.95 : 0.12);
				gl.uniform1f(u('uSun'), sunAt(at));
				gl.uniform1f(u('uBeam'), 1 - ease(5, 5.8, at));
				gl.uniform1f(u('uGive'), give * (1 - 0.9 * ease(18.2, 19.8, at)));
				gl.uniform1f(u('uReach'), NEAR / FAR - 0.02 + (1.13 - NEAR / FAR) * clamp((at - 8) / 2.7) ** 0.9);
				gl.uniform1f(u('uFlow'), story.flow);
				gl.uniform1f(u('uTank'), ease(9, 15.5, at));
				gl.uniform1f(u('uTown'), ease(6.6, 9, at) * (1 - ease(17.4, 18.6, at)));
				gl.uniform1f(u('uDrift'), story.sky);
				for (const [i, [a, b]] of LAMPS.entries()) on[i] = ease(a, a + 0.28, at) * (1 - ease(b, b + 0.3, at)) * (1 - 0.6 * dawn);
				gl.uniform1fv(u('uOn'), on);
			},
			marks(lang: Lang): Mark[] {
				const w = WORDS[lang];
				return [
					{ id: 'air', name: w.air, value: degrees(airAt(hourAt(at))), at: [0.6, 0.345], tall: [0.315, 0.395] },
					{ id: 'roof', name: w.roof, value: `${Math.round(roofAt(at))} kW`, at: [0.6, 0.412], tall: [0.6, 0.412] },
					{ id: 'ground', name: w.ground, value: degrees(GROUND), at: [0.2, 0.8], tall: [0.32, 0.8] }
				];
			},
			reading: (lang: Lang) => says(lang, at, false),
			stillReading: (lang: Lang) => says(lang, STILL, true),
			// (the still that stands in the canvas's place is the night: so are the panel's values, and they stand in it)
			blankWhenLost: true,
			heldAsStill: true
		} satisfies Run;
	}
};
/** The frame's pictures, what of them the window shows and where the area's words stand, named before the first paint
 *  where the address asks for this version (the page is written out without the query, so it names the frame's own).
 *  How much of the shade it keeps, its page's style says (`.high .shade`, pages/Landing.svelte, pages/Topic.svelte). */
export const renewEarly = () =>
	`<script>(function(){if(new URLSearchParams(location.search).get('renew')!=='a')return;var f=${JSON.stringify(media('renewable'))},t=${JSON.stringify(media('own/renew-a'))},n=document.currentScript.parentNode,s=n.querySelectorAll('img'),p=n.closest('.head,.scene'),e=Math.min(1,n.clientWidth/n.clientHeight/(16/9))||1,u=matchMedia('${UPRIGHT}').matches;if(p)p.classList.add('high');n.style.setProperty('--fx',(u?${TALL[0]}:e>0.985?0.5:Math.min(0.118,(1-e)*0.5)/(1-e))*100+'%');n.style.setProperty('--fy',(u?${TALL[1]}:0.62)*100+'%');for(var i=0;i<s.length;i++){var a=s[i].getAttribute('src');if(a&&a.indexOf(f)===0)s[i].setAttribute('src',t+a.slice(f.length))}})()</script>`;

/** What the scene shows, in words, for those who do not see the frame. */
export const renewDuskAlt = {
	en: 'A three-storey school with a long roof of solar panels, seen from the roof across the yard, through one October day. On the lawn before it lie the round lids of twenty-eight boreholes, piped to a small plant room with a steel tank. By day the sky is overcast; a patch of sun crosses the town, the lawn and the school, and the roof’s output rises to about 61 kW and falls again. The sun goes down, the roof gives nothing, and lamps come on in six classrooms, one after another. The air cools from 19 to 6 degrees while the ground stays at 15. Once the air is colder than the ground, the grass round the lids begins to glow a soft amber, those nearest the plant room first, and the warmth runs under the lawn along the pipes to the plant room, where the tank warms from its top down. The colder the night, the clearer the glow. Then morning comes, and the glow goes out.',
	ko: '긴 지붕에 태양광 패널을 얹은 3층 학교를 마당 건너 옥상에서 내려다본 10월의 하루. 앞 잔디에는 지열공 스물여덟 개의 둥근 뚜껑이 놓여 있고, 배관이 철제 탱크가 놓인 작은 기계실로 이어진다. 낮의 하늘은 흐리다. 구름 사이로 든 햇볕이 도시와 잔디와 학교를 차례로 지나는 동안 지붕의 발전 출력은 약 61 kW까지 올랐다 내린다. 해가 지면 출력은 0이 되고, 교실 여섯 곳에 불이 하나씩 켜진다. 바깥 공기는 19도에서 6도로 식지만 땅은 15도에 머문다. 공기가 땅보다 차가워지면 기계실에서 가까운 뚜껑부터 둘레의 풀이 은은한 호박빛으로 밝아지고, 온기가 잔디 밑의 배관을 따라 기계실로 흘러가 탱크가 위에서부터 데워진다. 밤이 깊어 추워질수록 그 빛은 또렷해지고, 아침이 오면 사라진다.'
};
/** …where it is told once and ends in the night (film/story.ts). */
export const renewDuskOnceAlt = {
	en: 'A three-storey school with a long roof of solar panels, seen from the roof across the yard, through one October day, from the morning into the night. On the lawn before it lie the round lids of twenty-eight boreholes, piped to a small plant room with a steel tank. By day the sky is overcast; a patch of sun crosses the town, the lawn and the school, and the roof’s output rises to about 61 kW and falls again. The sun goes down, the roof gives nothing, and lamps come on in six classrooms, one after another. The air cools from 19 to 7 degrees while the ground stays at 15. Once the air is colder than the ground, the grass round the lids begins to glow a soft amber, those nearest the plant room first, and the warmth runs under the lawn along the pipes to the plant room, where the tank warms from its top down. The colder the night, the clearer the glow.',
	ko: '긴 지붕에 태양광 패널을 얹은 3층 학교를 마당 건너 옥상에서 내려다본 10월의 하루, 아침부터 밤까지. 앞 잔디에는 지열공 스물여덟 개의 둥근 뚜껑이 놓여 있고, 배관이 철제 탱크가 놓인 작은 기계실로 이어진다. 낮의 하늘은 흐리다. 구름 사이로 든 햇볕이 도시와 잔디와 학교를 차례로 지나는 동안 지붕의 발전 출력은 약 61 kW까지 올랐다 내린다. 해가 지면 출력은 0이 되고, 교실 여섯 곳에 불이 하나씩 켜진다. 바깥 공기는 19도에서 7도로 식지만 땅은 15도에 머문다. 공기가 땅보다 차가워지면 기계실에서 가까운 뚜껑부터 둘레의 풀이 은은한 호박빛으로 밝아지고, 온기가 잔디 밑의 배관을 따라 기계실로 흘러가 탱크가 위에서부터 데워진다. 밤이 깊어 추워질수록 그 빛은 또렷해진다.'
};
/** …and its photograph, where the day begins. */
export const renewDuskPhotoAlt = {
	en: 'A three-storey school with a long roof of solar panels, seen by day from the roof across the yard under an overcast sky. On the lawn before it lie rows of round lids, and by the building stands a small plant room with a steel tank. The city lies beyond.',
	ko: '긴 지붕에 태양광 패널을 얹은 3층 학교. 흐린 낮에 마당 건너 옥상에서 내려다본 모습이다. 앞 잔디에는 둥근 뚜껑이 줄지어 놓여 있고, 건물 옆에는 철제 탱크가 놓인 작은 기계실이 있다. 그 너머로 도시가 이어진다.'
};
/** …and its still: the night of that day. */
export const renewDuskStill = {
	en: 'The same school deep in an October night, seen from the roof across the yard. The roof of solar panels is dark and gives nothing; six classrooms are lit. On the lawn the grass round the lids of twenty-eight boreholes glows a soft amber, and the warmth lies along the pipes under it to the small plant room, whose steel tank is warm. The air is about 7 degrees, the ground 15.',
	ko: '같은 학교의 10월 한밤, 마당 건너 옥상에서 내려다본 모습. 태양광 지붕은 어둡고 발전 출력은 0이며, 교실 여섯 곳에 불이 켜져 있다. 잔디에서는 지열공 스물여덟 개의 뚜껑 둘레가 은은한 호박빛으로 밝고, 온기가 잔디 밑의 배관을 따라 작은 기계실까지 이어져 철제 탱크가 데워져 있다. 바깥 공기는 7도쯤, 땅은 15도다.'
};
