// Renewable energy systems: a long roof of solar panels and, on the lawn below, the heads of the
// boreholes of a ground loop, piped to a plant room. One amber. On the roof its depth is the light
// reaching the panels now, taken from the film's own sky; on the lawn it is the heat going into the
// ground (or coming back), carried along the pipes and gathering round each borehole as the
// ground's store fills. The panel draws the sun on the roof against the building's demand.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { U, clamp, gauss, loopAt, ring, rng, warm, type Scene } from '../types.js';
import { renewAsked, renewDusk } from './renew-dusk.js';

const M = meta.renewable;
/** The light on the roof with the film's brightness in it, 0 to 1: what drives the picture and the chart. */
const lit = (light: number) => 0.3 + 0.5 * light;
/** The film's sky is overcast from edge to edge. Under a full cover the ground takes a quarter of a clear
 *  sky's sun (Kasten and Czeplak 1980: G / G_clear = 1 - 0.75 (N / 8)^3.4, N the oktas of cloud), so the
 *  loop's mean light stands for that quarter, and the brighter and the darker moments for as much more or less. */
const OVERCAST = 1 - 0.75 * (8 / 8) ** 3.4;
const OF_CLEAR = OVERCAST / lit(M.light.reduce<number>((a, b) => a + b, 0) / M.light.length);
const frag = `${HEAD}
uniform sampler2D uMore; // red: pipes and borehole heads, green: the ground round each head, blue: the plant room
uniform float uSun;
uniform float uGround;
uniform float uStore;
// Its colour comes with the line alone (glsl.ts).
float haloGate(vec2 q) { return 1.0; }
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 m = texture(uMore, p).rgb;
	vec3 c = plate(p, d.b);
	float on = come(d.g);
	float amt = 0.0;
	if (d.r > 0.003) {
		// The panels: deeper where the light is, with the grain of the modules kept.
		amt = d.r * on;
		c = stain(c, amt * 0.86, 0.18 + 0.82 * uSun, 72.0, 0.17, 1.12, 0.3);
		c += brink(d.g) * d.r * vec3(0.16, 0.12, 0.03);
	}
	if (m.g > 0.004 || m.r > 0.004 || m.b > 0.004) {
		float flow = abs(uGround);
		// The ground's store: a warmth round each borehole that widens as the store fills.
		float halo = smoothstep(1.0 - (0.25 + 0.75 * uStore), 1.0, m.g) * on;
		// (In the looks the ground and the plant room move less toward the colour's lightness than the
		// roof does: they are not what the light falls on.)
		if (uTone > 0.5) c = tintAt(c, halo * 0.42, 0.12 * (0.35 + 0.65 * uStore), 72.0, 0.35 + 0.65 * uStore, 0.08);
		else c = stain(c, halo * 0.42, 0.35 + 0.65 * uStore, 72.0, 0.12, 1.18, 0.12);
		float net = m.r * on;
		// The pipes: a flat line of colour as the film was made; in the looks, the colour in the light on
		// the ground they run under, so they do not sit on it like a sticker.
		if (uTone > 0.5) c = tintAt(c, net * (0.45 + 0.5 * flow), 0.15, 76.0, 0.3 + 0.7 * flow, 0.08);
		else c = mix(c, lch(0.84, 0.14, 76.0), net * (0.3 + 0.5 * flow));
		if (uTone > 0.5) c = tintAt(c, m.b * on * 0.7, 0.15 * (0.3 + 0.7 * flow), 72.0, 0.3 + 0.7 * flow, 0.08);
		else c = stain(c, m.b * on * 0.7, 0.3 + 0.7 * flow, 72.0, 0.15, 1.05, 0.2);
		amt = max(amt, max(halo, net));
	}
	o = vec4(finish(grain(under(c, p), amt), p), 1.0);
}`;

const now: Scene = {
	stem: 'renewable',
	more: { uMore: 'e.png' },
	frag,
	focus: [0.5, 0.62],
	upright: [0.24, 0, 0.5, 1],
	ink: { l: 0.74, c: 0.15, h: 72 },
	create(gl, prog) {
		const u = U(gl, prog);
		const r = rng(8127);
		let wander = 0;
		let ground = 0;
		let soc = 0.55;
		let sun = 0.6;
		let load = 0.5;
		let acc = 0;
		const suns = ring(48, 0.6);
		const loads = ring(48, 0.5);
		return warm({
			frame(t, dt, clip) {
				// The light on the roof is the film's: how bright its panels are in this frame of the loop,
				// with the slower weather over it.
				wander += -0.35 * wander * dt + 0.22 * Math.sqrt(0.7 * dt) * gauss(r);
				sun = clamp(lit(loopAt(M.light, clip)) + 0.16 * Math.sin(t * 0.23) + wander, 0.06, 1);
				load = 0.5 + 0.17 * Math.sin(t * 0.47 + 1.1);
				const surplus = sun - load;
				ground += (clamp(surplus * 2.6, -1, 1) - ground) * (1 - Math.exp(-dt / 0.8));
				soc = clamp(soc + surplus * dt * 0.05, 0.14, 0.9);
				gl.uniform1f(u('uSun'), sun);
				gl.uniform1f(u('uGround'), ground);
				gl.uniform1f(u('uStore'), soc);
				acc += dt;
				if (acc >= 0.25) {
					acc = 0;
					suns.push(sun);
					loads.push(load);
				}
			},
			reading(lang) {
				// both in hundredths of a clear sky's sun
				const got = Math.round(sun * OF_CLEAR * 100);
				const d = Math.round(Math.abs(sun - load) * OF_CLEAR * 100);
				const into = sun >= load;
				return {
					title: lang === 'ko' ? '지붕의 태양과 건물의 수요, 그 차이를 메우는 땅' : 'Sun on the roof, demand below, and the ground between them',
					rows:
						lang === 'ko'
							? [
									['지붕의 태양', `맑은 날의 ${got} %`],
									[into ? '땅으로 저장' : '땅에서 회수', `${d} %`]
								]
							: [
									['Sun on the roof', `${got} % of clear sky`],
									[into ? 'Into the ground' : 'Back from the ground', `${d} %`]
								],
					chart: { kind: 'pair', a: suns.values.slice(), b: loads.values.slice() }
				};
			}
		});
	}
};

// The frame as it is, unless the address asks for the day and its night (?renew=a, renew-dusk.ts). The address is read at
// every look (and parsed again only when it has changed), so a version asked for on the same page is the one the frame is
// built again with.
export const renewable: Scene = new Proxy(now, {
	get(target, key) {
		return Reflect.get(renewAsked() ? renewDusk : target, key);
	}
});
