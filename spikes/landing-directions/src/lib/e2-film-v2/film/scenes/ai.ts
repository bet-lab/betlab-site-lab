// AI-driven forecasting and control: a crossroads and the buildings around it. Every roof carries,
// as depth of one blue, the load forecast for that building a few steps ahead, so the roofs turn
// before the load does; signals run along the wet streets between them. The panel draws the
// district's load up to now and the forecast past it, with the forecast's spread. Both come from the
// scene's own small model, not from a meter.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { U, clamp, gauss, ring, rng, warm, type Scene } from '../types.js';

const MAX = 12;
const frag = `${HEAD}
uniform sampler2D uD; // r: roof number (10, 20 …) or street (200, 250), g: street, b: signed way along the street
uniform sampler2D uR; // r: roof
uniform float uRoof[${MAX}];
uniform float uFlow;
void main() {
	vec2 p = photo();
	vec3 c = texture(uBase, p).rgb;
	float code = texelFetch(uD, ivec2(p * vec2(textureSize(uD, 0))), 0).r * 255.0;
	float roof = texture(uR, p).r;
	float laid = 0.0;
	if (roof > 0.004 && code > 5.0 && code < 150.0) {
		int k = clamp(int(floor((code - 10.0) / 10.0 + 0.5)), 0, ${MAX - 1});
		laid = roof * uRead * 0.94;
		c = stain(c, laid, uRoof[k], 252.0, 0.19, 0.7, 0.3);
	}
	vec4 d = texture(uD, p);
	if (d.g > 0.004 && code > 150.0) {
		float way = (d.b * 255.0 - 128.0) / 127.0;
		float lane = step(225.0, code);
		float f = fract(way * 1.7 - uFlow * mix(-1.0, 1.0, lane) + lane * 0.37);
		// A signal: a bright head with a short tail behind it.
		float head = exp(-pow((f - 0.5) / 0.05, 2.0));
		float tail = smoothstep(0.18, 0.5, f) * (1.0 - step(0.5, f)) * 0.35;
		float fade = 1.0 - smoothstep(0.5, 0.96, abs(way));
		float amt = d.g * max(head, tail) * fade * uRead;
		vec3 lab = toLab(c);
		c = mix(c, lch(min(lab.x + 0.34, 0.94), 0.13, 250.0), amt * 0.9);
		laid = max(laid, amt);
	}
	o = vec4(grain(c, laid), 1.0);
}`;

/** How far ahead the roofs look, and how far the panel draws (model seconds). */
const AHEAD = 5;
const SPAN = 9;
const THETA = 0.22;
const SIGMA = 0.03;

export const ai: Scene = {
	base: 's2.webp',
	textures: { uD: 's2-d.png', uR: 's2-r.png' },
	frag,
	focus: [0.5, 0.6],
	focusTall: [0.52, 0.62],
	ink: { l: 0.66, c: 0.15, h: 252 },
	create(gl, prog) {
		const u = U(gl, prog);
		const n = Math.min(meta.s2.roofs.length, MAX);
		const r = rng(40721);
		// The buildings share the day's shape, each a little early or late and with its own small swings.
		const ph = Array.from({ length: n }, () => [1.5 * (r() - 0.5), r() * 6.28, 0.9 + 0.2 * r()]);
		// What a model can know (the daily shape) and what it cannot (the weather's noise, shared by all).
		const shape = (i: number, t: number) => 0.52 + 0.28 * Math.sin(0.4 * t + ph[i][0]) + 0.09 * ph[i][2] * Math.sin(1.07 * t + ph[i][1]);
		let noise = 0;
		const forecast = (i: number, t: number, h: number) => clamp(shape(i, t + h) + noise * Math.exp(-THETA * h));
		const total = (t: number, h: number) => {
			let s = 0;
			for (let i = 0; i < n; i++) s += forecast(i, t, h);
			return s / n;
		};
		const past = ring(48, 0.5);
		// Forecasts made AHEAD ago, kept to score them against what happened.
		const made: { due: number; value: number }[] = [];
		const errs = ring(40, 0);
		let acc = 0;
		let now = 0.5;
		let time = 0;
		const roofs = new Float32Array(MAX);

		return warm({
			frame(t, dt) {
				time = t;
				noise += -THETA * noise * dt + SIGMA * Math.sqrt(2 * THETA * dt) * gauss(r);
				for (let i = 0; i < n; i++) roofs[i] = 0.12 + 0.88 * forecast(i, t, AHEAD);
				gl.uniform1fv(u('uRoof[0]'), roofs);
				gl.uniform1f(u('uFlow'), t * 0.2);
				now = total(t, 0);
				acc += dt;
				if (acc >= 0.25) {
					acc = 0;
					past.push(now);
					made.push({ due: t + AHEAD, value: total(t, AHEAD) });
					while (made.length && made[0].due <= t) {
						const m = made.shift()!;
						errs.push(Math.abs(m.value - now) / Math.max(now, 0.05));
					}
				}
			},
			reading(lang) {
				const ahead: number[] = [];
				const spread: number[] = [];
				for (let k = 0; k <= 16; k++) {
					const h = (SPAN * k) / 16;
					ahead.push(total(time, h));
					spread.push(1.64 * SIGMA * Math.sqrt(1 - Math.exp(-2 * THETA * h)));
				}
				const e = errs.values.reduce((a, b) => a + b, 0) / errs.values.length;
				return {
					title: lang === 'ko' ? '지구 부하: 지금까지와 예측' : 'District load, up to now and forecast',
					rows:
						lang === 'ko'
							? [
									['지금 부하', `최대의 ${Math.round(now * 100)} %`],
									['예측 오차', `${(e * 100).toFixed(1)} %`]
								]
							: [
									['Load now', `${Math.round(now * 100)} % of peak`],
									['Forecast error', `${(e * 100).toFixed(1)} %`]
								],
					chart: { kind: 'forecast', past: past.values.slice(), ahead, spread, now: 0.6 }
				};
			}
		});
	}
};
