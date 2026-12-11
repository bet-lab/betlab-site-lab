// The stage: one WebGL2 pass. Each scene is a pair of pictures of the same frame — the photograph and
// the same view as a thermal camera sees it (one channel, white = warm). The heat is coloured here with
// one ramp (heat-lut: a single red-orange hue whose lightness and chroma rise with temperature; the
// coldest thing on screen is the page's ground), so the stage, the still pictures and the legend share
// one scale.
//
// Two pictures can be on screen at once:
//   A  the scene that stands (or is leaving): photograph, with the heat showing inside the lens
//   B  the scene that is coming, still a photograph — or, at the end, the picture of the student with
//      the camera, whose screen the last heat picture shrinks into.
import { media } from './media.js';

export type Pic = {
	photo: string;
	heat?: string;
	/** width over height */
	ratio: number;
	/** where the crop holds when the screen is another shape (0–1 across, 0–1 down) */
	focus: [number, number];
	/** where the lens opens, in the picture (0–1) */
	lens?: [number, number];
	/** the camera's screen in the picture (x0, y0, x1, y1, 0–1) — the reveal picture only */
	screen?: [number, number, number, number];
};

export type Frame = {
	a: number;
	b: number;
	/** lens on A: centre in A's picture (0–1), radius in screen heights (0 = closed, ≥ cover = all heat) */
	lx: number;
	ly: number;
	lr: number;
	/** 0–1: A gives way to B (the pull-back) */
	k: number;
	/** 0–1: A shrinks into B's camera screen (B is the reveal picture) */
	rv: number;
	/** camera push on A (1 = none) */
	za: number;
	/** how much the heat is turned up on A */
	gain: number;
	/** darkening for the words: wide screens on the left, phones at the bottom */
	scrim: number;
	time: number;
};

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime, uK, uRv, uGain, uScrim, uTall, uLr, uPx;
uniform vec2 uL;
uniform sampler2D uPA, uHA, uPB, uLut;
uniform vec4 uFitA, uFitB; // picture aspect, focus x, focus y, zoom
uniform vec4 uScr;         // the camera screen in B's picture
uniform int uHasB, uRevB;
out vec4 o;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) {
	vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// cover-fit a frame of aspect ca onto a picture: frame uv -> picture uv, then the zoom about the focus
vec2 fit(vec2 uv, vec4 f, float ca) {
	vec2 fr = ca > f.x ? vec2(1., f.x / ca) : vec2(ca / f.x, 1.);
	vec2 q = (1. - fr) * f.yz + uv * fr;
	return (q - f.yz) / f.w + f.yz;
}
vec2 unfit(vec2 q, vec4 f, float ca) {
	vec2 fr = ca > f.x ? vec2(1., f.x / ca) : vec2(ca / f.x, 1.);
	return ((q - f.yz) * f.w + f.yz - (1. - fr) * f.yz) / fr;
}
vec3 heatAt(sampler2D H, vec2 q, float gain) {
	float t0 = texture(H, q).r;
	// warm air rises: the hottest places shimmer upwards
	float hot = smoothstep(.5, .95, t0);
	vec2 w = vec2(vn(q * vec2(16., 8.) + vec2(0., uTime * .45)) - .5, vn(q * vec2(9., 22.) + vec2(3.1, uTime * .8)) - .5);
	float t = texture(H, q + w * vec2(.0018, .0042) * hot).r;
	t = clamp(t * gain, 0., 1.);
	t += (hash(gl_FragCoord.xy + floor(uTime * 24.)) - .5) * .018; // sensor grain
	return texture(uLut, vec2(clamp(t, 0., 1.), .5)).rgb;
}
vec3 picA(vec2 uv, float ca, out float lensRing) {
	vec2 q = fit(uv, uFitA, ca);
	vec3 ph = texture(uPA, q).rgb;
	vec3 ht = heatAt(uHA, q, uGain);
	// the lens, measured on screen (in screen heights) so it stays round
	vec2 c = unfit(uL, uFitA, ca);
	vec2 d = (uv - c) * vec2(ca, 1.);
	float r = length(d);
	float edge = 1.5 * uPx;
	float m = 1. - smoothstep(uLr - edge, uLr + edge, r);
	lensRing = uLr > .001 ? exp(-pow((r - uLr) / (1.2 * uPx), 2.)) : 0.;
	return mix(ph, ht, m);
}
void main() {
	vec2 uv = gl_FragCoord.xy / uRes; uv.y = 1. - uv.y;
	float ca = uRes.x / uRes.y;
	vec3 bg = texture(uLut, vec2(0., .5)).rgb;
	float ring = 0.;
	vec3 col;
	if (uRevB == 1) {
		// B is the reveal picture: A lives inside the camera screen, which grows back from the whole frame
		float e = uRv * uRv * (3. - 2. * uRv);
		vec4 s = vec4(unfit(uScr.xy, uFitB, ca), unfit(uScr.zw, uFitB, ca));
		vec4 rc = mix(vec4(0., 0., 1., 1.), s, e);
		vec2 lq = (uv - rc.xy) / (rc.zw - rc.xy);
		float ia = (rc.z - rc.x) * ca / (rc.w - rc.y);
		float inside = step(0., lq.x) * step(lq.x, 1.) * step(0., lq.y) * step(lq.y, 1.);
		float rr = 0.;
		vec3 a = picA(clamp(lq, 0., 1.), ia, rr);
		vec3 b = texture(uPB, fit(uv, uFitB, ca)).rgb;
		// the street around the camera comes up out of the dark as the screen draws back into it
		b *= mix(.32, 1., smoothstep(.05, .75, uRv));
		col = mix(b, a, inside);
	} else {
		col = picA(uv, ca, ring);
		if (uHasB == 1 && uK > 0.) {
			float k = uK;
			vec3 b = texture(uPB, fit(uv, uFitB, ca)).rgb;
			float lb = dot(b, vec3(.3, .55, .15));
			// the coming picture develops from its lights first, through a slow cloud
			float n = vn(uv * vec2(ca, 1.) * 3.2) * .6 + vn(uv * vec2(ca, 1.) * 9.) * .25;
			float order = .55 * n + .45 * (1. - lb);
			float m = smoothstep(order - .18, order + .18, k * 1.4 - .2);
			col = mix(col * (1. - .45 * k), b, m);
			ring *= 1. - k;
		}
	}
	vec3 ringCol = texture(uLut, vec2(.86, .5)).rgb;
	col += ringCol * ring * .9;
	// darken where the words stand
	float sc = uTall > .5
		? smoothstep(.42, 1., uv.y) * .82
		: (1. - smoothstep(.04, .6, uv.x)) * .82 * (.35 + .65 * smoothstep(.2, .66, uv.y));
	col = mix(col, bg, sc * uScrim);
	o = vec4(col, 1.);
}`;

type Tex = { tex: WebGLTexture; w: number; h: number };

export type Stage = {
	draw(f: Frame, pics: Pic[]): void;
	resize(): void;
	/** loads the pictures of these scenes (and lets go of the others) */
	want(ids: number[], pics: Pic[]): void;
	/** whether the photograph of this picture is on the GPU */
	ready(p: Pic): boolean;
	dispose(): void;
};

export function createStage(canvas: HTMLCanvasElement, opts: { maxDpr: number; onFail: () => void }): Stage | null {
	const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: false, alpha: false, powerPreference: 'high-performance' });
	if (!gl) return null;
	const sh = (type: number, src: string) => {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
		return s;
	};
	let prog: WebGLProgram;
	try {
		prog = gl.createProgram()!;
		gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
		gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
		gl.bindAttribLocation(prog, 0, 'p');
		gl.linkProgram(prog);
		if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
	} catch {
		return null;
	}
	gl.useProgram(prog);
	const buf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
	const U = (n: string) => gl.getUniformLocation(prog, n);
	const u = {
		res: U('uRes'), time: U('uTime'), k: U('uK'), rv: U('uRv'), gain: U('uGain'), scrim: U('uScrim'), tall: U('uTall'),
		lr: U('uLr'), px: U('uPx'), l: U('uL'), pa: U('uPA'), ha: U('uHA'), pb: U('uPB'), lut: U('uLut'),
		fa: U('uFitA'), fb: U('uFitB'), scr: U('uScr'), hasB: U('uHasB'), revB: U('uRevB')
	};
	gl.uniform1i(u.pa, 0);
	gl.uniform1i(u.ha, 1);
	gl.uniform1i(u.pb, 2);
	gl.uniform1i(u.lut, 3);

	let lost = false;
	const onLost = (e: Event) => {
		e.preventDefault();
		lost = true;
		opts.onFail();
	};
	canvas.addEventListener('webglcontextlost', onLost);

	const blank = gl.createTexture()!;
	gl.bindTexture(gl.TEXTURE_2D, blank);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([11, 11, 11, 255]));

	const cache = new Map<string, Tex | 'loading'>();
	const misses = new Map<string, number>();
	let wanted = new Set<string>();
	const upload = (img: HTMLImageElement, one: boolean): Tex => {
		const tex = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		if (one) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img);
		else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, img);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		return { tex, w: img.naturalWidth, h: img.naturalHeight };
	};
	// the request in flight for each name: an older request that settles late (the screen turned and
	// back) must neither fill nor clear the entry of the newer one
	const inflight = new Map<string, HTMLImageElement>();
	const load = (name: string, one: boolean) => {
		if (cache.has(name)) return;
		cache.set(name, 'loading');
		const img = new Image();
		inflight.set(name, img);
		img.decoding = 'async';
		img.src = media(name);
		img.decode().then(
			() => {
				if (inflight.get(name) !== img) return;
				inflight.delete(name);
				if (lost || cache.get(name) !== 'loading') return;
				cache.set(name, upload(img, one));
			},
			() => {
				if (inflight.get(name) !== img) return;
				inflight.delete(name);
				// one more try, then the still layout: a picture that never comes would leave the stage dark
				// (a picture no longer wanted — the screen turned, the reader moved on — is only dropped)
				cache.delete(name);
				if (!wanted.has(name)) return;
				const n = (misses.get(name) ?? 0) + 1;
				misses.set(name, n);
				if (n >= 2 && !lost) opts.onFail();
			}
		);
	};
	const get = (name?: string) => {
		const t = name ? cache.get(name) : undefined;
		return t && t !== 'loading' ? t.tex : blank;
	};
	const has = (name?: string) => {
		const t = name ? cache.get(name) : undefined;
		return !!t && t !== 'loading';
	};

	const lut = gl.createTexture()!;
	{
		const img = new Image();
		img.src = media('heat-lut.png');
		img.decode().then(() => {
			if (lost) return;
			gl.activeTexture(gl.TEXTURE3);
			gl.bindTexture(gl.TEXTURE_2D, lut);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, img);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			lutReady = true;
		}, () => {
			// without the heat ramp nothing can be drawn: hand the page to the still layout
			if (!lost) opts.onFail();
		});
	}
	let lutReady = false;

	let dpr = 1;
	const resize = () => {
		dpr = Math.min(devicePixelRatio || 1, opts.maxDpr);
		const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
		const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
	};
	resize();

	const fitOf = (p: Pic | undefined, z: number): [number, number, number, number] =>
		p ? [p.ratio, p.focus[0], p.focus[1], z] : [1, 0.5, 0.5, 1];

	return {
		resize,
		want(ids, pics) {
			const keep = new Set<string>(['heat-lut.png']);
			wanted = keep;
			for (const id of ids) {
				const p = pics[id];
				if (!p) continue;
				keep.add(p.photo);
				load(p.photo, false);
				if (p.heat) {
					keep.add(p.heat);
					load(p.heat, true);
				}
			}
			for (const [name, t] of cache) {
				if (keep.has(name)) continue;
				if (t !== 'loading') gl.deleteTexture(t.tex);
				cache.delete(name);
			}
		},
		ready(p) {
			return has(p.photo);
		},
		draw(f, pics) {
			if (lost || !lutReady) return;
			const A = pics[f.a];
			const B = f.b >= 0 ? pics[f.b] : undefined;
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.uniform2f(u.res, canvas.width, canvas.height);
			gl.uniform1f(u.time, f.time);
			gl.uniform1f(u.k, f.k);
			gl.uniform1f(u.rv, f.rv);
			gl.uniform1f(u.gain, f.gain);
			gl.uniform1f(u.scrim, f.scrim);
			gl.uniform1f(u.tall, canvas.width < canvas.height ? 1 : 0);
			gl.uniform1f(u.lr, f.lr);
			gl.uniform1f(u.px, 1 / canvas.height);
			gl.uniform2f(u.l, f.lx, f.ly);
			gl.uniform4f(u.fa, ...fitOf(A, f.za));
			const isRev = !!B?.screen;
			const zb = isRev ? 1.18 - 0.18 * (f.rv * f.rv * (3 - 2 * f.rv)) : 1.12 - 0.12 * f.k;
			gl.uniform4f(u.fb, ...fitOf(B, zb));
			gl.uniform4f(u.scr, ...(B?.screen ?? [0, 0, 1, 1]));
			gl.uniform1i(u.hasB, B && has(B.photo) ? 1 : 0);
			gl.uniform1i(u.revB, isRev && has(B!.photo) && f.rv > 0 ? 1 : 0);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, get(A?.photo));
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, get(A?.heat));
			gl.activeTexture(gl.TEXTURE2);
			gl.bindTexture(gl.TEXTURE_2D, get(B?.photo));
			gl.activeTexture(gl.TEXTURE3);
			gl.bindTexture(gl.TEXTURE_2D, lut);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
		dispose() {
			canvas.removeEventListener('webglcontextlost', onLost);
			for (const [, t] of cache) if (t !== 'loading') gl.deleteTexture(t.tex);
			cache.clear();
			gl.deleteTexture(blank);
			gl.deleteTexture(lut);
			gl.deleteBuffer(buf);
			gl.deleteProgram(prog);
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}
