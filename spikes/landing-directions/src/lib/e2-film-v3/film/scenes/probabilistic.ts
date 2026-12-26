// Probabilistic decision making: an office block under the same grey noon as the other frames.
// Each window is a two-state chain (lit, dark) with its own rates. A lit window is the photograph
// of that room with its lights on; every pane carries, as depth of one violet, the probability
// that it is lit one interval from now. The colour climbs the building floor by floor. The panel
// draws each window's odds and the spread of how many will be lit.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { U, clamp, rng, type Scene } from '../types.js';
import { probRoof, roofAsked } from './prob-roof.js';
import { probYear, yearAsked } from './prob-year.js';

const M = meta.prob;
const AHEAD = 6;
const frag = `${HEAD}
uniform sampler2D uOn;    // the same block with every room lit
uniform sampler2D uMore;  // red: which window (nearest)
uniform sampler2D uState; // per window — red: light now, green: probability lit next
// Its colour comes with the line alone (glsl.ts).
float haloGate(vec2 q) { return 1.0; }
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = plate(p, d.b);
	if (d.r > 0.003) {
		int k = int(texelFetch(uMore, ivec2(p * vec2(textureSize(uMore, 0))), 0).r * 255.0 + 0.5);
		vec4 s = texelFetch(uState, ivec2(k, 0), 0);
		// The room's own light: on in the photograph when its chain is on.
		c = mix(c, grade(texture(uOn, p).rgb), d.r * s.r);
		float amt = d.r * come(d.g);
		float depth = s.g;
		if (uTone > 0.5) c = tint(c, amt * (0.5 + 0.42 * depth), 0.2 * (0.16 + 0.84 * depth), 298.0, depth);
		else {
			vec3 lab = toLab(c);
			float L = lab.x * mix(1.0, 0.86, depth) + 0.2 * depth * (1.0 - lab.x);
			c = mix(c, lch(L, 0.2 * (0.16 + 0.84 * depth), 298.0), amt * (0.5 + 0.42 * depth));
		}
		c += brink(d.g) * d.r * vec3(0.1, 0.07, 0.16);
		c = grain(c, amt);
	}
	o = vec4(finish(under(c, p), p), 1.0);
}`;

const now: Scene = {
	stem: 'prob',
	more: { uOn: 'on.webp', uMore: 'e.png' },
	frag,
	focus: [0.62, 0.4],
	upright: [0.43, 0, 0.5, 1],
	ink: { l: 0.66, c: 0.17, h: 298 },
	create(gl, prog) {
		const u = U(gl, prog);
		const n = M.windows;
		const r = rng(20261210);
		// Each room's own habits: how readily it lights up, how long it stays lit.
		const up = Array.from({ length: n }, () => 0.02 + 0.1 * r() * r());
		const down = Array.from({ length: n }, () => 0.035 + 0.06 * r());
		const on = new Uint8Array(n);
		const glow = new Float32Array(n);
		const prob = new Float32Array(n);
		const drive = (t: number) => 0.55 + 0.33 * Math.sin(t * 0.11) + 0.14 * Math.sin(t * 0.37 + 1.3);
		for (let i = 0; i < n; i++) {
			on[i] = r() < (up[i] * drive(0)) / (up[i] * drive(0) + down[i]) ? 1 : 0;
			glow[i] = on[i];
		}
		const W = 128;
		const px = new Uint8Array(W * 4);
		const tex = gl.createTexture()!;
		gl.activeTexture(gl.TEXTURE7);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.uniform1i(u('uState'), 7);
		// The windows in reading order (floor by floor from the top, left to right), for the panel.
		const order = M.win.map((w, i) => ({ i, x: w[0], y: w[1] })).sort((a, b) => Math.round((a.y - b.y) * 14) || a.x - b.x);
		let lit = 0;

		return {
			frame(t, dt) {
				const k = drive(t);
				lit = 0;
				for (let i = 0; i < n; i++) {
					const a = up[i] * k;
					const b = down[i];
					if (on[i] ? r() < b * dt : r() < a * dt) on[i] = on[i] ? 0 : 1;
					glow[i] += (on[i] - glow[i]) * (1 - Math.exp(-dt / 0.45));
					// The chain's own forecast: where its probability stands AHEAD seconds from now.
					const rest = a / (a + b);
					prob[i] = rest + (on[i] - rest) * Math.exp(-(a + b) * AHEAD);
					lit += on[i];
					px[i * 4] = Math.round(clamp(glow[i]) * 255);
					px[i * 4 + 1] = Math.round(clamp(prob[i]) * 255);
				}
				gl.activeTexture(gl.TEXTURE7);
				gl.bindTexture(gl.TEXTURE_2D, tex);
				gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
			},
			reading(lang) {
				let mean = 0;
				let v = 0;
				for (let i = 0; i < n; i++) {
					mean += prob[i];
					v += prob[i] * (1 - prob[i]);
				}
				const spread = Math.round(1.64 * Math.sqrt(v));
				return {
					title: lang === 'ko' ? '창마다 다음 시간대에 불이 켜져 있을 확률' : 'Each window, the odds that it is lit one interval from now',
					rows:
						lang === 'ko'
							? [
									['지금 켜진 창', `${n}개 중 ${lit}개`],
									['다음 시간대', `${Math.round(mean)} ± ${spread}개`]
								]
							: [
									['Lit now', `${lit} of ${n}`],
									['Next interval', `${Math.round(mean)} ± ${spread}`]
								],
					chart: { kind: 'odds', cells: order.map((o) => prob[o.i]), cols: 14, cut: lit / n }
				};
			},
			dispose() {
				gl.deleteTexture(tex);
			}
		};
	}
};

// The frame as it is, unless the address asks for another version (?prob=a, prob-year.ts; ?prob=b, prob-roof.ts). The address
// is read at every look, so a version asked for on the same page is the one the frame is built again with.
export const probabilistic: Scene = new Proxy(now, { get: (target, key) => Reflect.get(roofAsked() ? probRoof(target) : yearAsked() ? probYear(target) : target, key) });
