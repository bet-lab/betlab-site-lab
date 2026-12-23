// Indoor and urban environment: a room with its window open, someone at a desk. The colour is the
// cool air that has come in, and it moves the way that air moves: the flow was computed for this
// room (buoyancy-driven, incompressible, with the desk and the person standing in it), so the air
// falls from the window, runs along the floor, parts round the desk, rises where the person warms
// it and returns under the ceiling. The gusts are the film's: the curtain and the air share one
// wind. The panel draws the thermal comfort (PMV) at the desk against the comfort band.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { pmv } from '../physics.js';
import { U, clamp, loopAt, ring, warm, type Scene } from '../types.js';
import { trial, trialAsked } from './env-trial.js';

const M = meta.environment;
const frag = `${HEAD}
uniform sampler2D uMore; // red, green: the air's velocity (0.5 is still), blue: what stands in front of the air
uniform float uGust;
uniform float uPool;
uniform float uDrift;
const float K = ${M.vel_scale.toFixed(2)};
// Where the computed section sits in the picture (flow.py): the ceiling, and the floor line where the
// back wall meets the floor.
const float CEIL = 0.045;
const float FLOOR = 0.775;
vec2 vel(vec2 p) { return (texture(uMore, p).rg - 0.5) * 2.0 * K; }
// Streaks carried by the flow: fine noise smeared along the air's path (so it draws the streamlines)
// and moved downstream, in two phases that hand over to each other so it travels without jumping.
float streak(vec2 q, vec2 dir, vec2 shift) {
	float s = 0.0;
	for (int k = -4; k <= 4; k++) s += vnoise((q + dir * float(k) * 0.0052 - shift) * vec2(96.0));
	return s / 9.0;
}
float carried(vec2 p, vec2 v) {
	vec2 q = p * vec2(1.7778, 1.0);
	float sp = length(v);
	vec2 dir = v / max(sp, 1e-4);
	float a = fract(uDrift), b = fract(uDrift + 0.5);
	float wa = 1.0 - abs(2.0 * a - 1.0);
	float n = mix(streak(q, dir, v * 0.2 * (b - 0.5)), streak(q, dir, v * 0.2 * (a - 0.5)), wa);
	return clamp((n - 0.5) * 3.2 + 0.5, 0.0, 1.0);
}
// Its colour comes with the line alone (glsl.ts).
float haloGate(vec2 q) { return 1.0; }
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = plate(p, d.b);
	float amt = 0.0;
	if (d.r > 0.004) {
		vec3 m = texture(uMore, p).rgb;
		vec2 v = vel(p);
		float sp = length(v);
		float n = carried(p, v);
		// How much cool air is here now: the computed mean, breathing with the gusts, thinner where
		// the pool has not yet built up, and streaked along the flow where the air is moving.
		// The streaks only show the air's motion; they do not make it colder, so they are weaker where
		// the air has warmed (the return under the ceiling) than in the pool on the floor.
		float reach = smoothstep(0.0, 0.5, d.r + (uPool - 0.5) * 0.5);
		float streaked = mix(1.0, 0.55 + 0.9 * n, clamp(sp * 4.0, 0.0, 0.9) * smoothstep(0.08, 0.45, d.r));
		// Height in the room: the section's floor meets the back wall at FLOOR; below it is the floor
		// running toward us, where the cold air pools. Cold air is heavy: the pool keeps its depth,
		// the air that has risen and returns under the ceiling has given up most of its coolness.
		float h = clamp((FLOOR - p.y) / (FLOOR - CEIL), 0.0, 1.0);
		float pool = smoothstep(FLOOR - 0.01, FLOOR + 0.025, p.y);
		float layer = mix(mix(1.1, 0.4, smoothstep(0.12, 0.7, h)), 1.0 + 0.8 * (1.0 - reach), pool);
		float cool = clamp(d.r * mix(reach, 1.0, pool * 0.7) * (0.72 + 0.28 * uGust) * streaked * layer * 1.25, 0.0, 1.0);
		// It passes behind the desk and the person, and half shows through the curtain. The depth
		// follows how cold the air is over the whole range, so the pool on the floor reads deepest.
		amt = smoothstep(0.03, 0.62, cool) * come(d.g) * (1.0 - m.b);
		c = stain(c, amt * (0.42 + 0.5 * cool), cool, 197.0, 0.115, 1.12, 0.3);
		c += brink(d.g) * d.r * (1.0 - m.b) * vec3(0.03, 0.1, 0.11);
	}
	o = vec4(finish(grain(under(c, p), amt), p), 1.0);
}`;

const now: Scene = {
	stem: 'env',
	more: { uMore: 'e.png' },
	frag,
	focus: [0.45, 0.62],
	upright: [0.3, 0, 0.5, 1],
	// (the one at the desk sits at the upright picture's left edge: a narrower window keeps that side)
	uprightFocus: [0, 0.5],
	ink: { l: 0.7, c: 0.11, h: 197 },
	create(gl, prog) {
		const u = U(gl, prog);
		let gust = 0.45;
		let pool = 0.4;
		let drift = 0;
		let acc = 0;
		let vote = 0;
		let ta = 24;
		let v = 0.15;
		const trail = ring(40, 0.5);
		return warm({
			frame(t, dt, clip) {
				// The wind is the film's: how far the curtain is blown in, in this frame of the loop.
				const blown = loopAt(M.gust, clip);
				gust += (clamp(0.25 + 0.75 * blown) - gust) * (1 - Math.exp(-dt / 0.35));
				pool += (gust - pool) * (1 - Math.exp(-dt / 3.5));
				drift += dt * (0.05 + 0.2 * gust);
				// At the desk: the cool air's reach sets the air's temperature and speed there.
				ta = 25.4 - 2.6 * pool;
				v = 0.06 + 0.34 * pool;
				vote = pmv(ta, ta + 0.8, v, 55);
				gl.uniform1f(u('uGust'), gust);
				gl.uniform1f(u('uPool'), pool);
				gl.uniform1f(u('uDrift'), drift);
				acc += dt;
				if (acc >= 0.25) {
					acc = 0;
					trail.push(clamp((vote + 1.2) / 1.8));
				}
			},
			reading(lang) {
				const sign = vote < 0 ? '−' : '+';
				return {
					title: lang === 'ko' ? '책상 자리의 온열 쾌적 (PMV)' : 'Thermal comfort at the desk (PMV)',
					rows:
						lang === 'ko'
							? [
									['PMV', `${sign}${Math.abs(vote).toFixed(2)}`],
									['책상 자리의 공기', `${ta.toFixed(1)} °C · ${v.toFixed(2)} m/s`]
								]
							: [
									['PMV', `${sign}${Math.abs(vote).toFixed(2)}`],
									['Air at the desk', `${ta.toFixed(1)} °C · ${v.toFixed(2)} m/s`]
								],
					chart: { kind: 'band', lo: 0.7 / 1.8, hi: 1.7 / 1.8, trail: trail.values.slice() }
				};
			}
		});
	}
};

// The frame as it is, unless the address asks for one of the trial versions (?env=a|b|c, env-trial.ts).
// The address is read at every look (env-trial.ts parses it again only when it has changed), so a
// version asked for on the same page is the one the frame is built again with.
export const environment: Scene = new Proxy(now, {
	get(target, key) {
		const kind = trialAsked();
		return Reflect.get(kind ? trial(kind, target) : target, key);
	}
});
