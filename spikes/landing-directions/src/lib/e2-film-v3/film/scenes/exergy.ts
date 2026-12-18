// Exergy analysis: steam leaving a stack on a roof. The film carries a matte of the steam in each of
// its frames, so the colour sits on the steam and moves with it. One red, deepest at the mouth, is spent to the steam's own grey as the plume mixes with
// the air: the exergy left (physics.ts), highest in the dense core. Energy stays; the panel draws both.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { plume, share } from '../physics.js';
import { U, type Scene } from '../types.js';
import { exergyA, exergyC } from './exergy-film.js';
export { exTrialAlt } from './exergy-film.js';

const M = meta.exergy;
const frag = `${HEAD}
uniform float uEx[9];
// Its colour comes with the line alone (glsl.ts).
float haloGate(vec2 q) { return 1.0; }
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = plate(p, d.b);
	// How much steam is here, in this frame of the film (the still's own steam where no film runs).
	float dens = d.r;
	if (uHasVideo > 0.5) dens = matte(p) * smoothstep(0.0, 0.2, d.b);
	float amt = smoothstep(0.05, 0.42, dens) * come(d.g);
	if (amt > 0.002) {
		float x = clamp(d.g, 0.0, 1.0) * 8.0;
		int i = int(min(floor(x), 7.0));
		float left = mix(uEx[i], uEx[i + 1], x - float(i));
		// The dense core keeps its exergy longest.
		float deep = pow(left * (0.3 + 0.7 * smoothstep(0.12, 0.7, dens)), 1.45);
		if (uTone > 0.5) c = tint(c, amt, 0.25 * deep, 28.0, deep);
		else {
			vec3 lab = toLab(c);
			vec3 t = lch(lab.x * mix(1.0, 0.7, deep * smoothstep(0.3, 0.7, lab.x)), 0.25 * deep * smoothstep(0.0, 0.3, lab.x), 28.0);
			c = mix(c, t, amt);
		}
		c += brink(d.g) * dens * vec3(0.16, 0.05, 0.03);
	}
	o = vec4(finish(grain(under(c, p), amt), p), 1.0);
}`;

const now: Scene = {
	stem: 'exergy',
	more: {},
	frag,
	focus: [0.56, 0.3],
	upright: [0.31, 0, 0.5, 1],
	ink: { l: 0.6, c: 0.2, h: 28 },
	create(gl, prog) {
		const u = U(gl, prog);
		const pl = plume();
		const mouth = pl.at(1).exergy;
		const heights = Array.from({ length: 9 }, (_, k) => k / 8);
		gl.uniform1fv(u('uEx[0]'), new Float32Array(heights.map((h) => pl.at(share(h * M.reach)).exergy / mouth)));
		const top = pl.at(share(1)).exergy;
		return {
			frame() {},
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

/** `?ex=a|c` on the page's own address draws the steam another way (exergy-film.ts); without it, the
 *  frame above. The site's links do not carry it. The address is read again whenever the frame is
 *  built (FilmScene builds it again when the address asks for another version), but parsed only when
 *  it has changed. */
let seen: string | null = null;
let chosen: Scene = now;
const pick = (): Scene => {
	if (typeof location === 'undefined') return now;
	const search = location.search;
	if (search !== seen) {
		seen = search;
		const v = new URLSearchParams(search).get('ex');
		chosen = v === 'a' ? exergyA : v === 'c' ? exergyC : now;
	}
	return chosen;
};

export const exergy: Scene = {
	get stem() {
		return pick().stem;
	},
	get more() {
		return pick().more;
	},
	get frag() {
		return pick().frag;
	},
	// The same in every version: the steam is the same steam, in the same place.
	focus: now.focus,
	upright: now.upright,
	ink: now.ink,
	create: (gl, prog, shown, again) => pick().create(gl, prog, shown, again)
};
