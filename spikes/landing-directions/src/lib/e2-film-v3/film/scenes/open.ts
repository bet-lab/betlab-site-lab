// The opening frame: a row of condensing units on a roof, the city behind. The sky is the film's
// own; the units take colour one after another along the row, each as deep as the heat it is
// rejecting now, and the air above the row wavers with that heat.
//
// `?open=a|b|c` on the page's address draws the frame another way instead (open-thermal.ts,
// open-plume.ts, open-load.ts), `?open=f` as a window of its own photograph (open-f.ts); without it
// the frame is drawn as below. The address is read when the frame is built, so a link that leaves it
// off shows the frame as below again.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { U, clamp, rng, type Run, type Scene } from '../types.js';
import { LOAD_INK, load as byLoad } from './open-load.js';
import { openF } from './open-f.js';
import { plume } from './open-plume.js';
import { thermal } from './open-thermal.js';

const N = meta.open.units;
const B = [...meta.open.unit_runs.map((r) => r[0]), meta.open.unit_runs[N - 1][1]].map((v) => (v / 1920).toFixed(5)).join(', ');
const frag = `${HEAD}
uniform sampler2D uMore; // green: the air just above the row
uniform float uLoad[${N}];
const float EDGE[${N + 1}] = float[](${B});
uniform float uBloom;
// Where along the row a point is (0 … N, by the units' own boundaries, a soft seam between
// neighbours), and the load of the unit there.
float rowAt(vec2 p, out float load) {
	float x = wide(p).x, s = 0.0;
	for (int i = 0; i < ${N}; i++) if (x >= EDGE[i]) s = float(i) + clamp((x - EDGE[i]) / (EDGE[i + 1] - EDGE[i]), 0.0, 1.0);
	float t = clamp(s - 0.5, 0.0, ${N - 1}.0 - 0.001);
	int k = int(floor(t));
	load = mix(uLoad[k], uLoad[k + 1], smoothstep(0.3, 0.7, t - float(k)));
	return s;
}
// How far a unit has taken its colour as it comes along the row.
float bloomAt(float s) { return smoothstep(-0.04, 0.05, uBloom * 1.1 - s / ${N}.0); }
// Look b: the light round the row comes with each unit's colour, as strong as the unit runs — a unit
// still grey, or idling, gives little.
float haloGate(vec2 q) {
	float load;
	float s = rowAt(q, load);
	return bloomAt(s) * (0.3 + 0.66 * load) / 0.96;
}
void main() {
	vec2 p = photo();
	vec3 m = texture(uMore, p).rgb;
	// Heat haze over the row: the plate behind it is read a hair to the side.
	vec2 q = p;
	if (m.g > 0.01) {
		float n1 = vnoise(vec2(p.x * 90.0, p.y * 70.0 - uTime * 1.6));
		float n2 = vnoise(vec2(p.x * 41.0 + 7.0, p.y * 52.0 - uTime * 1.1));
		q += vec2(n1 - 0.5, (n2 - 0.5) * 0.6) * 0.0028 * m.g * uBloom;
	}
	vec3 d = texture(uData, q).rgb;
	vec3 c = plate(q, d.b);
	if (d.r > 0.003) {
		float load;
		float s = rowAt(p, load);
		float on = bloomAt(s);
		float amt = d.r * on * uRead;
		// A unit that idles keeps nearly its own grey; one that runs hard is deep red.
		c = stain(c, amt * (0.3 + 0.66 * load), load, 30.0, 0.19, 0.76, 0.1);
		c = grain(c, amt);
	}
	o = vec4(finish(under(c, p), p), 1.0);
}`;

const now = {
	frag,
	more: { uMore: 'e.png' } as Record<string, string>,
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
		const u = U(gl, prog);
		const r = rng(77031);
		// Each unit follows the building's load in its own time: some run hard while others idle.
		const ph = Array.from({ length: N }, () => [r() * 6.28, 0.5 + r() * 0.5, r() * 6.28]);
		const load = new Float32Array(N);
		let t0 = -1;
		return {
			frame(t, dt) {
				if (t0 < 0) t0 = t;
				for (let i = 0; i < N; i++) load[i] = clamp(0.55 + 0.4 * Math.sin(t * 0.42 * ph[i][1] + ph[i][0]) + 0.1 * Math.sin(t * 1.1 + ph[i][2]), 0.08, 1);
				gl.uniform1fv(u('uLoad[0]'), load);
				// The film runs bare for a beat, then the colour comes along the row. A frame held still
				// (motion reduced), or one already seen in colour, has it all.
				gl.uniform1f(u('uBloom'), dt === 0 || shown ? 1 : Math.min(1, Math.max(0, t - t0 - 0.9) / 2.6));
			},
			reading: () => ({ title: '', rows: [], chart: { kind: 'bars', bars: [], mark: 0 } })
		};
	}
};

type Way = {
	readonly frag: string;
	readonly more: Record<string, string>;
	/** A way with a photograph of its own says its stem, where its film sits, its crops and its colour. */
	readonly stem?: string;
	readonly film?: { box: readonly number[]; matte: number };
	readonly focus?: [number, number];
	readonly upright?: [number, number, number, number];
	readonly ink?: { l: number; c: number; h: number };
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean, again?: () => void): Run;
};
const INK = { l: 0.62, c: 0.19, h: 30 };
const FOCUS: [number, number] = [0.4, 0.74];
const UPRIGHT: [number, number, number, number] = [0.03, 0, 0.5, 1];
let seen: string | null = null;
let picked: Way = now;
/** The way of drawing the frame the address asks for (`?open=a|b|c`), or the frame as above. The
 *  address is read again only when it has changed. */
const way = (): Way => {
	if (typeof location === 'undefined') return now;
	const s = location.search;
	if (s !== seen) {
		seen = s;
		const v = new URLSearchParams(s).get('open');
		picked = v === 'a' ? thermal : v === 'b' ? plume : v === 'c' ? byLoad : v === 'f' ? openF : now;
	}
	return picked;
};

/** What each other way of drawing the frame shows, for those who cannot see it. */
export const openTrialAlt: Record<'a' | 'b' | 'c' | 'f', { en: string; ko: string }> = {
	a: {
		en: 'A row of condensing units on a rooftop above a city, seen as a thermal camera sees it: the coils and fans read warmest, the metal pipes cool, the overcast sky coldest, with a temperature scale in degrees Celsius.',
		ko: '도시 위 옥상에 늘어선 실외기들을 열화상 카메라로 본 모습. 코일과 팬이 가장 따뜻하고, 금속 배관은 차게, 흐린 하늘은 가장 차게 보인다. 옆에 섭씨 온도 눈금이 있다.'
	},
	b: {
		en: 'A row of condensing units on a rooftop above a city under an overcast sky. Thin warm-coloured lines trace the air leaving each fan: it pushes out, rises because it is warmer than the air around it, bends with the breeze and fades as it cools.',
		ko: '흐린 하늘 아래 도시 위 옥상에 늘어선 실외기들. 팬마다 나온 더운 공기의 길이 가는 선으로 그려진다 — 앞으로 밀려 나오다 주변보다 따뜻해 떠오르고, 바람에 휘며 식어 사라진다.'
	},
	c: {
		en: "A row of condensing units on a rooftop above a city under an overcast sky. They take one pale warm tint together, deepening as the building's cooling load rises through a summer day and fading at night, with the hour and the load beside them.",
		ko: '흐린 하늘 아래 도시 위 옥상에 늘어선 실외기들. 모두 함께 옅고 따뜻한 한 색으로 물들어, 여름 하루 동안 건물의 냉방 부하가 오르면 짙어지고 밤에는 옅어진다. 옆에 시각과 부하가 나온다.'
	},
	f: {
		en: 'Apartment towers at dawn under a pale peach sky, seen through a large window. Condensation fogs the bottom of the glass and the edge beside the frame, and drops run slowly down through it. A pale cool blue lies on the condensation only, deepest along the bottom edge and beside the frame where the glass is coldest, and fading out where the glass clears; beside it, the dew point, the glass temperature from its middle down to its bottom edge, and the heat leaving through the window.',
		ko: '큰 창 너머, 옅은 살구빛 새벽 하늘 아래 아파트들. 유리 아래쪽과 창틀 곁에 결로가 뿌옇게 앉았고, 그 사이로 물방울이 천천히 흘러내린다. 옅고 찬 푸른빛이 결로 위에만 얹혀, 유리가 가장 찬 아래 가장자리와 창틀 곁에서 가장 짙고 유리가 맑아지는 데서 사라진다. 옆에 이슬점, 유리 가운데에서 아래 끝까지의 표면 온도, 창으로 나가는 열이 나온다.'
	}
};

export const open: Scene = {
	get stem() {
		return way().stem ?? 'open';
	},
	get film() {
		return way().film;
	},
	get more() {
		return way().more;
	},
	get frag() {
		return way().frag;
	},
	get focus() {
		return way().focus ?? FOCUS;
	},
	get upright() {
		return way().upright ?? UPRIGHT;
	},
	// way c lays one pale tint on the units, and its reading and light take that colour too
	get ink() {
		return way().ink ?? (way() === byLoad ? LOAD_INK : INK);
	},
	create(gl, prog, shown, again) {
		return way().create(gl, prog, shown, again);
	}
};
