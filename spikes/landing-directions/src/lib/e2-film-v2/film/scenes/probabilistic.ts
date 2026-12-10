// Probabilistic decision making: an apartment front at dusk. Each window is a two-state chain
// (lit, dark) with its own rates; the lit windows are the photograph's own light, and every dark
// pane carries, as depth of one violet, the probability that it is lit one interval from now.
// The panel draws the distribution of how many will be lit then, with the count lit now marked.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { U, clamp, rng, type Scene } from '../types.js';

const frag = `${HEAD}
uniform sampler2D uOn;
uniform sampler2D uD; // r: window number × 3, g: how far a pixel changes when the window lights, b: glass
uniform sampler2D uState; // per window — r: light now, g: probability lit next
void main() {
	vec2 p = photo();
	vec3 c = texture(uBase, p).rgb;
	float id = floor(texelFetch(uD, ivec2(p * vec2(textureSize(uD, 0))), 0).r * 255.0 / 3.0 + 0.5);
	if (id > 0.5) {
		vec4 d = texture(uD, p);
		vec4 s = texelFetch(uState, ivec2(int(id) - 1, 0), 0);
		c = mix(c, texture(uOn, p).rgb, s.r * d.g);
		float amt = d.b * uRead * (1.0 - 0.86 * s.r) * smoothstep(0.03, 0.22, s.g);
		c = stain(c, amt, s.g, 298.0, 0.2, 1.0, 0.5);
		c = grain(c, amt);
	}
	o = vec4(c, 1.0);
}`;

/** How far ahead a pane's probability looks (model seconds). */
const AHEAD = 7;

export const probabilistic: Scene = {
	base: 's1.webp',
	textures: { uOn: 's1-on.webp', uD: 's1-d.png' },
	frag,
	focus: [0.5, 0.42],
	focusTall: [0.5, 0.4],
	ink: { l: 0.66, c: 0.17, h: 298 },
	create(gl, prog) {
		const u = U(gl, prog);
		const n = meta.s1.windows.length;
		const r = rng(20261210);
		// Each household's own habits: how readily it lights up, how long it stays lit.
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
		const W = 64;
		const px = new Uint8Array(W * 4);
		const tex = gl.createTexture()!;
		gl.activeTexture(gl.TEXTURE7);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.uniform1i(u('uState'), 7);

		let lit = 0;
		let mean = 0;
		let sd = 0;
		let pmf: number[] = [];

		return {
			frame(t, dt) {
				const k = drive(t);
				lit = 0;
				for (let i = 0; i < n; i++) {
					const a = up[i] * k;
					const b = down[i];
					if (on[i] ? r() < b * dt : r() < a * dt) on[i] = on[i] ? 0 : 1;
					glow[i] += (on[i] - glow[i]) * (1 - Math.exp(-dt / 0.32));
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
				// How many are lit then: the exact distribution of a sum of unlike coins.
				const d = new Array<number>(n + 1).fill(0);
				d[0] = 1;
				mean = 0;
				let v = 0;
				for (let i = 0; i < n; i++) {
					const q = prob[i];
					mean += q;
					v += q * (1 - q);
					for (let j = i + 1; j >= 1; j--) d[j] = d[j] * (1 - q) + d[j - 1] * q;
					d[0] *= 1 - q;
				}
				sd = Math.sqrt(v);
				const top = Math.max(...d);
				pmf = d.map((x) => x / top);
				const spread = Math.round(1.64 * sd);
				return {
					title: lang === 'ko' ? '다음 구간에 불이 켜져 있을 창의 수' : 'Windows lit one interval from now',
					rows:
						lang === 'ko'
							? [
									['지금 켜진 창', `${n}개 중 ${lit}개`],
									['다음 예상', `${Math.round(mean)} ± ${spread}개`]
								]
							: [
									['Lit now', `${lit} of ${n}`],
									['Expected next', `${Math.round(mean)} ± ${spread}`]
								],
					chart: { kind: 'bars', bars: pmf, mark: (lit + 0.5) / (n + 1) }
				};
			},
			dispose() {
				gl.deleteTexture(tex);
			}
		};
	}
};
