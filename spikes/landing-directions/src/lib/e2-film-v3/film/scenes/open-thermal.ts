// The opening frame as a thermal camera sees it (`?open=a`): what each surface gives off, on one
// scale, with the scale at the side. The units' coils, fans and compressors are the warmest things on
// the roof; the casing warms toward its top; the slab shows its stains and patches, and cools toward
// the far parapet, where it is seen edge-on and gives back more of the cold sky; the metal-jacketed
// lines and the rail give back the sky; the sky is the cloud base, warmer toward the horizon and
// under darker cloud, and moves with the film. The camera comes on by sweeping down the frame. The
// temperatures are those of a summer afternoon under overcast with the plant running (see
// open-ir-v2.png in MEDIA.md); the picture's own edges are drawn into it, as such cameras do.
import { HEAD } from '../glsl.js';
import { U, type Run } from '../types.js';
import { canvasSize, canvasTexture, own, real } from './open-own.js';

const LO = 13;
const HI = 43;
/** The scale, low to high, in OKLCH (where, L, C, hue): a restrained iron scale — dark slate through
 *  plum and dusty rose to amber and cream — whose lightness rises all the way, so it reads as
 *  temperature in grey too. */
const STOPS: [number, number, number, number][] = [
	[0, 0.17, 0.035, 275],
	[0.2, 0.28, 0.07, 290],
	[0.42, 0.42, 0.095, 320],
	[0.62, 0.57, 0.11, 12],
	[0.8, 0.72, 0.11, 48],
	[0.92, 0.85, 0.08, 78],
	[1, 0.96, 0.03, 95]
];
let LAB: number[][] = [];
/** The stops in OKLab, worked out the first time this way of drawing is asked for. */
const labStops = () => (LAB.length ? LAB : (LAB = STOPS.map(([x, L, C, h]) => [x, L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)])));

/** OKLab to an sRGB colour for the canvas. */
const srgb = (L: number, a: number, b: number) => {
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	const lin = [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	];
	const g = lin.map((c) => {
		c = Math.min(1, Math.max(0, c));
		return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
	});
	return `rgb(${g[0]} ${g[1]} ${g[2]})`;
};
/** The scale's colour at x (0..1), for the canvas. */
const at = (x: number) => {
	const lab = labStops();
	let i = 1;
	while (i < lab.length - 1 && x > lab[i][0]) i++;
	const [x0, L0, a0, b0] = lab[i - 1];
	const [x1, L1, a1, b1] = lab[i];
	const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
	return srgb(L0 + (L1 - L0) * t, a0 + (a1 - a0) * t, b0 + (b1 - b0) * t);
};

let shader = '';
/** The frame's shader, made the first time this way of drawing is asked for. */
const frag = () => {
	if (shader) return shader;
	const lab = labStops();
	return (shader = `${HEAD}
uniform sampler2D uIR;   // apparent temperature on the wide photograph (red), the sky (green), edges kept (blue)
uniform sampler2D uHud;  // the scale, drawn on a canvas
uniform vec4 uHudBox;    // where the scale stands on the canvas, in its pixels from the top left
uniform float uScan;     // how far down the frame the camera's picture has come (0 … 1)
const float LO = ${LO.toFixed(1)}, HI = ${HI.toFixed(1)};
const vec4 STOP[${lab.length}] = vec4[](${lab.map((s) => `vec4(${s.map((v) => v.toFixed(4)).join(', ')})`).join(', ')});
// The scale: interpolated in OKLab, so its steps are even to the eye.
vec3 scaleAt(float x) {
	vec3 c = STOP[0].yzw;
	for (int i = 1; i < ${lab.length}; i++) c = mix(c, STOP[i].yzw, clamp((x - STOP[i - 1].x) / (STOP[i].x - STOP[i - 1].x), 0.0, 1.0));
	return toSrgb(clamp(labToLin(c), 0.0, 1.0));
}
float haloGate(vec2 q) { return 0.0; }
// The picture as the eye sees it, the thing in front included.
float seen(vec2 q) { vec4 f = texture(uFront, q - uPar); return lum(mix(texture(uBase, q).rgb, f.rgb, f.a)); }
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 film = plate(p, d.b);
	vec3 c = under(film, p);
	vec3 ir = texture(uIR, wide(p)).rgb;
	float T = 5.0 + 50.0 * ir.r;
	// The sky's cloud moves with the film: darker (lower, thicker) cloud is warmer.
	T -= 22.0 * (lum(film) - lum(texture(uBase, p).rgb)) * ir.g;
	// The sensor's own noise, new at each of its frames (nine a second), on its own coarse grid.
	vec2 cell = floor(gl_FragCoord.xy / max(1.0, uRes.x / 720.0));
	T += (hash(cell + vec2(floor(uTime * 9.0) * 17.0, 3.0)) - 0.5) * 0.24;
	vec3 th = scaleAt(clamp((T - LO) / (HI - LO), 0.0, 1.0));
	// The edges of the picture the eye sees, laid into the heat.
	vec2 px = 1.4 / vec2(textureSize(uBase, 0));
	float e = seen(p) - 0.25 * (seen(p + vec2(px.x, 0.0)) + seen(p - vec2(px.x, 0.0)) + seen(p + vec2(0.0, px.y)) + seen(p - vec2(0.0, px.y)));
	th = clamp(th + e * 0.9 * ir.b, 0.0, 1.0);
	// The camera's picture comes down the frame; a faint line where it is arriving.
	float s = 1.0 - gl_FragCoord.y / uRes.y;
	float edge = 1.5 / uRes.y;
	float on = 1.0 - smoothstep(uScan - edge, uScan + edge, s);
	c = mix(c, th, on);
	float k = (s - uScan) * uRes.y / 1.6;
	float line = exp(-k * k) * step(0.0, uScan) * step(uScan, 1.0);
	c = mix(c, vec3(1.0), 0.3 * line);
	// The scale.
	vec2 q = (vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - uHudBox.xy) / uHudBox.zw;
	if (all(greaterThanEqual(q, vec2(0.0))) && all(lessThanEqual(q, vec2(1.0)))) {
		vec4 h = texture(uHud, q) * smoothstep(0.85, 1.0, uScan);
		c = c * (1.0 - h.a) + h.rgb;
	}
	o = vec4(finish(c, p), 1.0);
}`);
};

/** The scale as a thermal camera shows it: the colours from high to low, a few marks, the unit. */
function scale(c: CanvasRenderingContext2D, w: number, h: number, r: number, font: string) {
	const bar = 10 * r;
	const top = 24 * r;
	const low = h - 7 * r;
	const x = w - bar;
	const tk = Math.max(1, r);
	const g = c.createLinearGradient(0, top, 0, low);
	for (let i = 0; i <= 24; i++) g.addColorStop(i / 24, at(1 - i / 24));
	c.fillStyle = g;
	c.fillRect(x, top, bar, low - top);
	c.strokeStyle = 'rgb(255 255 255 / 0.35)';
	c.lineWidth = tk;
	c.strokeRect(x + tk / 2, top + tk / 2, bar - tk, low - top - tk);
	c.fillStyle = 'rgb(255 255 255 / 0.88)';
	c.font = `500 ${12 * r}px ${font}`;
	// a dark edge round the figures, so they read over the warm roof as well as the sky
	c.strokeStyle = 'rgb(16 12 28 / 0.5)';
	c.lineWidth = 3 * r;
	c.lineJoin = 'round';
	c.textAlign = 'right';
	c.textBaseline = 'middle';
	for (const v of [40, 30, 20]) {
		const y = low - ((v - LO) / (HI - LO)) * (low - top);
		c.fillRect(x - 5 * r, y - tk / 2, 4 * r, tk);
		c.strokeText(String(v), x - 9 * r, y);
		c.fillText(String(v), x - 9 * r, y);
	}
	c.textBaseline = 'alphabetic';
	c.strokeText('°C', w, 13 * r);
	c.fillText('°C', w, 13 * r);
}


export const thermal = {
	get frag() {
		return frag();
	},
	get more(): Record<string, string> {
		return { uIR: own('open-ir-v2.png') };
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean, again?: () => void): Run {
		const u = U(gl, prog);
		const live = real(gl);
		const hud = live ? canvasTexture(gl, prog, 9, 'uHud') : null;
		let painted = '';
		let fontsIn = false;
		// the scale's figures are set again once the page's type has come (a frame held still asks for one more)
		if (live)
			void document.fonts?.ready.then(() => {
				fontsIn = true;
				again?.();
			});
		let t0 = -1;
		return {
			frame(t, dt) {
				if (t0 < 0) t0 = t;
				// The camera comes on a beat after the frame is first seen, and sweeps down it in 1.4 s.
				gl.uniform1f(u('uScan'), dt === 0 || shown ? 1.2 : (t - t0 - 0.7) / 1.4);
				if (!hud) return;
				const { w, h, ratio, cssW, cssH } = canvasSize(gl);
				const key = `${w}x${h}:${fontsIn}`;
				if (key !== painted) {
					painted = key;
					// The scale stands at the right edge of the page's column, low enough that the page's
					// darkening at the head of the frame hardly reaches it (so its colours read as the
					// units' do), and keeps to a size that reads.
					const gut = cssW <= 900 ? 20 : Math.min(96, Math.max(40, cssW * 0.0417));
					const bh = cssW <= 900 ? 150 : Math.min(220, Math.max(150, cssH * 0.24));
					const bw = 52;
					const x0 = cssW - gut - bw;
					const y0 = cssW <= 900 ? Math.max(70, cssH * 0.3) : Math.max(150, cssH * 0.42);
					const font = getComputedStyle(gl.canvas as HTMLCanvasElement).getPropertyValue('--mono').trim() || 'ui-monospace, monospace';
					hud.paint(bw * ratio, bh * ratio, (c) => scale(c, bw * ratio, bh * ratio, ratio, font));
					gl.uniform4f(u('uHudBox'), x0 * ratio, y0 * ratio, bw * ratio, bh * ratio);
				}
			},
			reading: () => ({ title: '', rows: [], chart: { kind: 'bars', bars: [], mark: 0 } }),
			dispose() {
				hud?.dispose();
			}
		};
	}
};
