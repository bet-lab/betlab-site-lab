// The opening frame as a thermal camera sees it (`?open=a`): every surface in its own temperature on
// one calibrated scale, with the scale at the side. The units' coils, fans and compressors are the
// warmest things on the roof; the metal-jacketed lines and the rail give back the cold sky; the sky
// is the cloud base, read off the film as it moves. The camera comes on by sweeping down the frame.
// The temperatures are those of a summer afternoon under overcast with the plant running (see
// open-ir.png's notes in MEDIA.md); the picture's own edges are drawn into it, as such cameras do.
import { HEAD } from '../glsl.js';
import { U, type Run } from '../types.js';
import { canvasSize, canvasTexture, own, real } from './open-own.js';

const LO = 10;
const HI = 50;
/** The ironbow scale, low to high: what a thermal camera's colours are known by. */
const STOPS: [number, number, number, number][] = [
	[0, 0, 0, 0],
	[0.1, 0.07, 0, 0.3],
	[0.25, 0.33, 0, 0.55],
	[0.4, 0.6, 0.05, 0.55],
	[0.55, 0.85, 0.2, 0.25],
	[0.7, 0.97, 0.45, 0.05],
	[0.85, 1, 0.75, 0.1],
	[0.95, 1, 0.93, 0.55],
	[1, 1, 1, 1]
];
const glslStops = STOPS.map(([x, r, g, b]) => `vec4(${x.toFixed(2)}, ${r.toFixed(2)}, ${g.toFixed(2)}, ${b.toFixed(2)})`).join(', ');

const frag = `${HEAD}
uniform sampler2D uIR;   // the surfaces' temperatures, on the wide photograph (red), the sky (green), edges kept (blue)
uniform sampler2D uHud;  // the scale, drawn on a canvas
uniform vec4 uHudBox;    // where the scale stands on the canvas, in its pixels from the top left
uniform float uScan;     // how far down the frame the camera's picture has come (0 … 1)
const float LO = ${LO.toFixed(1)}, HI = ${HI.toFixed(1)};
const vec4 STOP[${STOPS.length}] = vec4[](${glslStops});
vec3 ironbow(float x) {
	vec3 c = STOP[0].yzw;
	for (int i = 1; i < ${STOPS.length}; i++) c = mix(c, STOP[i].yzw, clamp((x - STOP[i - 1].x) / (STOP[i].x - STOP[i - 1].x), 0.0, 1.0));
	return c;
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
	// The sky is the cloud base: a darker (lower, thicker) cloud is the warmer.
	T = mix(T, mix(23.0, 13.5, smoothstep(0.22, 0.64, lum(film))), ir.g);
	// The sensor's own noise, new at each of its frames (nine a second), on its own coarse grid.
	vec2 cell = floor(gl_FragCoord.xy / max(1.0, uRes.x / 720.0));
	T += (hash(cell + vec2(floor(uTime * 9.0) * 17.0, 3.0)) - 0.5) * 0.24;
	vec3 th = ironbow(clamp((T - LO) / (HI - LO), 0.0, 1.0));
	// The edges of the picture the eye sees, laid into the heat.
	vec2 px = 1.4 / vec2(textureSize(uBase, 0));
	float e = seen(p) - 0.25 * (seen(p + vec2(px.x, 0.0)) + seen(p - vec2(px.x, 0.0)) + seen(p + vec2(0.0, px.y)) + seen(p - vec2(0.0, px.y)));
	th = clamp(th + e * 1.1 * ir.b, 0.0, 1.0);
	// The camera's picture comes down the frame; a thin bright line where it is arriving.
	float s = 1.0 - gl_FragCoord.y / uRes.y;
	float edge = 1.5 / uRes.y;
	float on = 1.0 - smoothstep(uScan - edge, uScan + edge, s);
	c = mix(c, th, on);
	float line = exp(-pow((s - uScan) * uRes.y / 1.6, 2.0)) * step(0.0, uScan) * step(uScan, 1.0);
	c = mix(c, vec3(1.0), 0.55 * line);
	// The scale.
	vec2 at = (vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - uHudBox.xy) / uHudBox.zw;
	if (all(greaterThanEqual(at, vec2(0.0))) && all(lessThanEqual(at, vec2(1.0)))) {
		vec4 h = texture(uHud, at) * smoothstep(0.85, 1.0, uScan);
		c = c * (1.0 - h.a) + h.rgb;
	}
	o = vec4(finish(c, p), 1.0);
}`;

/** The scale as a thermal camera shows it: the colours from high to low, a few marks, the unit. */
function scale(c: CanvasRenderingContext2D, w: number, h: number, r: number, font: string) {
	const bar = 12 * r;
	const top = 24 * r;
	const low = h - 7 * r;
	const x = w - bar;
	const tk = Math.max(1, r);
	const g = c.createLinearGradient(0, top, 0, low);
	for (const [s, rr, gg, bb] of STOPS) g.addColorStop(1 - s, `rgb(${Math.round(rr * 255)} ${Math.round(gg * 255)} ${Math.round(bb * 255)})`);
	c.fillStyle = g;
	c.fillRect(x, top, bar, low - top);
	c.strokeStyle = 'rgb(255 255 255 / 0.5)';
	c.lineWidth = Math.max(1, r);
	c.strokeRect(x + c.lineWidth / 2, top + c.lineWidth / 2, bar - c.lineWidth, low - top - c.lineWidth);
	c.fillStyle = 'rgb(255 255 255 / 0.92)';
	c.font = `500 ${13 * r}px ${font}`;
	// a dark edge round the figures, so they read over the warm roof as well as the sky
	c.strokeStyle = 'rgb(20 8 30 / 0.55)';
	c.lineWidth = 3 * r;
	c.lineJoin = 'round';
	c.textAlign = 'right';
	c.textBaseline = 'middle';
	for (const v of [50, 40, 30, 20, 10]) {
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
	frag,
	more: { uIR: own('open-ir.png') } as Record<string, string>,
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
		const u = U(gl, prog);
		const live = real(gl);
		const hud = live ? canvasTexture(gl, prog, 9, 'uHud') : null;
		let painted = '';
		let fontsIn = false;
		if (live) void document.fonts?.ready.then(() => (fontsIn = true));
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
					const bw = 56;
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
