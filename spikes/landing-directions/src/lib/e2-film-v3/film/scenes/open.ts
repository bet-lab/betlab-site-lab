// The opening frame: a row of condensing units on a roof, the city behind. The sky is the film's
// own; the units take colour one after another along the row, each as deep as the heat it is
// rejecting now, and the air above the row wavers with that heat.
//
// `?open=a|b|c` on the page's address draws the frame another way instead (open-thermal.ts,
// open-plume.ts, open-load.ts), and `?open=d|e|f` as a scene of its own photograph (open-d.ts snow
// melted off roofs, open-e.ts sunlight on walls, open-f.ts condensation on a window); without it the
// frame is drawn as below. The address is read when the
// frame is built, so a link that leaves it off shows the frame as below again.
import { media } from '../../context.js';
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { UPRIGHT as HELD_UPRIGHT } from '../upright.js';
import { U, clamp, rng, type Run, type Scene } from '../types.js';
import { LOAD_INK, load as byLoad } from './open-load.js';
import { sunlit, sunlitAlt } from './open-e.js';
import { plume } from './open-plume.js';
import { thermal } from './open-thermal.js';
import { openD, openDAlt } from './open-d.js';
import { openF } from './open-f.js';
import { openG, openGAlt } from './open-g.js';
import { openG2, openG2Alt } from './open-g2.js';
import { openG3, openG3Alt } from './open-g3.js';
import { openG3b, openG3bAlt } from './open-g3b.js';
import { openG3c, openG3cAlt } from './open-g3c.js';
import { openG5, openG5Alt } from './open-g5.js';
import { openG6, openG6Alt } from './open-g6.js';
import { openG7, openG7Alt } from './open-g7.js';
import { openG8, openG8Alt } from './open-g8.js';
import { openG9, openG9Alt } from './open-g9.js';
import { openG10, openG10Alt, openG10PhotoAlt, openG10StillAlt } from './open-g10.js';
import { openG12, openG12Alt } from './open-g12.js';
import { openG4, openG4Alt } from './open-g4.js';
import { openH, openHAlt } from './open-h.js';
import { openI, openIAlt } from './open-i.js';
import { openJ, openJAlt } from './open-j.js';
import { openJ2, openJ2Alt } from './open-j2.js';
import { openJ3, openJ3Alt } from './open-j3.js';
import { openJ4, openJ4Alt, openJ4StillAlt } from './open-j4.js';
import { openJ3B, openJ3BAlt } from './open-j3b.js';
import { openJ4B, openJ4BAlt, openJ4BStillAlt } from './open-j4b.js';
import { openJ4C, openJ4CAlt, openJ4CStillAlt } from './open-j4c.js';
import { openJ4D, openJ4DAlt, openJ4DStillAlt } from './open-j4d.js';
import { openJ4E, openJ4EAlt, openJ4EStillAlt } from './open-j4e.js';
import { openJ5A, openJ5AAlt, openJ5AStillAlt } from './open-j5a.js';
import { openJ5B, openJ5BAlt, openJ5BStillAlt } from './open-j5b.js';
import { openJ5C, openJ5CAlt, openJ5CStillAlt } from './open-j5c.js';
import { openJ5D, openJ5DAlt, openJ5DStillAlt } from './open-j5d.js';
import { openJ6B, openJ6BAlt, openJ6BStillAlt } from './open-j6b.js';
import { openJ6C, openJ6CAlt, openJ6CStillAlt } from './open-j6c.js';
import { openJ6D, openJ6DAlt, openJ6DStillAlt } from './open-j6d.js';
import { openJ6PhotoAlt } from './open-j6-alt.js';
import { openJ4F, openJ4FAlt, openJ4FStillAlt } from './open-j4f.js';
import { openK, openKAlt } from './open-k.js';
import { openL, openLAlt } from './open-l.js';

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
	/** A way with a photograph of its own: its files' stem, framing, colour and film. */
	readonly own?: Pick<Scene, 'stem' | 'focus' | 'upright' | 'uprightFocus' | 'ink' | 'roams' | 'film' | 'shade' | 'base' | 'veil'>;
};
const INK = { l: 0.62, c: 0.19, h: 30 };
const FOCUS: [number, number] = [0.4, 0.74];
const UPRIGHT: [number, number, number, number] = [0.03, 0, 0.5, 1];
/** The other ways of drawing the frame, by the address's letter. */
const WAYS: Record<string, Way> = {
	a: thermal,
	b: plume,
	c: byLoad,
	d: openD,
	e: sunlit,
	f: openF,
	g: openG,
	g2: openG2,
	g3: openG3,
	g3b: openG3b,
	g3c: openG3c,
	g5: openG5,
	g6: openG6,
	g7: openG7,
	g8: openG8,
	g9: openG9,
	g10: openG10,
	g12: openG12,
	g4: openG4,
	h: openH,
	i: openI,
	j: openJ,
	j2: openJ2,
	j3: openJ3,
	j4: openJ4,
	j3b: openJ3B,
	j4b: openJ4B,
	j4c: openJ4C,
	j4d: openJ4D,
	j4e: openJ4E,
	j4f: openJ4F,
	j5a: openJ5A,
	j5b: openJ5B,
	j5c: openJ5C,
	j5d: openJ5D,
	j6b: openJ6B,
	j6c: openJ6C,
	j6d: openJ6D,
	k: openK,
	l: openL
};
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
		picked = v !== null && Object.hasOwn(WAYS, v) ? WAYS[v] : now;
	}
	return picked;
};

/** The ways with a photograph of their own, by the address's letter. */
const OWN_WAYS: Record<string, Way> = Object.fromEntries(Object.entries(WAYS).filter(([, w]) => w.own));

/** Whether the way `v` stands on a photograph (and so a still) of its own. */
export const openOwnStill = (v: string) => Object.hasOwn(OWN_WAYS, v);
/** Lines the page runs as it is read, right after the frame's two pictures. The page is written out
 *  ahead of time, without the address, and keeps the pictures it finds when it starts to run: a way
 *  with a photograph of its own (`own`) puts its stem in their place there, before the frame is drawn,
 *  so the frame does not show the row of units first; with it goes the point of that photograph that is
 *  kept in view, so that it is not seen to move aside when the frame begins to run; and where the way
 *  has them, a few pixels of the photograph go behind the pictures (`veil`), so its colours stand there
 *  with the words. */
export const openEarly = () => {
	const to = Object.fromEntries(Object.entries(OWN_WAYS).map(([k, w]) => [k, [media(w.own?.stem ?? 'open'), w.own?.veil?.wide ?? '', w.own?.veil?.tall ?? '', ...[...(w.own?.focus ?? FOCUS), ...(w.own?.uprightFocus ?? [0.5, 0.5])].map((v) => `${v * 100}%`)]]));
	return `<script>(function(){var t=${JSON.stringify(to)}[new URLSearchParams(location.search).get('open')],f=${JSON.stringify(media('open'))},n=document.currentScript.parentNode,s=t&&n.querySelectorAll('img'),u=matchMedia('${HELD_UPRIGHT}').matches,v=t&&t[u?2:1];if(v)n.style.backgroundImage='url('+v+')';if(t){n.style.setProperty('--fx',t[u?5:3]);n.style.setProperty('--fy',t[u?6:4])}for(var i=0;s&&i<s.length;i++){var a=s[i].getAttribute('src');if(a&&a.indexOf(f)===0)s[i].setAttribute('src',t[0]+a.slice(f.length))}})()</script>`;
};

/** A version whose still shows less than its canvas draws is described, for the still, as it shows. */
export const openTrialStillAlt: Record<string, { en: string; ko: string }> = {
	j4: openJ4StillAlt,
	j4b: openJ4BStillAlt,
	j4c: openJ4CStillAlt,
	j4d: openJ4DStillAlt,
	j4e: openJ4EStillAlt,
	j4f: openJ4FStillAlt,
	g9: openG7Alt,
	g10: openG10StillAlt,
	g12: openG12Alt.still,
	j5a: openJ5AStillAlt,
	j5b: openJ5BStillAlt,
	j5c: openJ5CStillAlt,
	j5d: openJ5DStillAlt,
	j6b: openJ6BStillAlt,
	j6c: openJ6CStillAlt,
	j6d: openJ6DStillAlt
};

/** A version whose photograph, before its canvas draws, shows less than its still does. */
export const openTrialPhotoAlt: Record<string, { en: string; ko: string }> = { g10: openG10PhotoAlt, g12: openG10PhotoAlt, j6b: openJ6PhotoAlt, j6c: openJ6PhotoAlt, j6d: openJ6PhotoAlt };

/** What each other way of drawing the frame shows, for those who cannot see it. */
export const openTrialAlt: Record<
	| 'a'
	| 'b'
	| 'c'
	| 'd'
	| 'e'
	| 'f'
	| 'g'
	| 'g2'
	| 'g3'
	| 'g3b'
	| 'g3c'
	| 'g5'
	| 'g6'
	| 'g7'
	| 'g8'
	| 'g9'
	| 'g10'
	| 'g12'
	| 'g4'
	| 'h'
	| 'i'
	| 'j'
	| 'j2'
	| 'j3'
	| 'j4'
	| 'j3b'
	| 'j4b'
	| 'j4c'
	| 'j4d'
	| 'j4e'
	| 'j4f'
	| 'j5a'
	| 'j5b'
	| 'j5c'
	| 'j5d'
	| 'j6b'
	| 'j6c'
	| 'j6d'
	| 'k'
	| 'l',
	{ en: string; ko: string }
> = {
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
	d: openDAlt,
	e: sunlitAlt,
	f: {
		en: 'Apartment towers at dawn under a pale peach sky, seen through a large window. Condensation fogs the bottom of the glass and the edge beside the frame, and drops run slowly down through it. A pale cool blue lies on the condensation only, deepest along the bottom edge and beside the frame where the glass is coldest, and fading out where the glass clears; beside it, the dew point, the glass temperature from its middle down to its bottom edge, and the heat leaving through the window.',
		ko: '큰 창 너머, 옅은 살구빛 새벽 하늘 아래 아파트들. 유리 아래쪽과 창틀 곁에 결로가 뿌옇게 앉았고, 그 사이로 물방울이 천천히 흘러내린다. 옅고 찬 푸른빛이 결로 위에만 얹혀, 유리가 가장 찬 아래 가장자리와 창틀 곁에서 가장 짙고 유리가 맑아지는 데서 사라진다. 옆에 이슬점, 유리 가운데에서 아래 끝까지의 표면 온도, 창으로 나가는 열이 나온다.'
	},
	g: openGAlt,
	g2: openG2Alt,
	g3: openG3Alt,
	g3b: openG3bAlt,
	g3c: openG3cAlt,
	g5: openG5Alt,
	g6: openG6Alt,
	g7: openG7Alt,
	g8: openG8Alt,
	g9: openG9Alt,
	g10: openG10Alt,
	g12: openG12Alt.year,
	g4: openG4Alt,
	h: openHAlt,
	i: openIAlt,
	j: openJAlt,
	j2: openJ2Alt,
	j3: openJ3Alt,
	j4: openJ4Alt,
	j3b: openJ3BAlt,
	j4b: openJ4BAlt,
	j4c: openJ4CAlt,
	j4d: openJ4DAlt,
	j4e: openJ4EAlt,
	j4f: openJ4FAlt,
	j5a: openJ5AAlt,
	j5b: openJ5BAlt,
	j5c: openJ5CAlt,
	j5d: openJ5DAlt,
	j6b: openJ6BAlt,
	j6c: openJ6CAlt,
	j6d: openJ6DAlt,
	k: openKAlt,
	l: openLAlt
};

export const open: Scene = {
	// a way with a photograph of its own (`own`) brings its files, framing, colour and film
	get stem() {
		return way().own?.stem ?? 'open';
	},
	get more() {
		return way().more;
	},
	get frag() {
		return way().frag;
	},
	get focus() {
		return way().own?.focus ?? FOCUS;
	},
	get upright() {
		return way().own?.upright ?? UPRIGHT;
	},
	get uprightFocus() {
		return way().own?.uprightFocus;
	},
	// way c lays one pale tint on the units, and its reading and light take that colour too
	get ink() {
		return way().own?.ink ?? (way() === byLoad ? LOAD_INK : INK);
	},
	get roams() {
		return way().own?.roams;
	},
	get film() {
		return way().own?.film;
	},
	get shade() {
		return way().own?.shade;
	},
	get base() {
		return way().own?.base;
	},
	get veil() {
		return way().own?.veil;
	},
	create(gl, prog, shown, again) {
		return way().create(gl, prog, shown, again);
	}
};
