// GLSL for the press. Every quad is drawn in canvas pixels with a top-left origin, so the DOM
// and the shader agree on where a sheet is. Sheets are not blended onto each other: each one
// writes how much of its screen covers a pixel into its own channel of an offscreen target, and
// COMPOSE turns the four coverages into colour on the paper. The canvas itself stays opaque
// (Safari drops colour written with alpha 0).

const NOISE = /* glsl */ `
float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = hash(i), b = hash(i + vec2(1.0, 0.0));
	float c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
`;

export const VERT = /* glsl */ `#version 300 es
layout(location = 0) in vec2 aPos;
uniform vec4 uRect;   // x, y, w, h in canvas px, top-left origin
uniform vec2 uRes;
out vec2 vLocal;      // px inside the rect
void main() {
	vec2 px = uRect.xy + aPos * uRect.zw;
	vLocal = aPos * uRect.zw;
	gl_Position = vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0);
}
`;

/**
 * Paper and ink. A spot of paper is bare, under one ink, or under two inks printed over each
 * other; the colour of each of those states is given (uInk, uPair) and the screens' coverages
 * say how much of each state the pixel holds. With uPair = the product of two inks this is a
 * plain multiply; a set of inks names its own overprint colours so they stay clear.
 */
export const COMPOSE = /* glsl */ `#version 300 es
precision highp float;
in vec2 vLocal;
uniform sampler2D uCov;   // coverage of ink a, b, c, y in r, g, b, a
uniform vec3 uPaper;
uniform vec3 uInk[4];     // a, b, c, y
uniform vec3 uPair[4];    // ab, ac, bc, by
uniform float uPanelTop;  // canvas px: below it the paper is the panel's, and its grain travels with it
uniform float uDpr;
out vec4 o;
${NOISE}
void main() {
	vec2 p = vLocal;
	vec2 q = (p.y >= uPanelTop ? p - vec2(0.0, uPanelTop) : p) / uDpr;
	// paper: fine tooth, and the cloudy 'formation' of the sheet at a larger scale
	float tooth = noise(q * 1.1) * 0.6 + noise(q * 0.37) * 0.4;
	float cloud = noise(q * 0.012) * 0.6 + noise(q * 0.031 + 5.0) * 0.4;
	vec3 paper = uPaper * (0.986 + 0.016 * tooth + 0.012 * cloud);

	vec4 k = texelFetch(uCov, ivec2(gl_FragCoord.xy), 0);
	vec3 ma = mix(vec3(1.0), uInk[0], k.r);
	vec3 mb = mix(vec3(1.0), uInk[1], k.g);
	vec3 mc = mix(vec3(1.0), uInk[2], k.b);
	vec3 my = mix(vec3(1.0), uInk[3], k.a);
	vec3 t = ma * mb * mc * my;
	// where two screens overlap, replace the product by the pair's own colour
	t += k.r * k.g * (uPair[0] - uInk[0] * uInk[1]) * mc * my;
	t += k.r * k.b * (uPair[1] - uInk[0] * uInk[2]) * mb * my;
	t += k.g * k.b * (uPair[2] - uInk[1] * uInk[2]) * ma * my;
	t += k.g * k.a * (uPair[3] - uInk[1] * uInk[3]) * ma * mc;
	o = vec4(paper * clamp(t, 0.0, 1.0), 1.0);
}
`;

/**
 * A printed sheet: the photograph's luminance becomes round dots on a rotated screen. Each pixel
 * looks at the four nearest screen cells so large dots join cleanly. The texture is read at the
 * mip level that matches the cell, i.e. the average tone under a dot. The output is coverage
 * only (0–1 in every channel); the press masks it into the sheet's own channel.
 */
export const PLATE = /* glsl */ `#version 300 es
precision highp float;
in vec2 vLocal;
uniform sampler2D uTex;
uniform vec4 uRect;
uniform vec4 uCrop;     // visible part of the texture: u, v, du, dv
uniform vec2 uTexSize;
uniform float uCell;    // canvas px
uniform float uAngle;   // radians
uniform float uTime;
uniform vec3 uWave;     // position across the sheet, width, amplitude
uniform float uSolid;   // 1 = solid ink, no image
uniform float uAlpha;
uniform float uFloor;   // smallest dot, so pale areas still read as the sheet
uniform float uMax;     // largest dot: shadows keep a little paper, like a real print
uniform float uGamma;
uniform float uDpr;
out vec4 o;
${NOISE}
float coverAt(vec2 local, float lod) {
	vec2 uv = uCrop.xy + clamp(local / uRect.zw, 0.0, 1.0) * uCrop.zw;
	float c = 1.0 - textureLod(uTex, uv, lod).r;
	c = mix(uFloor, uMax, pow(clamp(c, 0.0, 1.0), uGamma));
	vec2 q = local / uDpr;
	// the ink breathes: a slow drift of density across the sheet
	c += (noise(q * 0.011 + vec2(uTime * 0.07, -uTime * 0.05)) - 0.5) * 0.12;
	// impression: a band of extra pressure passing across the sheet as it lands
	float u = (local.x / uRect.z) * 0.78 + (local.y / uRect.w) * 0.22;
	c += uWave.z * exp(-pow((u - uWave.x) / uWave.y, 2.0));
	return clamp(max(c, uFloor), 0.0, 1.0);
}
void main() {
	vec2 local = vLocal;
	vec2 q0 = local / uDpr;
	float ink;
	if (uSolid > 0.5) {
		// a solid: dense ink with a soft mottle and the odd pinhole where the paper's tooth shows
		ink = 0.9 + 0.1 * noise(q0 * 0.6) * noise(q0 * 0.07 + 11.0);
		ink *= 1.0 - 0.85 * step(0.988, hash(floor(q0 * 1.3)));
	} else {
		float s = sin(uAngle), c = cos(uAngle);
		mat2 R = mat2(c, s, -s, c);
		vec2 q = (R * local) / uCell;
		vec2 base = floor(q - 0.5);
		float texelsPerPx = uTexSize.x * uCrop.z / uRect.z;
		float lod = log2(max(1.0, uCell * texelsPerPx * 0.7));
		float rough = (noise(q0 * 1.7) - 0.5) * 0.55 * uDpr;
		ink = 0.0;
		for (int j = 0; j < 2; j++) {
			for (int i = 0; i < 2; i++) {
				vec2 cc = base + vec2(float(i), float(j)) + 0.5;
				vec2 cl = transpose(R) * (cc * uCell);
				float cv = coverAt(cl, lod);
				float r = uCell * (0.5642 * sqrt(cv) + 0.17 * smoothstep(0.6, 1.0, cv));
				float d = length(q - cc) * uCell + rough;
				ink = max(ink, 1.0 - smoothstep(r - 0.65, r + 0.65, d));
			}
		}
		ink *= 0.9 + 0.1 * noise(q0 * 0.05 + 7.0);
	}
	vec2 e = min(local, uRect.zw - local);
	ink *= clamp(min(e.x, e.y) + 0.5, 0.0, 1.0) * uAlpha;
	o = vec4(ink);
}
`;

/**
 * The window: a circle cut through the print. Inside, the rooftop film is printed in one ink
 * on paper; as uReveal rises the screen gets finer and the film's own colour comes through.
 */
export const WINDOW = /* glsl */ `#version 300 es
precision highp float;
in vec2 vLocal;
uniform sampler2D uTex;
uniform vec4 uRect;     // the quad (circle bounds) in canvas px
uniform vec4 uVRect;    // where the film sits, canvas px
uniform vec2 uTexSize;
uniform vec3 uCircle;   // cx, cy, r in canvas px
uniform vec3 uInk;
uniform vec3 uPaper;
uniform vec3 uRingInk;
uniform float uCell;
uniform float uAngle;
uniform float uReveal;
uniform float uRing;
uniform float uDpr;
uniform float uTime;
out vec4 o;
${NOISE}
float coverAt(vec2 p, float lod) {
	vec2 uv = clamp((p - uVRect.xy) / uVRect.zw, 0.0, 1.0);
	vec3 t = textureLod(uTex, uv, lod).rgb;
	float l = dot(t, vec3(0.2126, 0.7152, 0.0722));
	l = smoothstep(0.02, 0.9, l);
	return mix(0.07, 0.86, pow(1.0 - l, 1.45));
}
void main() {
	vec2 p = uRect.xy + vLocal;
	float dist = length(p - uCircle.xy);
	float aa = 0.8 * uDpr;
	float mask = 1.0 - smoothstep(uCircle.z - aa, uCircle.z + aa, dist);
	vec2 uv = clamp((p - uVRect.xy) / uVRect.zw, 0.0, 1.0);
	vec3 film = texture(uTex, uv).rgb;

	vec3 col = film;
	if (uReveal < 0.999) {
		// screen anchored to the window centre, so the dots grow out of it
		vec2 local = p - uCircle.xy;
		float s = sin(uAngle), c = cos(uAngle);
		mat2 R = mat2(c, s, -s, c);
		vec2 q = (R * local) / uCell;
		vec2 base = floor(q - 0.5);
		float texelsPerPx = uTexSize.x / uVRect.z;
		float lod = log2(max(1.0, uCell * texelsPerPx * 0.7));
		vec2 q0 = p / uDpr;
		float rough = (noise(q0 * 1.7) - 0.5) * 0.55 * uDpr;
		float ink = 0.0;
		for (int j = 0; j < 2; j++) {
			for (int i = 0; i < 2; i++) {
				vec2 cc = base + vec2(float(i), float(j)) + 0.5;
				vec2 cp = uCircle.xy + transpose(R) * (cc * uCell);
				float cv = coverAt(cp, lod);
				float r = uCell * (0.5642 * sqrt(cv) + 0.17 * smoothstep(0.6, 1.0, cv));
				float d = length(q - cc) * uCell + rough;
				ink = max(ink, 1.0 - smoothstep(r - 0.65, r + 0.65, d));
			}
		}
		ink *= 0.9 + 0.1 * noise(q0 * 0.05 + 3.0);
		float tooth = noise(q0 * 1.1) * 0.55 + noise(q0 * 0.31) * 0.45;
		vec3 paper = uPaper * (0.99 + 0.02 * tooth);
		// letting go of the ink: first every dot takes the film's own colour under it, then the
		// dots swell until they close up, and the last of the screen fades into the film
		vec3 dotCol = mix(paper * uInk, film, smoothstep(0.1, 0.62, uReveal));
		float fill = mix(ink, 1.0, smoothstep(0.5, 0.95, uReveal));
		vec3 printed = mix(paper, dotCol, fill);
		col = mix(printed, film, smoothstep(0.86, 1.0, uReveal));
	}
	float ring = (1.0 - smoothstep(0.5 * uDpr, 1.4 * uDpr, abs(dist - uCircle.z))) * uRing;
	col = mix(col, uRingInk, ring * 0.85);
	float a = max(mask, ring);
	o = vec4(col, a);
}
`;
