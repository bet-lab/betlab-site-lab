// The opening frame as a window on a winter morning (`?open=f`): a photograph of its own, looking out
// through a large window at dawn, condensation dense along the bottom of the glass and beside the
// frame, drops running slowly down through it. One cool colour is laid on the condensation only, as
// deep as the glass there is colder than the room's dew point — so it is deepest along the bottom edge
// and beside the meeting stile, where the glass is coldest, and gone where the glass stays above the
// dew point and clears. The drops carry it as they run, and the trails they wipe lose it.
//
// The glass's temperature is a model of the window: the room and the outdoor air, the glazing's
// U-value and the inside surface's film give the middle of the glass; the glass is colder lower down
// (the cold air falling along it) and toward its edges (the spacer and frame, and the meeting stile of
// the sliding sashes, where outdoor air leaks in). How far those edges reach was fitted to where the
// photograph's condensation ends. The panel reads the same model: the dew point, the glass from its
// middle down to its bottom edge, and the heat the window lets out.
//
// The loop of film is three panels of the whole photograph: the picture, how much condensation stands at
// each point in that frame (relative to the still: a drop's bead adds, the trail it wipes takes away),
// and where that frame differs from the photograph (the drops). The film is used only there, on the
// drops' paths (`-d` blue); elsewhere the photograph stands, sharper than the film.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { U, type Reading, type Run } from '../types.js';

/** The colour laid on the condensation (OKLCH hue), and the panel's ink. */
const HUE = 232;
export const OPEN_F_INK = { l: 0.74, c: 0.1, h: HUE };

/** The room and the window, as the frame assumes them. */
const ROOM = { inside: 21, outside: -6, rh: 48 };
/** Double glazing (6 mm, 12 mm air, 6 mm), its inside surface film (Rsi 0.13), a PVC frame and an
 *  aluminium spacer; two sashes, 2.4 x 1.5 m in all, each with 1.05 x 1.25 m of glass. */
const WINDOW = { ug: 2.8, hi: 7.7, uf: 2.0, psi: 0.08, area: 3.6, glass: 2 * 1.05 * 1.25, edge: 2 * 2 * (1.05 + 1.25), height: 1.25 };
/** How much colder than the middle of the glass, as a share of inside − outside: lower down (per
 *  metre), and at the bottom sightline, the meeting stile and the side frame, each fading over its own
 *  reach (m). Fitted to where the photograph's condensation ends. */
const EDGE = { grad: 0.037, bottom: 0.1272, bottomReach: 0.15, stile: 0.0662, stileReach: 0.309, side: 0.1464, sideReach: 0.043 };
/** The deficit below the dew point that takes the full colour (K). */
const FULL = 3.5;

/** The dew point of air at `t` °C and `rh` % (Magnus, over water). */
const dewPoint = (t: number, rh: number) => {
	const g = Math.log(rh / 100) + (17.62 * t) / (243.12 + t);
	return (243.12 * g) / (17.62 - g);
};
const model = () => {
	const dT = ROOM.inside - ROOM.outside;
	const centre = ROOM.inside - (WINDOW.ug / WINDOW.hi) * dT;
	/** The glass at height `z` above its bottom sightline (m), `stile` and `side` metres from those edges. */
	const at = (z: number, stile: number, side: number) =>
		centre +
		EDGE.grad * dT * (z - WINDOW.height / 2) -
		EDGE.bottom * dT * Math.exp(-Math.max(z, 0) / EDGE.bottomReach) -
		EDGE.stile * dT * Math.exp(-Math.max(stile, 0) / EDGE.stileReach) -
		EDGE.side * dT * Math.exp(-Math.max(side, 0) / EDGE.sideReach);
	const uw = (WINDOW.glass * WINDOW.ug + (WINDOW.area - WINDOW.glass) * WINDOW.uf + WINDOW.edge * WINDOW.psi) / WINDOW.area;
	// the middle of the left sash, 0.53 m from the stile and 0.6 m from the side frame
	const line = Array.from({ length: 33 }, (_, k) => at((WINDOW.height / 2) * (1 - k / 32), 0.53, 0.6));
	return { dT, centre, at, dew: dewPoint(ROOM.inside, ROOM.rh), heat: uw * WINDOW.area * dT, line };
};

/** Where the glass is in the photograph and its scale: the bottom sightlines (px of the 2720 x 1530
 *  photograph), the stile's two sightlines, the side frame just out of view, 1 m = 1940 px. */
const frag = (m: ReturnType<typeof model>) => `${HEAD}
uniform float uDew;
uniform float uFull;
const float PX = 1940.0;
// The glass's temperature at a point of the wide photograph (the window model above).
float glassT(vec2 w) {
	float X = w.x * 2720.0, Y = w.y * 1530.0;
	bool left = X <= 2247.0;
	float yb = left ? 1311.0 - 0.0553 * X : 1192.0 - 0.0553 * (X - 2356.0);
	float z = max(yb - Y, 0.0) / PX;
	float ds = max(left ? 2136.0 - X : X - 2358.0, 0.0) / PX;
	float dd = left ? max(X + 80.0, 0.0) / PX : 9.0;
	return ${m.centre.toFixed(4)} + ${(EDGE.grad * m.dT).toFixed(4)} * (z - ${(WINDOW.height / 2).toFixed(4)})
		- ${(EDGE.bottom * m.dT).toFixed(4)} * exp(-z / ${EDGE.bottomReach.toFixed(4)})
		- ${(EDGE.stile * m.dT).toFixed(4)} * exp(-ds / ${EDGE.stileReach.toFixed(4)})
		- ${(EDGE.side * m.dT).toFixed(4)} * exp(-dd / ${EDGE.sideReach.toFixed(4)});
}
// Condensation gives off no light: no halo round it in look b.
float haloGate(vec2 q) { return 0.0; }
vec2 panel(vec2 q, float k) { return vec2((k + q.x) / 3.0, q.y); }
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = texture(uBase, p).rgb;
	float wet = d.r;
	// On the drops' paths, the film where it differs from the photograph in this frame (the drops): its
	// picture, and its condensation.
	if (uHasVideo > 0.5 && d.b > 0.003) {
		vec2 q = filmAt(p);
		float moves = d.b * texture(uVideo, panel(q, 2.0)).r;
		c = mix(c, texture(uVideo, panel(q, 0.0)).rgb, moves);
		wet = mix(wet, texture(uVideo, panel(q, 1.0)).r, moves);
	}
	c = grade(c);
	float below = uDew - glassT(wide(p));
	float amt = smoothstep(0.03, 0.55, wet) * step(0.0, below) * come(d.g);
	if (amt > 0.002) {
		// As deep as the glass is below the dew point: none at the line where the glass clears, full a
		// few kelvin below it (along the bottom edge and beside the stile).
		float deep = pow(clamp(below / uFull, 0.0, 1.0), 0.8);
		if (uTone > 0.5) c = tint(c, amt, 0.05 * deep, ${HUE.toFixed(1)}, deep);
		else {
			// Added to the condensation's own colour, not painted over it: its grain and light stay.
			vec3 lab = toLab(c);
			float k = amt * smoothstep(0.0, 0.3, deep);
			float h = radians(${HUE.toFixed(1)});
			lab.yz = lab.yz * (1.0 - 0.35 * k) + k * 0.05 * deep * smoothstep(0.05, 0.4, lab.x) * vec2(cos(h), sin(h));
			lab.x *= 1.0 - 0.04 * k * deep;
			c = toSrgb(labToLin(lab));
		}
	}
	o = vec4(finish(grain(under(c, p), amt), p), 1.0);
}`;

const say = {
	title: {
		en: 'A winter morning, the room 21 °C at 48% humidity, −6 °C outside',
		ko: '겨울 아침, 실내 21 °C · 습도 48%, 밖은 −6 °C'
	},
	dew: { en: 'Dew point', ko: '이슬점' },
	glass: { en: 'Glass, middle → edge', ko: '유리, 가운데 → 끝' },
	heat: { en: 'Heat out through the window', ko: '창으로 나가는 열' }
};

let shader = '';
export const openF = {
	/** its own photograph (open.ts `Way.own`): files, framing, film and colour */
	own: {
		stem: 'own/open-f',
		film: { box: [0, 0, 1, 1] as const, matte: 0 },
		focus: [0.46, 0.6] as [number, number],
		upright: [0.34, 0, 0.5, 1] as [number, number, number, number],
		ink: OPEN_F_INK
	},
	more: {} as Record<string, string>,
	get frag() {
		return (shader ||= frag(model()));
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram): Run {
		const m = model();
		const u = U(gl, prog);
		gl.uniform1f(u('uDew'), m.dew);
		gl.uniform1f(u('uFull'), FULL);
		const lo = Math.floor(Math.min(...m.line) - 1);
		const hi = Math.ceil(Math.max(...m.line) + 0.5);
		const norm = (v: number) => (v - lo) / (hi - lo);
		const fall = m.line.map(norm);
		const flat = m.line.map(() => norm(m.dew));
		const c = m.line[0].toFixed(1);
		const b = m.line[m.line.length - 1].toFixed(1);
		return {
			frame() {},
			reading: (lang: Lang): Reading => ({
				title: say.title[lang],
				rows: [
					[say.dew[lang], `${m.dew.toFixed(1)} °C`],
					[say.glass[lang], `${c} → ${b} °C`],
					[say.heat[lang], `${Math.round(m.heat)} W`]
				],
				chart: { kind: 'fall', flat, fall }
			})
		};
	}
};
