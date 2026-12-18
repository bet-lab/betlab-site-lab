// The opening frame: a row of condensing units on a roof, the city behind. The sky is the film's
// own; the units take colour one after another along the row, each as deep as the heat it is
// rejecting now, and the air above the row wavers with that heat.
//
// `?open=a|b|c` on the page's address draws the frame another way instead (open-thermal.ts,
// open-plume.ts, open-load.ts); without it the frame is drawn as below. The address is read when the
// frame is built, so a link that leaves it off shows the frame as below again.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { U, clamp, rng, type Run, type Scene } from '../types.js';
import { load as byLoad } from './open-load.js';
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

/** The way of drawing the frame the address asks for (`?open=a|b|c`), or the frame as above. */
const way = () => {
	if (typeof location === 'undefined') return now;
	const v = new URLSearchParams(location.search).get('open');
	return v === 'a' ? thermal : v === 'b' ? plume : v === 'c' ? byLoad : now;
};

export const open: Scene = {
	stem: 'open',
	get more() {
		return way().more;
	},
	get frag() {
		return way().frag;
	},
	focus: [0.4, 0.74],
	upright: [0.03, 0, 0.5, 1],
	ink: { l: 0.62, c: 0.19, h: 30 },
	create(gl, prog, shown) {
		return way().create(gl, prog, shown);
	}
};
