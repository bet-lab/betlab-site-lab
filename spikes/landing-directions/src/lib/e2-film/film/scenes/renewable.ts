// Renewable energy systems: a campus block with solar roofs around a lawn. The panels carry, as
// depth of one amber, what they are producing under the passing cloud. Under the paving a warm main
// and a cool main ring the lawn and reach each building; under the lawn a field of short ground
// loops takes the surplus in and gives it back, and the tank's warm layer rises and falls with it.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { U, clamp, gauss, ring, rng, warm, type Scene } from '../types.js';

const frag = `${HEAD}
uniform sampler2D uA; // r: panels, g: lawn, b: tank
uniform sampler2D uB; // r: warm main, g: cool main, b: way along the mains
uniform sampler2D uC; // r: ground loops, g: their heads, b: depth along a loop
uniform float uCover; // share of the sky that is cloud
uniform float uDrift;
uniform float uGround; // −1 the ground gives heat … +1 it takes heat in
uniform float uFlow;
uniform float uSoc;
const vec4 TANK = vec4(${meta.s4.tank.map((v) => v.toFixed(5)).join(', ')});
void main() {
	vec2 p = photo();
	vec3 c = texture(uBase, p).rgb;
	vec4 a = texture(uA, p), b = texture(uB, p), k = texture(uC, p);
	float laid = 0.0;
	if (a.r > 0.004) {
		float th = mix(0.78, 0.3, uCover);
		float shade = smoothstep(th - 0.16, th + 0.16, fbm(vec2(p.x * 3.4 - uDrift, p.y * 5.6 + uDrift * 0.2)));
		laid = a.r * uRead * 0.95;
		c = stain(c, laid, 1.0 - 0.8 * shade, 72.0, 0.175, 1.2, 0.56);
	}
	float hue = uGround >= 0.0 ? 70.0 : 236.0;
	float g = abs(uGround);
	if (a.g > 0.004) {
		// The lawn keeps its green. Where each loop goes down, the grass takes the ground's state:
		// warm while heat is put away, cool while it is drawn back; the loop itself shows faintly
		// under it, fading with depth, the flow running down or up.
		float halo = 0.0;
		for (int i = 0; i < 10; i++) {
			float an = float(i) * 0.6283;
			vec2 d = vec2(cos(an), sin(an) * 0.9);
			halo += texture(uC, p + d * 0.0052).g + 0.6 * texture(uC, p + d * 0.0105).g;
		}
		halo = clamp(halo / 7.0 + k.g * 0.6, 0.0, 1.0);
		float spot = a.g * halo * uRead * (0.3 + 0.7 * g);
		c = stain(c, spot * 0.95, 1.0, hue, uGround >= 0.0 ? 0.17 : 0.1, 1.25, 0.4);
		float run = 0.5 + 0.5 * sin(k.b * 9.0 - uFlow * 6.2832);
		float line = k.r * uRead * (1.0 - 0.8 * k.b) * (0.3 + 0.7 * run) * (0.4 + 0.6 * g);
		c = mix(c, lch(0.9, 0.12, hue), line * 0.85);
		laid = max(laid, spot);
	}
	if (b.r + b.g > 0.004) {
		// The mains: a steady line with the flow running along it.
		float pulse = pow(0.5 + 0.5 * sin(b.b * 6.2832 * 7.0 - uFlow * 6.2832), 3.0);
		c = mix(c, lch(0.84, 0.16, 68.0), b.r * uRead * (0.5 + 0.5 * pulse) * 0.95);
		c = mix(c, lch(0.88, 0.07, 236.0), b.g * uRead * (0.5 + 0.5 * (1.0 - pulse)) * 0.9);
	}
	if (a.b > 0.004) {
		float y = (p.y - TANK.y) / (TANK.w - TANK.y);
		float warm = 1.0 - smoothstep(1.0 - uSoc - 0.05, 1.0 - uSoc + 0.05, y);
		laid = max(laid, a.b * uRead);
		c = stain(c, a.b * uRead * 0.92, 0.28 + 0.72 * warm, 68.0, 0.17, 0.84, 0.0);
	}
	o = vec4(grain(c, laid), 1.0);
}`;

export const renewable: Scene = {
	base: 's4.webp',
	textures: { uA: 's4-a.png', uB: 's4-b.png', uC: 's4-c.png' },
	frag,
	focus: [0.5, 0.7],
	focusTall: [0.5, 0.72],
	ink: { l: 0.74, c: 0.15, h: 72 },
	create(gl, prog) {
		const u = U(gl, prog);
		const r = rng(8127);
		let cover = 0.45;
		let wander = 0;
		let ground = 0;
		let soc = 0.55;
		let flow = 0;
		let sun = 0.6;
		let load = 0.5;
		let acc = 0;
		const suns = ring(48, 0.6);
		const loads = ring(48, 0.5);
		return warm({
			frame(t, dt) {
				// Cloud cover wanders; the panels' output follows it.
				wander += -0.35 * wander * dt + 0.3 * Math.sqrt(0.7 * dt) * gauss(r);
				cover = clamp(0.46 + 0.3 * Math.sin(t * 0.31) + wander, 0.04, 0.96);
				sun = 1 - 0.8 * cover;
				load = 0.5 + 0.17 * Math.sin(t * 0.47 + 1.1);
				const surplus = sun - load;
				ground += (clamp(surplus * 2.6, -1, 1) - ground) * (1 - Math.exp(-dt / 0.8));
				soc = clamp(soc + surplus * dt * 0.05, 0.14, 0.9);
				flow += dt * 0.42 * ground;
				gl.uniform1f(u('uCover'), cover);
				gl.uniform1f(u('uDrift'), t * 0.045);
				gl.uniform1f(u('uGround'), ground);
				gl.uniform1f(u('uFlow'), flow);
				gl.uniform1f(u('uSoc'), soc);
				acc += dt;
				if (acc >= 0.25) {
					acc = 0;
					suns.push(sun);
					loads.push(load);
				}
			},
			reading(lang) {
				const d = Math.round(Math.abs(sun - load) * 100);
				const into = sun >= load;
				return {
					title: lang === 'ko' ? '지붕의 태양과 건물의 수요, 그 차이를 메우는 땅' : 'Sun on the roofs, demand below, and the ground between them',
					rows:
						lang === 'ko'
							? [
									['지붕의 태양', `맑은 날의 ${Math.round(sun * 100)} %`],
									[into ? '땅으로 저장' : '땅에서 회수', `${d} %`]
								]
							: [
									['Sun on the roofs', `${Math.round(sun * 100)} % of clear sky`],
									[into ? 'Into the ground' : 'Back from the ground', `${d} %`]
								],
					chart: { kind: 'pair', a: suns.values.slice(), b: loads.values.slice() }
				};
			}
		});
	}
};
