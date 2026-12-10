// The opening frame: a rooftop plant over the city. The clouds drift (the sky is moved along a slow
// flow, two phases blended so it never jumps), and the condensing units take colour one after
// another along the row: the heat each is rejecting now.
import { HEAD } from '../glsl.js';
import { U, type Scene } from '../types.js';

const frag = `${HEAD}
uniform sampler2D uD; // r: sky, g: units, b: order along the row
uniform float uBloom;
void main() {
	vec2 p = photo();
	vec3 c = texture(uBase, p).rgb;
	vec4 d = texture(uD, p);
	if (d.r > 0.003) {
		const float T = 44.0;
		const vec2 dir = vec2(0.026, 0.0018);
		float a = fract(uTime / T), b = fract(uTime / T + 0.5);
		vec2 pa = p - dir * (a - 0.5), pb = p - dir * (b - 0.5);
		float wa = 1.0 - abs(2.0 * a - 1.0);
		vec3 s = mix(texture(uBase, pb).rgb, texture(uBase, pa).rgb, wa);
		float k = d.r * mix(texture(uD, pb).r, texture(uD, pa).r, wa);
		c = mix(c, s, k);
	}
	if (d.g > 0.003) {
		float load = 0.6 + 0.4 * sin(d.b * 15.0 - uTime * 0.85) * (0.62 + 0.38 * sin(d.b * 5.3 + uTime * 0.21));
		float come = 1.0 - smoothstep(uBloom - 0.2, uBloom, d.b);
		float amt = d.g * uRead * come;
		c = stain(c, amt * 0.94, clamp(load, 0.0, 1.0), 30.0, 0.2, 0.74, 0.12);
		c = grain(c, amt);
	}
	o = vec4(c, 1.0);
}`;

export const open: Scene = {
	base: 'open.webp',
	textures: { uD: 'open-d.png' },
	frag,
	focus: [0.42, 0.78],
	focusTall: [0.36, 0.86],
	ink: { l: 0.62, c: 0.19, h: 30 },
	create(gl, prog, shown) {
		const u = U(gl, prog);
		let t0 = -1;
		return {
			frame(t, dt) {
				if (t0 < 0) t0 = t;
				// The film runs bare for a beat, then the colour comes along the row. A frame held still
				// (motion reduced), or one already seen in colour, has it all.
				const s = dt === 0 || shown ? 1 : Math.max(0, t - t0 - 1.1) / 2.4;
				gl.uniform1f(u('uBloom'), Math.min(s, 1) * 1.25);
			},
			reading: () => ({ title: '', rows: [], chart: { kind: 'bars', bars: [], mark: 0 } })
		};
	}
};
