// Exergy analysis, the steam tracked in every frame of its film (?ex=a and ?ex=c).
// The loop of film is three panels of the same box of the photograph: the picture, how much steam is
// at each point in that frame, and how far the steam at that point has come along the plume since it
// left the mouth (carried frame to frame by the steam's own motion). The colour is laid where the steam
// is, as thick as it is, and its depth is the exergy left after that much of the way — so it moves
// with the billows, thins at their edges and is spent soon after the mouth.
//   a: the film is the scene's own loop; the steam was found in each frame by a video segmentation
//      model, by how much darker it is than the sky round it, and (for its thin wisps) by how far it
//      differs from that point's own sky in the frames the steam leaves it clear.
//   c: the film is a new loop of the same stack, made against a clear sky so the steam's coverage and
//      its own shading could be taken apart exactly; the steam is laid over the photograph without it.
// `-k.png` is the first frame of the loop (the still is that frame): what stands where the film does
// not run (motion reduced, or before the film has come).
// The steam leaves the stack from behind its rim. The rim seen from below is an arc, higher in the middle;
// it is measured column by column in each version's own picture and drawn here as a curve, so the steam
// and its colour stop at the rim at the screen's own resolution and none lands on the metal. The film's
// panels carry the steam a few rows down past the rim for this cut to meet.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { plume, share } from '../physics.js';
import { U, type Run, type Scene } from '../types.js';

const M = meta.exergy;
/** Travelled path 1.0 in the film's third panel is this many times the reach of the plume. */
export const TRAVEL = 1.25;

const frag = `${HEAD}
uniform sampler2D uKeep;
uniform float uEx[9];
uniform float uComp;
// The rim: its height at t = (x - centre) / half-width as a polynomial (t^0..t^6), how soft its edge is
// (half its width), and the centre, half-width and two sides of the stack, in pixels of the photograph
// 1920 across counted from pixel centres.
uniform vec4 uRimA;
uniform vec4 uRimB;
uniform vec4 uRimX;
// The look's halo follows the scene's still mask, which this film's steam does not keep to: none here.
float haloGate(vec2 q) { return 0.0; }
vec3 panel(vec2 q, float k) { return texture(uVideo, vec2((k + q.x) / 3.0, q.y)).rgb; }
// How much of this point the stack's metal covers: below the arc of the rim, between the sides. The edge
// is as soft as the picture's own edge there, so steam half over the metal takes half the colour.
float metal(vec2 p) {
	vec2 x = wide(p) * vec2(1920.0, 1080.0) - 0.5;
	float t = clamp((x.x - uRimX.x) / uRimX.y, -1.0, 1.0);
	float r = uRimA.x + t * (uRimA.y + t * (uRimA.z + t * (uRimA.w + t * (uRimB.x + t * (uRimB.y + t * uRimB.z)))));
	vec2 f = max(max(fwidth(x), vec2(1e-4)), vec2(2.0 * uRimB.w));
	float below = clamp((x.y - r) / f.y + 0.5, 0.0, 1.0);
	float sides = clamp((x.x - uRimX.z) / f.x + 0.5, 0.0, 1.0) * clamp((uRimX.w - x.x) / f.x + 0.5, 0.0, 1.0);
	return below * sides;
}
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec2 q = filmAt(p);
	// a: the steam of the scene's own film, where that film runs; c: all of the new film's box, its
	// sides let go softly (its top is the top of the picture)
	vec2 w = (wide(p) - uFilm.xy) / uFilm.zw;
	float box = smoothstep(0.0, 0.02, w.x) * smoothstep(0.0, 0.02, 1.0 - w.x) * smoothstep(0.0, 0.02, 1.0 - w.y) * step(0.0, w.y);
	float gate = (uComp > 0.5 ? box : smoothstep(0.0, 0.2, d.b)) * (1.0 - metal(p));
	vec3 c = texture(uBase, p).rgb;
	float dens, trav;
	vec3 steam;
	if (uHasVideo > 0.5) {
		steam = panel(q, 0.0);
		dens = panel(q, 1.0).r * gate;
		trav = panel(q, 2.0).r;
	} else {
		vec3 k = texture(uKeep, q).rgb;
		steam = vec3(k.r);
		dens = (uComp > 0.5 ? k.g : k.r) * gate;
		trav = uComp > 0.5 ? k.b : k.g;
	}
	if (uComp > 0.5) c = mix(c, steam, dens);
	else if (uHasVideo > 0.5) c = mix(c, steam, d.b);
	c = grade(c);
	float amt = smoothstep(0.0, 0.7, dens) * come(trav);
	if (amt > 0.002) {
		float x = clamp(trav, 0.0, 1.0) * 8.0;
		int i = int(min(floor(x), 7.0));
		float left = mix(uEx[i], uEx[i + 1], x - float(i));
		// The exergy left, drawn with restraint: full only at the mouth, a blush once the steam is a little
		// way off (left^2.2: 0.41 an eighth of the way, 0.15 three eighths, 0.04 at the end), laid on the
		// steam's own lightness so its grey shading and billows show through. A thin edge has mixed with
		// more air than the core.
		float deep = pow(left, 2.2) * (0.45 + 0.55 * smoothstep(0.1, 0.8, dens));
		if (uTone > 0.5) c = tint(c, amt, 0.17 * deep, 28.0, deep);
		else {
			vec3 lab = toLab(c);
			vec3 t = lch(lab.x * mix(1.0, 0.86, deep), 0.17 * deep * smoothstep(0.0, 0.3, lab.x), 28.0);
			c = mix(c, t, amt);
		}
		c += brink(trav) * dens * (0.4 + 0.6 * deep) * vec3(0.12, 0.04, 0.02);
	}
	o = vec4(finish(grain(under(c, p), amt), p), 1.0);
}`;

/** The exergy panel's reading, the same as the scene's own. */
const reading = () => {
	const pl = plume();
	const mouth = pl.at(1).exergy;
	const top = pl.at(share(1)).exergy;
	const curve = Array.from({ length: 33 }, (_, k) => pl.at(share(k / 32)).exergy / mouth);
	return (lang: 'en' | 'ko') => ({
		title: lang === 'ko' ? '굴뚝 입에서 대기까지, 배기의 건공기 1 kg당' : 'From the mouth of the stack to the air, per kg of dry air in the exhaust',
		rows: (lang === 'ko'
			? [
					['에너지', `${pl.energy.toFixed(0)} kJ, 그대로`],
					['엑서지', `${mouth.toFixed(1)} → ${top.toFixed(1)} kJ`]
				]
			: [
					['Energy', `${pl.energy.toFixed(0)} kJ, all the way`],
					['Exergy', `${mouth.toFixed(1)} → ${top.toFixed(1)} kJ`]
				]) as [string, string][],
		chart: { kind: 'fall' as const, flat: curve.map(() => 1), fall: curve }
	});
};

/** The rim of the stack as each version's picture has it: the polynomial of its height (t^0..t^6), half
 * the width of its edge, then the stack's centre, half-width and two sides, all in pixels of the
 * photograph 1920 across from pixel centres. a is the scene's own film (its edge one pixel of that size
 * wide), c the photograph's plate (one pixel of the 2560 plate). */
type Rim = { y: number[]; soft: number; x: [number, number, number, number] };
const SIDES: Rim['x'] = [1140.7, 40.3, 1100.4, 1181.0];
const RIM: Record<'a' | 'c', Rim> = {
	a: { y: [586.921, -0.7638, 4.5375, -0.4326, -3.2523, 0.4786, 5.6057], soft: 0.5, x: SIDES },
	c: { y: [587.3437, -1.0422, 4.9281, 0.4842, -2.7756, -0.09, 4.4577], soft: 0.375, x: SIDES }
};

const make = (stem: string, comp: boolean): Scene => ({
	stem,
	more: { uKeep: 'k.png' },
	frag,
	focus: [0.56, 0.3],
	upright: [0.31, 0, 0.5, 1],
	ink: { l: 0.6, c: 0.2, h: 28 },
	create(gl, prog): Run {
		const u = U(gl, prog);
		const pl = plume();
		const mouth = pl.at(1).exergy;
		// The exergy left after a path of k/8 of the panel's full length (TRAVEL reaches).
		gl.uniform1fv(u('uEx[0]'), new Float32Array(Array.from({ length: 9 }, (_, k) => pl.at(share((k / 8) * TRAVEL * M.reach)).exergy / mouth)));
		gl.uniform1f(u('uComp'), comp ? 1 : 0);
		const rim = RIM[comp ? 'c' : 'a'];
		gl.uniform4f(u('uRimA'), rim.y[0], rim.y[1], rim.y[2], rim.y[3]);
		gl.uniform4f(u('uRimB'), rim.y[4], rim.y[5], rim.y[6], rim.soft);
		gl.uniform4f(u('uRimX'), ...rim.x);
		const read = reading();
		return {
			frame() {},
			reading: (lang) => read(lang)
		};
	}
});

/** What each version's frame shows, for someone who cannot see it. */
export const exTrialAlt: Record<'a' | 'c', { en: string; ko: string }> = {
	a: {
		en: 'Steam rolling out of a rooftop stack under an overcast sky. Only the steam near the mouth is red; each billow loses its red quickly as it drifts off and mixes with the air, and goes on in its own grey.',
		ko: '흐린 하늘 아래 옥상 굴뚝에서 말려 나오는 김. 입 가까운 김만 붉고, 덩어리마다 떠나 공기와 섞이면서 붉은 기를 빠르게 잃고 제 회색으로 흘러간다.'
	},
	c: {
		en: 'Steam pouring from a rooftop stack and carried up and to the left by the wind under an overcast sky. It is red only just above the mouth and fades within a short way to its own grey.',
		ko: '흐린 하늘 아래 옥상 굴뚝에서 쏟아져 나와 바람에 왼쪽 위로 실려 가는 김. 입 바로 위에서만 붉고, 얼마 가지 않아 제 회색으로 옅어진다.'
	}
};

export const exergyA = make('own/exergy-a', false);
export const exergyC = make('own/exergy-c', true);
