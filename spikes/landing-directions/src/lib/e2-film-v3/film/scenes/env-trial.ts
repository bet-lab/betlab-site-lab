// The trial versions of the environment frame (?env=a|b|c), the part that is there from the start:
// which version the address asks for, the frame's shaders, the panel, and a run that stands in for
// the drawing until its module (env-candidates.ts, with the room's air) has come. That module is
// fetched only when the address asks for a version; a page without one never loads it.
//   a: a slice standing in the room, from the middle of the opening obliquely to the front of the
//      desk, as a lattice of arrows that bend with the air, lengthen and darken with its speed and
//      take its temperature's colour.
//   b: streamlines through the room that grow along the air and fade, coloured along their length.
//   c: the floor and the back wall coloured by the air's temperature against them, in bands, with a
//      few arrows lying on the floor.
//   d: the air as a field of fine traces that keep flowing through the room's volume, each a speck of
//      air carried by the computed flow and seen through the photograph's camera (nearer: wider and
//      clearer; farther: finer and fainter), its colour the air's temperature.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { clamp, noGL, ring, type Reading, type Run, type Scene } from '../types.js';
import { G, GAP, ROOM, camGLSL } from './env-cam.js';
import { heatGLSL } from './env-heat.js';

export type Kind = 'a' | 'b' | 'c' | 'd';

/** Texture units the versions draw with: the layer of strokes, the mask that hides them, the first
 *  of the units free for a version's own data (c: four), and the widened mask of the person and the
 *  desk that nothing is drawn over. */
export const UNIT_LAYER = 9;
export const UNIT_MASK = 10;
export const UNIT_FREE = 11;
export const UNIT_NEAR = 15;
/** c keeps its degrees as their distance from this one: a half float holds a value near nought far
 *  finer than one near 24 (a sixty-fourth of a degree there), and where the air is even the bands'
 *  lines need the finer steps to stay whole. */
export const C_ZERO = 23.5;

let heard: string | null = null;
let kindNow: Kind | null = null;
/** The version the address asks for, if any. The address is read again only when it has changed. */
export const trialAsked = (): Kind | null => {
	if (typeof location === 'undefined') return null;
	const q = location.search;
	if (q !== heard) {
		heard = q;
		const v = q ? new URLSearchParams(q).get('env') : null;
		kindNow = v === 'a' || v === 'b' || v === 'c' || v === 'd' ? v : null;
	}
	return kindNow;
};

/** Whether the frame is drawn for a phone held upright (as FilmScene decides), and held still. */
export const uprightNow = () => typeof matchMedia !== 'undefined' && matchMedia('(max-width: 900px) and (orientation: portrait)').matches;
export const stillNow = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** What each version shows, in words, for those who do not see the frame. */
export const envTrialAlt: Record<Kind, { en: string; ko: string }> = {
	a: {
		en: 'A room with its balcony door open, the curtain lifting in the wind; a person sits at a desk. Fine arrows stand on a slice through the room, from the middle of the door to the front of the desk, and follow the air: cold blue air comes in low and runs along the floor into the room, and warm amber air under the ceiling drifts back to the door and leaves under its head.',
		ko: '발코니 문이 열린 방, 바람에 커튼이 들린다. 한 사람이 책상에 앉아 있다. 문 가운데에서 책상 앞까지 방을 비스듬히 가르는 단면에 가는 화살표들이 서서 공기를 따른다. 푸른 찬 공기는 낮게 들어와 바닥을 타고 방 안으로 퍼지고, 천장 아래 호박빛 더운 공기는 문 쪽으로 흘러 문 윗부분으로 빠져나간다.'
	},
	b: {
		en: 'A room with its balcony door open, the curtain lifting in the wind; a person sits at a desk. Thin lines grow through the room along the air and fade: blue where the cold air from the door sinks and spreads over the floor, amber where warm air rises over the person and turns under the ceiling.',
		ko: '발코니 문이 열린 방, 바람에 커튼이 들린다. 한 사람이 책상에 앉아 있다. 가는 선들이 방 안의 공기를 따라 자라났다 사라진다. 문으로 든 찬 공기가 가라앉아 바닥에 퍼지는 곳은 푸르고, 사람 위로 올라 천장 아래에서 도는 더운 공기는 호박빛이다.'
	},
	c: {
		en: 'A room with its balcony door open, the curtain lifting in the wind; a person sits at a desk. Faint lines of equal temperature lie on the floor and the back wall: the cold air from the door pools over the floor and stands deepest on the wall near the door, and a few arrows on the floor show which way it runs.',
		ko: '발코니 문이 열린 방, 바람에 커튼이 들린다. 한 사람이 책상에 앉아 있다. 바닥과 뒷벽에 같은 온도를 잇는 옅은 선들이 놓인다. 문으로 든 찬 공기가 바닥에 고이고 문 가까운 벽에서 가장 높이 차오르며, 바닥의 몇 안 되는 화살표가 그 공기가 흐르는 쪽을 가리킨다.'
	},
	d: {
		en: 'A room with its balcony door open, the curtain lifting in the wind; a person sits at a desk. Fine threads follow the air through the room: blue threads come in low through the door and spread across the floor, pale amber threads gather above the person and the lamp and drift under the ceiling, and faint grey ones stir slowly in between.',
		ko: '발코니 문이 열린 방, 바람에 커튼이 들린다. 한 사람이 책상에 앉아 있다. 가는 실들이 방 안의 공기를 따른다. 푸른 실은 문으로 낮게 들어와 바닥으로 퍼지고, 옅은 호박빛 실은 사람과 스탠드 위에 모여 천장 아래로 흘러가며, 그 사이로 옅은 회색 실이 느리게 맴돈다.'
	}
};

// ---------------------------------------------------------------- the panel

/** The air at the desk in the room's starting state (env-air-state.ts), as the model gives it (Air
 *  from AIR0, read as env-candidates.ts reads it): the panel's reading until the model runs. */
const START = { ta: 22.11, v: 0.093, vote: -0.671 };

export type Desk = { ta: number; v: number; vote: number };
/** The panel: thermal comfort at the desk, its trace starting level at the first reading and moving
 *  on four times a second. */
export function deskPanel() {
	let now: Desk = START;
	const trail = ring(40, clamp((START.vote + 1.2) / 1.8));
	let acc = 0;
	return {
		update(d: Desk, dt: number) {
			now = d;
			acc += dt;
			if (acc >= 0.25) {
				acc = 0;
				trail.push(clamp((d.vote + 1.2) / 1.8));
			}
		},
		reading(lang: Lang): Reading {
			const sign = now.vote < 0 ? '−' : '+';
			return {
				title: lang === 'ko' ? '책상 자리의 온열 쾌적 (PMV)' : 'Thermal comfort at the desk (PMV)',
				rows:
					lang === 'ko'
						? [
								['PMV', `${sign}${Math.abs(now.vote).toFixed(2)}`],
								['책상 자리의 공기', `${now.ta.toFixed(1)} °C · ${now.v.toFixed(2)} m/s`]
							]
						: [
								['PMV', `${sign}${Math.abs(now.vote).toFixed(2)}`],
								['Air at the desk', `${now.ta.toFixed(1)} °C · ${now.v.toFixed(2)} m/s`]
							],
				chart: { kind: 'band', lo: 0.7 / 1.8, hi: 1.7 / 1.8, trail: trail.values.slice() }
			};
		}
	};
}
export type DeskPanel = ReturnType<typeof deskPanel>;

// ---------------------------------------------------------------- shaders

/** Nothing drawn under the page's header: the drawing gives way over the top of the frame. Where the
 *  page sets its words over the foot of the frame (not on a phone held upright, where they stand
 *  below it), the drawing gives way there too (uLow 1). */
const CLEAR = `uniform float uLow;
float top() { return smoothstep(0.075, 0.17, 1.0 - gl_FragCoord.y / uRes.y); }
float low() { return 1.0 - uLow * smoothstep(0.73, 0.81, 1.0 - gl_FragCoord.y / uRes.y); }
float clear() { return top() * low(); }`;

let layered = '';
/** a, b: the layer of strokes laid over the plate, arriving from the opening across the room. */
const layeredFrag = () =>
	layered ||
	(layered = `
uniform sampler2D uMore;
uniform sampler2D uLayer;
float haloGate(vec2 q) { return 1.0; }
// The air comes in at the open door on the right: the drawing arrives from there across the room.
float arrive(vec2 p) { return come(clamp((0.86 - wide(p).x) * 1.25, 0.0, 1.0)); }
${CLEAR}
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = plate(p, d.b);
	vec4 L = texture(uLayer, vec2(p.x, 1.0 - p.y)) * arrive(p) * clear();
	c = c * (1.0 - L.a) + L.rgb;
	o = vec4(finish(grain(under(c, p), L.a), p), 1.0);
}`);

let surfaces = '';
/** c: the temperature of the air against the floor and the back wall, in bands half a degree wide,
 *  and the layer's arrows on top. `uOn` is 0 until the room's air has come. The surfaces' textures
 *  hold degrees; they are read through a cubic B-spline, so a band's edge runs smooth between their
 *  texels instead of turning at each. */
const surfacesFrag = () =>
	surfaces ||
	(surfaces = `
uniform sampler2D uMore;
uniform sampler2D uLayer;
uniform sampler2D uFloor0;
uniform sampler2D uFloor1;
uniform sampler2D uWall0;
uniform sampler2D uWall1;
uniform sampler2D uNear;
uniform float uMix;
uniform float uOn;
${camGLSL()}
${heatGLSL()}
const float X0 = ${G.x0.toFixed(4)};
const float Z0 = ${G.z0.toFixed(4)};
const float RH = ${ROOM.H.toFixed(4)};
float haloGate(vec2 q) { return 1.0; }
${CLEAR}
// A texture read through a cubic B-spline: four bilinear looks, each weighted (Sigg and Hadwiger).
float spline(sampler2D t, vec2 uv) {
	vec2 n = vec2(textureSize(t, 0));
	vec2 st = uv * n - 0.5;
	vec2 i = floor(st);
	vec2 f = st - i;
	vec2 f2 = f * f, f3 = f2 * f;
	vec2 w0 = (-f3 + 3.0 * f2 - 3.0 * f + 1.0) / 6.0;
	vec2 w1 = (3.0 * f3 - 6.0 * f2 + 4.0) / 6.0;
	vec2 w2 = (-3.0 * f3 + 3.0 * f2 + 3.0 * f + 1.0) / 6.0;
	vec2 w3 = f3 / 6.0;
	vec2 g0 = w0 + w1, g1 = w2 + w3;
	vec2 h0 = (i - 0.5 + w1 / g0) / n, h1 = (i + 1.5 + w3 / g1) / n;
	return g0.y * (g0.x * texture(t, h0).r + g1.x * texture(t, vec2(h1.x, h0.y)).r)
		+ g1.y * (g0.x * texture(t, vec2(h0.x, h1.y)).r + g1.x * texture(t, h1).r);
}
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = plate(p, d.b);
	vec3 m = texture(uMore, p).rgb;
	vec3 r = roomRay(wide(p));
	float t = -1.0;
	float T = 0.0;
	vec3 at = vec3(0.0);
	bool onFloor = false;
	// The floor, then the back wall: whichever the ray meets first inside the room.
	if (r.y < -1e-4) {
		float tf = -CAM_O.y / r.y;
		vec3 q = CAM_O + r * tf;
		if (q.z > Z0 && q.z < ROOM_D && q.x > X0 && q.x < ROOM_R) {
			vec2 uv = vec2((q.x - X0) / (ROOM_R - X0), (q.z - Z0) / (ROOM_D - Z0));
			T = ${C_ZERO.toFixed(1)} + mix(spline(uFloor0, uv), spline(uFloor1, uv), uMix);
			t = tf;
			at = q;
			onFloor = true;
		}
	}
	if (t < 0.0 && r.z > 1e-4) {
		float tw = (ROOM_D - CAM_O.z) / r.z;
		vec3 q = CAM_O + r * tw;
		if (q.y > 0.0 && q.y < RH && q.x > X0 && q.x < ROOM_R) {
			vec2 uv = vec2((q.x - X0) / (ROOM_R - X0), q.y / RH);
			T = ${C_ZERO.toFixed(1)} + mix(spline(uWall0, uv), spline(uWall1, uv), uMix);
			t = tw;
			at = q;
		}
	}
	float amt = 0.0;
	// (the bands' rate across the screen, taken where every pixel takes it: outside the branch)
	float bw = max(fwidth(T / 0.5), 1e-3);
	if (t > 0.0 && uOn > 0.5) {
		// Bands half a degree wide, each the colour of its middle; a fine line where two meet. (Where
		// the air is even, the bands' rate across the screen is nought: the line's width keeps a floor.)
		float b = T / 0.5;
		float band = (floor(b) + 0.5) * 0.5;
		float f = fract(b);
		float w = bw;
		float line = 1.0 - smoothstep(0.0, w * 1.3, min(f, 1.0 - f));
		// How far the air is from the room's own temperature sets how much colour it takes.
		float dev = clamp(abs(band - 23.4) / 4.0, 0.0, 1.0);
		// It arrives from the opening's foot outward, and hides behind (half: the curtain) and round the
		// person, the desk and the lamp: nothing of it lies over them or touches their edges. The floor
		// near the camera, under the page's words, takes less.
		float reach = length(at.xz - vec2(ROOM_R, ${((GAP.z0 + GAP.z1) / 2).toFixed(3)}));
		float near = onFloor ? smoothstep(5.0, 7.0, at.z) : 1.0;
		float hide = max(m.b, smoothstep(0.3, 0.6, texture(uNear, wide(p)).r));
		float a = come(clamp(reach / 6.5, 0.0, 1.0)) * (1.0 - hide) * top() * mix(1.0, low(), 0.6) * (0.45 + 0.55 * near);
		vec3 lab = toLab(c);
		vec3 hc = heatOf(band);
		vec3 hl = toLab(hc);
		// The surface keeps its own light and texture; its colour leans to the band's, a little.
		vec3 tinted = toSrgb(labToLin(vec3(mix(lab.x, max(lab.x, hl.x * 0.6), 0.25 * dev), hl.yz * (0.15 + 0.3 * dev))));
		amt = a * (0.025 + 0.12 * dev);
		c = mix(c, tinted, amt);
		c = mix(c, hc, a * line * (0.18 + 0.27 * dev));
	}
	vec4 L = texture(uLayer, vec2(p.x, 1.0 - p.y)) * come(clamp((0.86 - wide(p).x) * 1.25, 0.0, 1.0)) * clear();
	c = c * (1.0 - L.a) + L.rgb;
	o = vec4(finish(grain(under(c, p), max(amt, L.a)), p), 1.0);
}`);

let flow = '';
/** d: the layer of traces laid into the photograph's light. The layer holds, premultiplied, where the
 *  trace's air stands on the temperature scale (red), how far away it is (green) and how much of it
 *  there is (alpha); the colour is made here, against what the trace lies on. */
const flowFrag = () =>
	flow ||
	(flow = `
uniform sampler2D uLayer;
float haloGate(vec2 q) { return 1.0; }
float arrive(vec2 p) { return come(clamp((0.86 - wide(p).x) * 1.25, 0.0, 1.0)); }
${CLEAR}
// Under the page's words the traces give way — at the foot of the frame, where the words stand (its
// left part); to their right the floor keeps most of them, for the cold air's run over it is what the
// frame is about.
float foot() {
	float y = 1.0 - gl_FragCoord.y / uRes.y;
	float x = gl_FragCoord.x / uRes.x;
	return 1.0 - uLow * smoothstep(0.73, 0.81, y) * (1.0 - 0.7 * smoothstep(0.44, 0.64, x));
}
// The temperature scale: from the outdoor air's blue to the warm air's amber in a straight line through
// OKLab, lightness rising all the way. The room's own air, between them, is a pale light near grey.
vec3 airLab(float s) { return mix(vec3(0.64, -0.050, -0.115), vec3(0.88, 0.050, 0.128), s); }
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = plate(p, d.b);
	vec4 L = texture(uLayer, vec2(p.x, 1.0 - p.y));
	float a = L.a * arrive(p) * top() * foot();
	if (a > 0.0015) {
		float s = clamp(L.r / L.a, 0.0, 1.0);
		float fog = clamp(L.g / L.a, 0.0, 1.0);
		vec3 bg = toLab(c);
		vec3 air = airLab(s);
		// Light carried in the air: a step lighter than what it lies on (more for warm air, which the
		// scale makes lighter; less far away), and never darker than a middle light, so the cold air
		// reads on the dark floor as well as the warm air on the wall. Where the ground is bright (the
		// window, the curtain, the lamp's glow) it does not climb over it: it is a little darker there,
		// in its own colour, and half as much of it.
		float bright = smoothstep(0.42, 0.85, bg.x);
		float lift = mix(0.15, 0.2, smoothstep(0.66, 0.88, air.x)) * (1.0 - 0.5 * fog);
		float least = mix(0.5, 0.6, s) - 0.1 * fog;
		float Lt = mix(max(bg.x + lift, least), bg.x - 0.07, bright);
		vec2 ab = air.yz * (1.0 - 0.4 * fog) * mix(1.0, 0.85, bright);
		vec3 lit = toSrgb(labToLin(vec3(Lt, ab)));
		c = mix(c, lit, a * mix(1.0, 0.5, bright));
	}
	o = vec4(finish(grain(under(c, p), a), p), 1.0);
}`);

// ---------------------------------------------------------------- the stand-in run

/** Until the drawing has come, the frame's samplers still need something to read: an empty layer
 *  (and for c, surfaces that take no colour and no mask to widen). Made on the frame's context, given up when the
 *  drawing's own take their units, or with the run. */
function standIns(gl: WebGL2RenderingContext, prog: WebGLProgram, kind: Kind) {
	const held: [number, string, WebGLTexture][] = [];
	const one = (unit: number, name: string, r8: boolean) => {
		const t = gl.createTexture()!;
		held.push([unit, name, t]);
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, t);
		if (r8) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(1));
		else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
	};
	const keep = gl.getParameter(gl.ACTIVE_TEXTURE);
	one(UNIT_LAYER, 'uLayer', false);
	if (kind === 'c') {
		['uFloor0', 'uFloor1', 'uWall0', 'uWall1'].forEach((n, i) => one(UNIT_FREE + i, n, true));
		one(UNIT_NEAR, 'uNear', true);
	}
	gl.activeTexture(keep);
	/** Put them back on their units (and the samplers on the units), as after a failed start. */
	const bind = () => {
		const a = gl.getParameter(gl.ACTIVE_TEXTURE);
		for (const [unit, name, t] of held) {
			gl.activeTexture(gl.TEXTURE0 + unit);
			gl.bindTexture(gl.TEXTURE_2D, t);
			gl.uniform1i(gl.getUniformLocation(prog, name), unit);
		}
		if (kind === 'c') {
			gl.uniform1f(gl.getUniformLocation(prog, 'uOn'), 0);
			gl.uniform1f(gl.getUniformLocation(prog, 'uMix'), 0);
		}
		gl.activeTexture(a);
	};
	bind();
	// The words over the foot of the frame: everywhere but on a phone held upright.
	gl.uniform1f(gl.getUniformLocation(prog, 'uLow'), uprightNow() ? 0 : 1);
	return {
		bind,
		dispose() {
			for (const [, , t] of held) gl.deleteTexture(t);
			held.length = 0;
		}
	};
}

function trialScene(kind: Kind, base: Scene): Scene {
	return {
		stem: base.stem,
		more: base.more,
		get frag() {
			// (the common head joined here, not written into the bodies: a build that folds it into them
			// carries a copy of it for each)
			return HEAD + (kind === 'c' ? surfacesFrag() : kind === 'd' ? flowFrag() : layeredFrag());
		},
		focus: base.focus,
		upright: base.upright,
		...(base.uprightFocus ? { uprightFocus: base.uprightFocus } : {}),
		ink: { l: 0.74, c: 0.12, h: 232 },
		create(gl, prog, _shown, again) {
			const desk = deskPanel();
			// The panel's reading alone (before a canvas): the room's starting state, no model run.
			if (gl === noGL) return { frame() {}, reading: (lang) => desk.reading(lang) };
			const more = again ?? (() => {});
			const calm = stillNow();
			const stand = standIns(gl, prog, kind);
			let drawn: Run | null = null;
			let gone = false;
			const upright = uprightNow() ? base.upright : null;
			import('./env-candidates.js')
				.then((m) => {
					if (gone || gl.isContextLost()) return;
					const was = gl.getParameter(gl.CURRENT_PROGRAM);
					gl.useProgram(prog);
					try {
						drawn = m.start(kind, gl, prog, { calm, desk, again: more, upright });
					} catch {
						// It could not be made (its shader refused; what it had made is given up): the frame
						// stays the plate, read through the stand-ins.
						drawn = null;
						stand.bind();
					} finally {
						gl.useProgram(was);
					}
					// The drawing's own textures now hold the units the stand-ins held.
					if (drawn) stand.dispose();
					more();
				})
				.catch(() => {});
			return {
				frame(t, dt, clip, filmed) {
					drawn?.frame(t, dt, clip, filmed);
				},
				reading: (lang) => (drawn ? drawn.reading(lang) : desk.reading(lang)),
				dispose() {
					gone = true;
					drawn?.dispose?.();
					drawn = null;
					stand.dispose();
				}
			};
		}
	};
}

const made = new Map<Kind, Scene>();
/** The version's scene, built on the frame as it is (its photograph, film and data). */
export const trial = (kind: Kind, base: Scene) => {
	let s = made.get(kind);
	if (!s) made.set(kind, (s = trialScene(kind, base)));
	return s;
};
