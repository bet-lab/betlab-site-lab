// The light of the picture, once its dots are drawn. The dots are added up in a buffer that holds more than white, so
// that a crowd of amber dots stays amber instead of burning out; bright parts then spill a soft glow around them, as
// a lamp does in a photograph taken at night, and the whole is brought back to what the screen can show.
// Where the browser cannot draw to such a buffer the dots go straight to the canvas, without the glow.

const quad = /* glsl */ `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
	vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
	vUv = p;
	gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

// each level is half the one before; the first keeps only what is brighter than the knee
const down = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uPx;
uniform float uKnee;
out vec4 o;
vec3 at(float x, float y) { return texture(uSrc, vUv + vec2(x, y) * uPx).rgb; }
void main() {
	vec3 mid = at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0);
	vec3 far = at(-2.0, -2.0) + at(2.0, -2.0) + at(-2.0, 2.0) + at(2.0, 2.0);
	vec3 side = at(0.0, -2.0) + at(0.0, 2.0) + at(-2.0, 0.0) + at(2.0, 0.0);
	vec3 c = mid * 0.125 + far * 0.03125 + side * 0.0625 + at(0.0, 0.0) * 0.125;
	if (uKnee > 0.0) {
		float m = max(c.r, max(c.g, c.b));
		c *= smoothstep(uKnee * 0.35, uKnee * 1.6, m);
	}
	o = vec4(c, 1.0);
}
`;

const up = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uPx;
uniform float uK;
out vec4 o;
// Nine looks round a point (1 2 1 across and down) take in four texels each way: two looks each way, each between two of
// those four at the place where they weigh as much as they should, bring the same
void main() {
	vec2 at = vUv / uPx - 0.5, i = floor(at), f = at - i, more = (1.0 + 2.0 * f) * 0.25, a = (i - 0.5 + (2.0 - f) / (3.0 - 2.0 * f)) * uPx, b = (i + 1.5 + f / (1.0 + 2.0 * f)) * uPx;
	vec3 c = mix(mix(texture(uSrc, a).rgb, texture(uSrc, vec2(b.x, a.y)).rgb, more.x), mix(texture(uSrc, vec2(a.x, b.y)).rgb, texture(uSrc, b).rgb, more.x), more.y);
	o = vec4(c * uK, 1.0);
}
`;

const finish = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
uniform sampler2D uGlow;
uniform float uBloom;
uniform float uTone;
out vec4 o;
float hash(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}
void main() {
	vec3 c = texture(uSrc, vUv).rgb + texture(uGlow, vUv).rgb * uBloom;
	// what is brighter than the screen comes down with its hue, and only the brightest pales
	float m = max(c.r, max(c.g, c.b)), k = 0.8;
	if (m > k) {
		float n = k + (1.0 - k) * (1.0 - exp(-(m - k) / (1.0 - k) * 0.8));
		c = mix(min(c, 1.0), mix(c * (n / m), vec3(n), 0.32 * smoothstep(1.2, 4.0, m)), uTone);
	}
	// the night's slow gradients would show steps without a little noise
	c += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
	o = vec4(c, 1.0);
}
`;

type Level = { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };
type Prog = { p: WebGLProgram; at: (name: string) => WebGLUniformLocation | null; ask: () => void };

const LEVELS = 6;

export class Post {
	private vao: WebGLVertexArrayObject;
	private pDown: Prog;
	private pUp: Prog;
	private pEnd: Prog;
	private scene: Level | null = null;
	private depth: WebGLRenderbuffer | null = null;
	private levels: Level[] = [];
	private w = 0;
	private h = 0;

	/** null where the browser cannot draw to a buffer brighter than white */
	static make(gl: WebGL2RenderingContext, build: (vs: string, fs: string) => WebGLProgram): Post | null {
		if (!gl.getExtension('EXT_color_buffer_float')) return null;
		try {
			const post = new Post(gl, build);
			if (post.size(4, 4)) return post;
			post.dispose();
		} catch {
			/* the picture is drawn without the glow */
		}
		return null;
	}

	private constructor(
		private gl: WebGL2RenderingContext,
		build: (vs: string, fs: string) => WebGLProgram
	) {
		const vao = gl.createVertexArray();
		if (!vao) throw new Error('vao');
		this.vao = vao;
		// (where its numbers go is not asked of a program that may still be in the making)
		const mk = (fs: string): Prog => {
			const p = build(quad, fs), known = new Map<string, WebGLUniformLocation | null>();
			const at = (name: string) => {
				if (!known.has(name)) known.set(name, gl.getUniformLocation(p, name));
				return known.get(name) ?? null;
			};
			return { p, at, ask: () => [...fs.matchAll(/^uniform \w+ (\w+)/gm)].forEach(([, name]) => at(name)) };
		};
		this.pDown = mk(down);
		this.pUp = mk(up);
		this.pEnd = mk(finish);
	}

	private level(w: number, h: number): Level {
		const gl = this.gl;
		const tex = gl.createTexture(), fb = gl.createFramebuffer();
		if (!tex || !fb) throw new Error('buffer');
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R11F_G11F_B10F, w, h);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
		return { tex, fb, w, h };
	}

	/** Its programs are made: asks them where their numbers go. */
	ask() {
		for (const pr of [this.pDown, this.pUp, this.pEnd]) pr.ask();
	}

	/** Buffers of the canvas's size; false where they cannot be drawn to. */
	size(w: number, h: number): boolean {
		if (w === this.w && h === this.h && this.scene) return true;
		const gl = this.gl;
		this.free();
		this.w = w;
		this.h = h;
		this.scene = this.level(w, h);
		this.depth = gl.createRenderbuffer();
		gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth);
		gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
		gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth);
		const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
		for (let i = 0, a = w, b = h; i < LEVELS; i++) {
			a = Math.max(1, a >> 1);
			b = Math.max(1, b >> 1);
			this.levels.push(this.level(a, b));
		}
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		return ok;
	}

	/** Everything drawn from here on goes into the bright buffer. */
	begin() {
		const gl = this.gl;
		gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene?.fb ?? null);
	}

	/** Brings the picture to the canvas with its glow (how strong, and how bright a light has to be to have one). */
	end(bloom: number, knee: number, tone = 1) {
		const gl = this.gl, s = this.scene;
		if (!s) return;
		gl.disable(gl.BLEND);
		gl.disable(gl.SCISSOR_TEST);
		gl.disable(gl.DEPTH_TEST);
		gl.bindVertexArray(this.vao);
		gl.activeTexture(gl.TEXTURE0);
		const pass = (to: Level | null, from: Level) => {
			gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fb ?? null);
			gl.viewport(0, 0, to?.w ?? this.w, to?.h ?? this.h);
			gl.bindTexture(gl.TEXTURE_2D, from.tex);
		};
		if (bloom > 0) {
			gl.useProgram(this.pDown.p);
			gl.uniform1i(this.pDown.at('uSrc'), 0);
			this.levels.forEach((to, i) => {
				const from = i ? this.levels[i - 1] : s;
				pass(to, from);
				gl.uniform2f(this.pDown.at('uPx'), 1 / from.w, 1 / from.h);
				gl.uniform1f(this.pDown.at('uKnee'), i ? 0 : knee);
				gl.drawArrays(gl.TRIANGLES, 0, 3);
			});
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.ONE, gl.ONE);
			gl.useProgram(this.pUp.p);
			gl.uniform1i(this.pUp.at('uSrc'), 0);
			for (let i = LEVELS - 1; i > 0; i--) {
				const from = this.levels[i];
				pass(this.levels[i - 1], from);
				gl.uniform2f(this.pUp.at('uPx'), 1 / from.w, 1 / from.h);
				gl.uniform1f(this.pUp.at('uK'), 0.9);
				gl.drawArrays(gl.TRIANGLES, 0, 3);
			}
			gl.disable(gl.BLEND);
		}
		pass(null, s);
		gl.useProgram(this.pEnd.p);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, this.levels[0].tex);
		gl.uniform1i(this.pEnd.at('uSrc'), 0);
		gl.uniform1i(this.pEnd.at('uGlow'), 1);
		gl.uniform1f(this.pEnd.at('uBloom'), bloom);
		gl.uniform1f(this.pEnd.at('uTone'), tone);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.bindVertexArray(null);
	}

	private free() {
		const gl = this.gl;
		for (const l of [this.scene, ...this.levels]) {
			if (!l) continue;
			gl.deleteTexture(l.tex);
			gl.deleteFramebuffer(l.fb);
		}
		if (this.depth) gl.deleteRenderbuffer(this.depth);
		this.scene = this.depth = null;
		this.levels = [];
	}

	dispose() {
		this.free();
		const gl = this.gl;
		gl.deleteVertexArray(this.vao);
		for (const pr of [this.pDown, this.pUp, this.pEnd]) gl.deleteProgram(pr.p);
	}
}
