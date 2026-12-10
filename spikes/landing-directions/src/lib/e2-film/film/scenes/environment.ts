// Indoor and urban environment: a room with an open window over a street. Outside, the wind over
// the city is one teal, deeper where it gusts; through the open casement the cool air comes in and
// lies over the floor, further when the wind is up. The curtain moves (frames of its own loop over
// the still photograph). The panel draws thermal comfort at the desk (PMV) against the comfort band.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { pmv } from '../physics.js';
import { U, clamp, gauss, ring, rng, warm, type Scene } from '../types.js';

const S = meta.s5;
const frag = `${HEAD}
uniform sampler2D uD; // r: outdoors seen through the glass, g: floor and wall, b: where the curtain moves
uniform sampler2D uCurtain;
uniform float uFrame;
uniform float uGust;
uniform float uPool;
uniform float uDrift;
const vec4 BOX = vec4(${S.bbox.map((v) => v.toFixed(5)).join(', ')});
const vec2 GRID = vec2(${S.cols}.0, ${S.rows}.0);
const float FRAMES = ${S.frames}.0;
const vec2 INLET = vec2(${S.inlet[0].toFixed(5)}, ${S.inlet[1].toFixed(5)});
vec3 curtain(vec2 q, float k) {
	vec2 ts = 1.0 / GRID;
	return texture(uCurtain, (vec2(mod(k, GRID.x), floor(k / GRID.x)) + q) * ts).rgb;
}
void main() {
	vec2 p = photo();
	vec3 c = texture(uBase, p).rgb;
	vec4 d = texture(uD, p);
	if (d.b > 0.004) {
		vec2 q = clamp((p - BOX.xy) / (BOX.zw - BOX.xy), vec2(0.004), vec2(0.996));
		float k0 = mod(floor(uFrame), FRAMES);
		c = mix(c, mix(curtain(q, k0), curtain(q, mod(k0 + 1.0, FRAMES)), fract(uFrame)), d.b);
	}
	float laid = 0.0;
	if (d.b > 0.004) {
		// The curtain is what the wind moves: its cloth takes the colour, deeper in a gust.
		vec3 lab = toLab(c);
		float cloth = smoothstep(0.5, 0.72, lab.x) * (1.0 - smoothstep(0.02, 0.07, length(lab.yz)));
		laid = d.b * cloth * uRead * (0.4 + 0.6 * uGust);
		c = stain(c, laid * 0.9, 1.0, 197.0, 0.12, 0.9, 0.0);
	}
	if (d.r > 0.004) {
		// Wind: long streaks moving toward the open window.
		float s1 = fbm(vec2(p.x * 2.4 + uDrift, p.y * 12.0 + 0.35 * sin(p.x * 5.0 + uDrift)));
		float s2 = fbm(vec2(p.x * 6.0 + uDrift * 1.8, p.y * 36.0));
		float w = smoothstep(0.42, 0.7, 0.66 * s1 + 0.34 * s2) * (0.4 + 0.6 * uGust);
		float out_ = d.r * uRead * w;
		laid = max(laid, out_);
		c = stain(c, out_ * 0.9, 1.0, 197.0, 0.115, 0.94, 0.08);
	}
	if (d.g > 0.004) {
		// Cool air from the window, spreading over the floor.
		float far = length((p - INLET) * vec2(1.0, 1.5));
		float reach = 0.1 + 0.46 * uPool;
		float edge = far + 0.06 * (fbm(p * 9.0 + vec2(uDrift * 0.6, 0.0)) - 0.5);
		float body = 1.0 - smoothstep(reach * 0.5, reach, edge);
		float w = body * (0.5 + 0.5 * fbm(vec2(p.x * 7.0 + uDrift * 0.9, p.y * 18.0)));
		// It lies on the floor; the wall takes a little just above it.
		float rise = mix(0.9072, 0.8157, clamp(p.x / 0.3676, 0.0, 1.0)) - p.y;
		float amt = d.g * uRead * w * (1.0 - smoothstep(0.0, 0.07, rise));
		laid = max(laid, amt);
		c = stain(c, amt * 0.92, 1.0, 197.0, 0.14, 1.0, 0.22);
	}
	o = vec4(grain(c, laid), 1.0);
}`;

export const environment: Scene = {
	base: 's5.webp',
	textures: { uD: 's5-d.png', uCurtain: 's5-curtain.webp' },
	frag,
	focus: [0.42, 0.7],
	focusTall: [0.36, 0.72],
	ink: { l: 0.7, c: 0.11, h: 197 },
	create(gl, prog) {
		const u = U(gl, prog);
		const r = rng(5519);
		let x = 0;
		let gust = 0.45;
		let pool = 0.4;
		let drift = 0;
		let acc = 0;
		let vote = 0;
		let ta = 24;
		let v = 0.15;
		const trail = ring(40, 0.5);
		return warm({
			frame(t, dt) {
				x += -0.5 * x * dt + 0.42 * Math.sqrt(dt) * gauss(r);
				gust = clamp(0.48 + 0.26 * Math.sin(t * 0.33) + x);
				pool += (gust - pool) * (1 - Math.exp(-dt / 3.5));
				drift += dt * (0.05 + 0.24 * gust);
				// At the desk: the cool air's reach sets the air's temperature and speed there.
				ta = 25.4 - 2.6 * pool;
				v = 0.06 + 0.34 * pool;
				vote = pmv(ta, ta + 0.8, v, 55);
				gl.uniform1f(u('uFrame'), (t * S.fps) % S.frames);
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
