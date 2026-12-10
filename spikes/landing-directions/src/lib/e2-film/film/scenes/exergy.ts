// Exergy analysis: steam leaving a stack. The steam is drawn from its own measured density over the
// photograph of the roof without it, so the colour sits on the steam and nowhere else. One red,
// deepest at the mouth, is spent to the steam's own grey as the plume mixes with the air: the
// exergy left (physics.ts), highest in the dense core. Energy stays; the panel draws both.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { plume, share } from '../physics.js';
import { U, type Scene } from '../types.js';

const S = meta.s3;
const frag = `${HEAD}
uniform sampler2D uSteam; // tiles of [density | shade], one per frame of the loop
uniform float uFrame;
uniform float uEx[9];
const vec4 BOX = vec4(${S.bbox.map((v) => v.toFixed(5)).join(', ')});
const vec2 GRID = vec2(${S.cols}.0, ${S.rows}.0);
const float FRAMES = ${S.frames}.0;
const vec2 RIM = vec2(${S.rim[0].toFixed(5)}, ${S.rim[1].toFixed(5)});
vec2 tile(vec2 q, float k) {
	vec2 ts = 1.0 / GRID;
	vec2 org = vec2(mod(k, GRID.x), floor(k / GRID.x)) * ts;
	return vec2(
		texture(uSteam, org + vec2(q.x * 0.5, q.y) * ts).r,
		texture(uSteam, org + vec2(0.5 + q.x * 0.5, q.y) * ts).r);
}
// Density and shade of the steam at a point of the photograph.
vec2 steamAt(vec2 p) {
	vec2 q = (p - BOX.xy) / (BOX.zw - BOX.xy);
	if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return vec2(0.0, 0.82);
	q = clamp(q, vec2(0.006), vec2(0.994));
	float k0 = mod(floor(uFrame), FRAMES);
	float k1 = mod(k0 + 1.0, FRAMES);
	return mix(tile(q, k0), tile(q, k1), fract(uFrame));
}
void main() {
	vec2 p = photo();
	vec3 c = texture(uBase, p).rgb;
	vec2 s = steamAt(p);
	float a = s.x;
	vec3 pic = mix(c, vec3(0.672, 0.69, 0.705) * s.y, a);
	if (a < 0.012 || uRead <= 0.0) { o = vec4(pic, 1.0); return; }
	// How dense the steam is around here: the core keeps its exergy longest.
	float wide = a;
	for (int i = 0; i < 6; i++) {
		float an = float(i) * 1.0472 + 0.4;
		wide += steamAt(p + vec2(cos(an), sin(an) * 1.7778) * 0.013).x;
	}
	wide /= 7.0;
	float hn = clamp((RIM.y - p.y) / RIM.y, 0.0, 1.0);
	float x = hn * 8.0;
	int i = int(min(floor(x), 7.0));
	float left = mix(uEx[i], uEx[i + 1], x - float(i));
	float heat = left * (0.22 + 0.78 * smoothstep(0.22, 0.8, wide));
	// The colour climbs out of the mouth as the reading comes on.
	float come = 1.0 - smoothstep(uRead * 1.3 - 0.22, uRead * 1.3, hn);
	float amt = smoothstep(0.03, 0.36, a) * come * min(uRead * 3.0, 1.0);
	vec3 lab = toLab(pic);
	float deep = pow(heat, 1.6);
	float lr = mix(1.0, mix(1.0, 0.68, deep), smoothstep(0.3, 0.7, lab.x));
	vec3 t = lch(lab.x * lr, 0.24 * deep * smoothstep(0.0, 0.3, lab.x), 28.0);
	o = vec4(grain(mix(pic, t, amt), amt), 1.0);
}`;

export const exergy: Scene = {
	base: 's3.webp',
	textures: { uSteam: 's3-steam.webp' },
	frag,
	focus: [0.5, 0.3],
	focusTall: [0.5, 0.3],
	ink: { l: 0.6, c: 0.2, h: 28 },
	create(gl, prog) {
		const u = U(gl, prog);
		const pl = plume();
		const mouth = pl.at(1).exergy;
		const heights = Array.from({ length: 9 }, (_, k) => k / 8);
		const left = heights.map((h) => pl.at(share(h)).exergy / mouth);
		gl.uniform1fv(u('uEx[0]'), new Float32Array(left));
		const top = pl.at(share(1)).exergy;
		return {
			frame(t) {
				gl.uniform1f(u('uFrame'), (t * S.fps) % S.frames);
			},
			reading(lang) {
				const curve = Array.from({ length: 33 }, (_, k) => pl.at(share(k / 32)).exergy / mouth);
				return {
					title: lang === 'ko' ? '굴뚝 입에서 대기까지, 배기의 건공기 1 kg당' : 'From the mouth of the stack to the air, per kg of dry air in the exhaust',
					rows:
						lang === 'ko'
							? [
									['에너지', `${pl.energy.toFixed(0)} kJ, 그대로`],
									['엑서지', `${mouth.toFixed(1)} → ${top.toFixed(1)} kJ`]
								]
							: [
									['Energy', `${pl.energy.toFixed(0)} kJ, all the way`],
									['Exergy', `${mouth.toFixed(1)} → ${top.toFixed(1)} kJ`]
								],
					chart: { kind: 'fall', flat: curve.map(() => 1), fall: curve }
				};
			}
		};
	}
};
