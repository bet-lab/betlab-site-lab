// AI-driven forecasting and control: seven blocks of one neighbourhood, linked roof to roof. Each
// block's front carries, as depth of one blue, the load forecast for it; the links are the forecast
// being passed on. When the forecast is renewed it leaves the nearest block and spreads from block
// to block: a link lights along its whole length, then the block it reaches settles to its new
// depth. The panel draws the neighbourhood's load up to now and the forecast ahead with its spread.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { U, clamp, gauss, ring, rng, warm, type Scene } from '../types.js';
import { aiBlinds, blindsAsked } from './ai-blinds.js';
import { aiLight, lightAsked } from './ai-light.js';
import { aiMesh, meshAsked } from './ai-mesh.js';
import { aiTape, tapeAsked } from './ai-tape.js';
import { transfer, wayOf, type Way } from './ai-transfer.js';

const M = meta.ai;
const N = M.nodes.length;
const E = M.edges.length;
const AHEAD = 4;
const SPAN = 8;
const THETA = 0.45;
const SIGMA = 0.085;
/** A renewed forecast leaves the hub this often (seconds) and takes this long to cross the net. */
const EVERY = 7;
const CROSS = 3.2;

const vec2s = (v: readonly (readonly number[])[]) => v.map((p) => `vec2(${p[0].toFixed(4)}, ${p[1].toFixed(4)})`).join(', ');
const frag = `${HEAD}
uniform sampler2D uMore; // red: which block (nearest), green: its roof, blue: the whole block
uniform float uDepth[${N}];
uniform float uLink[${E}];
const vec2 NODE[${N}] = vec2[](${vec2s(M.nodes)});
const ivec2 EDGE[${E}] = ivec2[](${M.edges.map((e) => `ivec2(${e[0]}, ${e[1]})`).join(', ')});
const float WHEN[${N}] = float[](${M.tnode.map((v) => v.toFixed(4)).join(', ')});
const float NEAR[${N}] = float[](${M.base.map((v) => v.toFixed(4)).join(', ')});
float seg(vec2 p, vec2 a, vec2 b, out float h) {
	vec2 pa = (p - a) * vec2(1.7778, 1.0), ba = (b - a) * vec2(1.7778, 1.0);
	h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
	return length(pa - ba * h);
}
// Its colour comes with the line alone (glsl.ts).
float haloGate(vec2 q) { return 1.0; }
void main() {
	vec2 p = photo();
	vec2 w = wide(p);
	vec3 d = texture(uData, p).rgb;
	vec3 m = texture(uMore, p).rgb;
	vec3 c = plate(p, d.b);
	int id = int(texelFetch(uMore, ivec2(p * vec2(textureSize(uMore, 0))), 0).r * 16.0 + 0.5) - 1;
	float amt = 0.0;
	if (d.r > 0.003 && id >= 0) {
		amt = d.r * come(d.g);
		// A block with little load ahead keeps nearly its own grey; one with much is deep blue.
		c = stain(c, amt * (0.18 + 0.62 * uDepth[id]), uDepth[id], 252.0, 0.145, 0.82, 0.14);
		c += brink(d.g) * d.r * vec3(0.05, 0.09, 0.18);
	}
	// The links: a line from roof to roof, hidden where a nearer block stands in front of it.
	float px = 1.0 / (uRes.y * uCrop.w);
	vec3 ink = lch(0.9, 0.09, 246.0);
	float lines = 0.0, glow = 0.0;
	for (int i = 0; i < ${E}; i++) {
		ivec2 e = EDGE[i];
		float h;
		float dist = seg(w, NODE[e.x], NODE[e.y], h) * uMap.w;
		if (dist > px * 16.0) continue;
		bool behind = id >= 0 && id != e.x && id != e.y && NEAR[id] > max(NEAR[e.x], NEAR[e.y]);
		if (behind) continue;
		// It is drawn from the block the colour reaches first.
		float t0 = min(WHEN[e.x], WHEN[e.y]), t1 = max(WHEN[e.x], WHEN[e.y]);
		float along = WHEN[e.x] <= WHEN[e.y] ? h : 1.0 - h;
		float drawn = smoothstep(-0.02, 0.02, (lineAt() - t0) / max(t1 - t0, 0.02) - along);
		float on = drawn * (0.42 + 0.58 * uLink[i]);
		lines = max(lines, (1.0 - smoothstep(px * 1.3, px * 2.6, dist)) * on);
		glow = max(glow, exp(-dist * dist / (px * px * 70.0)) * on * (0.3 + 0.7 * uLink[i]));
	}
	for (int i = 0; i < ${N}; i++) {
		float r = length((w - NODE[i]) * vec2(1.7778, 1.0)) * uMap.w;
		float on = come(WHEN[i] - 0.03);
		lines = max(lines, (1.0 - smoothstep(px * 4.6, px * 5.8, r)) * on);
		glow = max(glow, exp(-r * r / (px * px * 260.0)) * on * 0.6);
	}
	c = mix(c, ink, clamp(lines * 0.95 + glow * 0.42, 0.0, 1.0));
	o = vec4(finish(grain(under(c, p), max(amt, glow)), p), 1.0);
}`;

const now: Scene = {
	stem: 'ai',
	more: { uMore: 'e.png' },
	frag,
	focus: [0.52, 0.6],
	upright: [0.5, 0, 0.5, 1],
	ink: { l: 0.66, c: 0.15, h: 252 },
	create(gl, prog) {
		const u = U(gl, prog);
		const r = rng(40721);
		// The blocks share the day's shape, each a little early or late and with its own small swings.
		const ph = Array.from({ length: N }, () => [3.6 * (r() - 0.5), r() * 6.28, 0.9 + 0.2 * r()]);
		// What a model can know (the daily shape) and what it cannot (the weather's noise, shared by all).
		const shape = (i: number, t: number) => 0.52 + 0.28 * Math.sin(0.4 * t + ph[i][0]) + 0.09 * ph[i][2] * Math.sin(1.07 * t + ph[i][1]);
		let noise = 0;
		const forecast = (i: number, t: number, h: number) => clamp(shape(i, t + h) + noise * Math.exp(-THETA * h));
		const total = (t: number, h: number) => {
			let s = 0;
			for (let i = 0; i < N; i++) s += forecast(i, t, h);
			return s / N;
		};
		const past = ring(48, 0.5);
		const made: { due: number; value: number }[] = [];
		const errs = ring(40, 0);
		let acc = 0;
		let now = 0.5;
		let time = 0;
		// What each block shows is the forecast it last received; it eases to a renewed one when the
		// renewal reaches it along the links.
		const held = new Float32Array(N).fill(0.5);
		const shown = new Float32Array(N).fill(0.5);
		const link = new Float32Array(E);
		const reach = M.tnode.map((v) => (v - 0.06) / 0.7);
		let round = -1;
		const got = new Uint8Array(N);

		return warm({
			frame(t, dt) {
				time = t;
				noise += -THETA * noise * dt + SIGMA * Math.sqrt(2 * THETA * dt) * gauss(r);
				const k = Math.floor(t / EVERY);
				if (k !== round) {
					round = k;
					got.fill(0);
				}
				const since = t - k * EVERY;
				for (let i = 0; i < N; i++) {
					if (!got[i] && since >= reach[i] * CROSS) {
						got[i] = 1;
						held[i] = clamp((forecast(i, t, AHEAD) - 0.28) / 0.52, 0.06, 1);
					}
					shown[i] += (held[i] - shown[i]) * (1 - Math.exp(-dt / 0.7));
				}
				for (let e = 0; e < E; e++) {
					const [a, b] = M.edges[e];
					const t0 = Math.min(reach[a], reach[b]) * CROSS;
					const t1 = Math.max(reach[a], reach[b]) * CROSS;
					// Lit along its whole length while the renewal crosses it, then it fades.
					const want = since >= t0 && since <= t1 + 0.25 ? 1 : 0;
					link[e] += (want - link[e]) * (1 - Math.exp(-dt / (want ? 0.28 : 1.5)));
				}
				gl.uniform1fv(u('uDepth[0]'), shown);
				gl.uniform1fv(u('uLink[0]'), link);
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
					title: lang === 'ko' ? '일곱 동의 부하: 지금까지의 값과 예측' : 'Load of the seven blocks, up to now and forecast',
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

// Three other ways of drawing this frame, as transfer learning, for comparison (?ai=a|b|c; the links
// of the site do not carry it on). Without it the frame is the one above, and none of them is made.
// The address is read when the frame is built (FilmScene builds it again when the address asks for
// another way).
const ways: Partial<Record<Way, Pick<Scene, 'frag' | 'create'>>> = {};
const wayFor = (w: Way) => (ways[w] ??= transfer(w));
const drawn: Scene = {
	...now,
	get frag() {
		const w = wayOf();
		return w ? wayFor(w).frag : now.frag;
	},
	create(gl, prog, shown, again) {
		const w = wayOf();
		return w ? wayFor(w).create(gl, prog, shown, again) : now.create(gl, prog, shown, again);
	}
};
// (told by the scroll on the landing, ?by=scroll&ai=c, &ai=d, &ai=e and &ai=f are frames of their own: ai-blinds.ts, ai-tape.ts,
// ai-light.ts, ai-mesh.ts. The address is read at every look)
export const ai: Scene = new Proxy(drawn, { get: (target, key) => Reflect.get(tapeAsked() ? aiTape(target) : lightAsked() ? aiLight(target) : meshAsked() ? aiMesh(target) : blindsAsked() ? aiBlinds(target) : target, key) });
export { aiTrialAlt } from './ai-transfer.js';
