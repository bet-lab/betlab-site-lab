// The facade of the site's own building (the photograph the landing opens with), as high as is asked: every window is
// one of the photograph's, lit or dark, hung anew. Near, it is the photograph; further off it comes apart into dots.
//
// The dots belong to the building, not to the screen. Close by there are many to a bay; as the camera draws back they
// gather, a few into one, until two or three rows of them make a window. So no pattern comes up between the grid of
// the dots and the grid of the windows, at any size and at any speed.
import type { Field, FieldSpec, Value } from '../dots/field.js';
import { RING, rooms, type Lamps } from './windows.js';

/** what the wall reads before every drawing; the page writes it */
export type View = {
	/** a bay's width and a storey's height (CSS px) */
	pitch: [number, number];
	/** where the building's left corner is (x), and the storey `pos` (y; storeys are counted downwards) */
	at: [number, number];
	pos: number;
	/** the photograph under the dots, 1 whole … 0 gone */
	photo: number;
	/** the dots, 0 none … 1 all their light */
	dots: number;
	/** 1: every dot … 0: only those that stay when the building is far off */
	fine: number;
	/** the dots of a bay that stay when it is far off, across and down, and how many times more there are near */
	net: number;
	times: number;
	/** height of the picture (CSS px) */
	high: number;
	/** the storey line the building stands on (Infinity: not in sight) */
	ground: number;
	/** storeys that pass between two drawings: the lights draw out into streaks */
	pass: number;
	/** where the reader's hand is, -1…1: the rooms move a little against their frames */
	lean: [number, number];
	/** how much of the building's other side is in sight, left of its corner (CSS px), and the height the eye is at */
	side: number;
	eye: number;
};

/** the natural height of a storey against a bay's width */
export const STOREY = 0.896;
/** the part of a pier that ends the wall on its left, beyond the first bay (bays) */
export const CORNER = 0.165;
/** rows of dots on the building's other side */
const SIDE = 18;
/** how much nearer the eye's height its far end is drawn (perspective) */
const DEEP = 0.15;

const COMMON = /* glsl */ `
uniform sampler2D uFace, uLamps, uRooms;
uniform vec2 uPitch, uAt, uLean;
uniform float uPos, uPhoto, uDots, uFine, uNet, uTimes, uBays, uFrom, uGround, uPass, uNear, uSide, uEye;

/** a bay is 103.7 × 92.9 px of the photograph; which: its number across + 16 × its number down */
vec3 tile(float which, vec2 q, float lod) {
	vec2 n = vec2(mod(which, 16.0), floor(which / 16.0));
	return textureLod(uFace, (vec2(21.2, 65.0) + (n + q) * vec2(103.7, 92.9)) / vec2(1075.0, 734.0), lod).rgb;
}
float lamp(ivec2 at) { return texelFetch(uLamps, ivec2(clamp(at.x, 0, int(uBays) - 1), at.y & ${RING - 1}), 0).r * ${(255 / 180).toFixed(4)}; }

/** the ground floor: tall glass, two of its doors lit, and the hall behind the last bays */
vec3 hall(float x, vec2 q, float lod) {
	float n = mod(x + 7.0, 10.0);
	vec2 uv = vec2(21.2 + (n + q.x) * 103.7, 621.0 + q.y * 109.0);
	return textureLod(uFace, uv / vec2(1075.0, 734.0), lod).rgb;
}

/** the wall at a place of the building (bays, storeys): its light, and whether there is wall there. down: how far
 *  down the picture the place is, 0…1 */
vec4 wall(vec2 f, float lod, float down) {
	if (f.x < -${CORNER.toFixed(3)} || f.x >= uBays) return vec4(0.0);
	vec2 at = floor(f), q = f - at;
	if (f.x < 0.0) { at.x = 0.0; q.x = f.x; }
	if (at.y >= uGround - 1.0) return vec4(hall(at.x, q, lod) * 1.1, 1.0);
	ivec2 s = ivec2(int(at.x), int(at.y) & ${RING - 1});
	vec4 m = floor(texelFetch(uRooms, s, 0) * 255.0 + 0.5);
	if (f.x < 0.0) m.g = 16.0;
	float id = m.b / 255.0;
	bool glass = q.x > 0.143 && q.x < 0.866 && q.y > 0.253 && q.y < 0.775;
	vec2 g = q;
	if (glass && mod(m.a, 2.0) > 0.5) g.x = 1.009 - g.x;
	vec3 off = tile(m.g, g, lod);

	// The concrete is not all of one day: a pier and a storey have a tone of their own, and rain has drawn over both
	float rain = noise(vec2(f.x * 2.3 + 40.0, f.y * 0.21 + 9.0)) * 0.6 + noise(f * vec2(0.23, 0.19) + 3.0) * 0.9;
	float tone = 0.78 + 0.16 * hash(vec2(floor(f.x + 0.5), 4.0)) + 0.14 * hash(vec2(9.0, floor(f.y + 0.5))) + 0.26 * (rain - 0.7);
	// the street lights it from below, the sky takes the colour out of it above
	float street = smoothstep(0.42, 1.12, down) * mix(0.62, 1.0, uNear), high = (1.0 - smoothstep(-0.05, 0.5, down)) * mix(0.7, 1.0, uNear);
	vec3 day = mix(vec3(1.0), vec3(0.66, 0.76, 0.95), high) * (1.0 - 0.24 * high) + vec3(1.0, 0.74, 0.44) * street * 0.95;
	off *= tone * day;
	if (glass) {
		// dark glass has the sky in it, more of it higher up, no two panes alike; here and there a light across the street
		float pane = hash(at + 7.7), y = (q.y - 0.253) / 0.522;
		off *= mix(0.8, 0.62 + 0.75 * pane, 0.35 + 0.65 * uNear);
		off += vec3(0.020, 0.033, 0.055) * (0.35 + 1.1 * pane * pane) * (1.1 - 0.7 * y) * (0.55 + 0.9 * high);
		vec2 far = vec2(hash(at + 1.3), hash(at + 5.9)) * vec2(0.6, 0.25) + vec2(0.2, 0.48);
		float spot = step(0.86, hash(at + 21.0)) * exp(-dot((q - far) * vec2(1.0, 0.9), (q - far) * vec2(1.0, 0.9)) * 2600.0);
		off += mix(vec3(1.0, 0.72, 0.4), vec3(0.7, 0.85, 1.0), step(0.5, id)) * spot * 0.34;
	}

	float on = lamp(s);
	if (uPass > 0.25) {
		// at speed the lights draw out, and the storeys run into one another
		on = 0.0;
		for (int i = -3; i <= 3; i++) on += lamp(ivec2(s.x, int(floor(f.y + float(i) / 6.0 * uPass))));
		on *= (1.0 + 0.5 * min(uPass, 5.0)) / 7.0;
		off = mix(off, vec3(0.088, 0.09, 0.094) * (q.x < 0.095 || q.x > 0.875 ? 1.5 : 0.62), min(1.0, uPass * 0.6));
	}
	if (on <= 0.003) return vec4(off, 1.0);

	// the room moves against its frame as the reader's hand does
	vec2 inside = g;
	if (glass) inside = clamp(g + uLean * vec2(0.030, 0.018), vec2(0.150, 0.262), vec2(0.858, 0.762));
	vec3 lit = tile(m.r, mix(g, inside, 0.8), lod);
	float blind = floor(m.a / 2.0) * 0.085;
	if (glass && blind > 0.0) {
		// a blind let down in a lit room glows evenly
		float hem = (1.0 - smoothstep(-0.004, 0.012, q.y - 0.253 - blind));
		vec3 cloth = mix(vec3(0.97, 0.76, 0.49), vec3(0.96, 0.84, 0.64), id) * (0.70 + 0.10 * smoothstep(0.0, blind, q.y - 0.253));
		bool bar = lit.r + lit.g + lit.b < 0.55;
		lit = mix(lit, bar ? lit * 0.9 : cloth, hem * 0.88);
	}
	lit *= mix(vec3(1.06, 0.95, 0.82), vec3(1.0, 1.0, 1.0), smoothstep(0.1, 0.75, id)) * (0.90 + 0.18 * hash(at + 13.1));
	vec3 c = mix(off, max(lit, off), min(on, 1.0)) * max(1.0, on);
	return vec4(c, 1.0);
}`;

/** The wall as a picture for the dots of the site (dots/field.ts). */
export const wallSpec = (view: View, lamps: Lamps): FieldSpec => {
	/** the first storey of the net, and how many dots there are */
	const first = () => Math.floor(view.pos - (view.at[1] + (view.side > 0 ? DEEP * view.eye * 1.3 : 0)) / view.pitch[1]) - 1;
	const times = () => (view.fine > 0 ? view.times : 1);
	return {
		pictures: {
			uFace: { w: 1, h: 1, per: 4, data: new Uint8Array([10, 13, 18, 255]) },
			uRooms: { w: lamps.cols, h: RING, per: 4, data: rooms(lamps.cols) },
			uLamps: { w: lamps.cols, h: RING, per: 1, data: lamps.data }
		},
		values: (): Record<string, Value> => ({
			uPitch: view.pitch,
			uAt: view.at,
			uPos: view.pos,
			uPhoto: view.photo,
			uDots: view.dots,
			uFine: view.fine,
			uNet: view.net,
			uTimes: times(),
			uBays: lamps.cols,
			uFrom: first(),
			uGround: Number.isFinite(view.ground) ? view.ground : 1e6,
			uPass: view.pass,
			uNear: Math.min(1, Math.max(0, (view.pitch[0] - 11) / 9)),
			uLean: view.lean,
			uSide: view.side,
			uEye: view.eye
		}),
		count: () => {
			if (view.dots <= 0) return 0;
			const a = view.net * times();
			return (lamps.cols * a + 1 + SIDE) * Math.ceil(((view.high * (view.side > 0 ? 1 + 1.3 * DEEP : 1)) / view.pitch[1] + 3) * a);
		},
		loose: 0,
		glow: 0.34,
		knee: 0.72,
		back: /* glsl */ `${COMMON}
vec3 back(vec2 p) {
	vec3 night = vec3(6.0, 13.0, 22.0) / 255.0;
	if (uPhoto <= 0.0) return night;
	vec2 f = vec2((p.x - uAt.x) / uPitch.x, (p.y - uAt.y) / uPitch.y + uPos);
	if (f.y > uGround) return night;
	vec4 w = wall(f, max(0.0, log2(103.7 / (uPitch.x * uDpr)) - 0.3), p.y / uRes.y);
	return mix(night, w.rgb * 1.08, w.a * uPhoto);
}`,
		ink: /* glsl */ `${COMMON}
/** the light of the hall that the wet ground gives back: its lamps, not its dark glass */
vec3 shine(float x) {
	vec3 c = hall(x, vec2(0.5, 0.55), 5.0);
	return c * smoothstep(0.16, 0.46, max(c.r, max(c.g, c.b)));
}
/** what lies under the ground line, d storeys down: the wet kerb, and the water with the building upside down in it */
vec4 below(inout vec2 f, float d, vec3 r) {
	float kerb = 1.1, bay = floor(f.x);
	if (d < kerb) {
		vec3 door = shine(bay);
		return vec4(vec3(0.115, 0.112, 0.110) * (0.75 + 0.5 * r.x) + door * (0.62 - 0.4 * d / kerb), 0.82);
	}
	d -= kerb;
	f += (r.xy - 0.5) * vec2(0.5, 0.26);
	// long low waves, wider further down (nearer the eye): they pull the lights apart, and carry a glint on their backs
	float wave = noise(vec2(f.x * 0.30, f.y * 0.9 - uTime * 0.5)) - 0.5, small = noise(vec2(f.x * 0.9 + 7.0, f.y * 2.2 - uTime * 1.1)) - 0.5;
	float x = f.x + (wave * 1.7 + small * 0.9) * (0.08 + 0.05 * d), up = uGround - 1.0 - d * 0.96;
	float on = 0.0;
	for (int i = -3; i <= 3; i++) on += lamp(ivec2(int(floor(x)), int(floor(up + float(i) * (0.30 + 0.045 * d)))));
	on /= 7.0;
	float glint = 0.35 + 1.35 * smoothstep(-0.16, 0.30, wave + small * 0.8);
	vec3 light = mix(vec3(1.0, 0.70, 0.38), vec3(1.0, 0.82, 0.58), r.y) * on * 1.35 * exp(-d * 0.012);
	// the doors reach far down the water, as lamps do on a wet street
	light += (shine(floor(x)) * 1.5 + shine(floor(x + 0.7)) * 0.4 + shine(floor(x - 0.7)) * 0.4) * exp(-d * 0.16);
	vec3 c = vec3(0.034, 0.050, 0.072) * (0.7 + 0.5 * r.z) + light * glint;
	float l = max(c.r, max(c.g, c.b));
	return vec4(c, mix(0.46, 1.0, smoothstep(0.07, 0.42, l)) * (0.72 + 0.5 * r.z));
}
/** The other side of the building, seen at a slant from its corner on: the same storeys, away from the street's light.
 *  t: how far along it the dot is, 0 the corner … 1 its far end */
vec4 beside(inout vec2 p, float col, float storey, float row, vec3 r) {
	float t = (col + 0.5) / ${SIDE}.0, y = uAt.y + (storey - uPos) * uPitch.y;
	bool pier = mod(col, 3.0) > 1.5, slab = row < 0.5, wet = storey > uGround;
	p = vec2(uAt.x - ${CORNER.toFixed(3)} * uPitch.x - uSide * t * (1.12 - 0.12 * t), uEye + (y - uEye) * (1.0 - ${DEEP.toFixed(2)} * t));
	float down = p.y / uRes.y, bay = floor(col / 3.0), at = floor(storey + 0.001);
	vec3 c = pier || slab ? vec3(0.150, 0.156, 0.166) * (0.8 + 0.3 * r.x) : vec3(0.036, 0.050, 0.070) * (0.7 + 0.7 * hash(vec2(bay + 3.0, mod(at, ${RING}.0))));
	c += vec3(0.10, 0.062, 0.03) * smoothstep(0.5, 1.1, down) * (pier || slab ? 1.0 : 0.2);
	// somebody works on this side too
	float on = step(0.965, hash(vec2(bay * 7.0 + 1.0, mod(at, ${RING}.0) + 0.5))) * (1.0 - min(1.0, uPass));
	if (!pier && !slab) c = mix(c, vec3(0.86, 0.58, 0.32), on * 0.8);
	if (wet) return vec4(vec3(0.036, 0.052, 0.074) * (0.8 + 0.7 * r.z), 0.8 * exp(-(storey - uGround) * 0.12) * (1.0 - t));
	return vec4(c * (1.0 - 0.45 * t), 1.0);
}
vec4 ink(inout vec2 p, vec2 cell, vec3 r) {
	float many = uNet * uTimes;
	int wide = int(uBays * many) + 1 + ${SIDE}, col = gl_VertexID % wide - ${SIDE};
	// the dot's place in the net of the building, and the place of the dot it gathers into
	vec2 a = vec2(float(max(col, 0)), float(gl_VertexID / wide) + uFrom * many);
	vec2 to = floor(a / uTimes + 0.5);
	bool stays = all(lessThan(abs(to * uTimes - a), vec2(0.01)));
	vec2 id = stays ? to : a + 733.0;
	id.y = mod(id.y, ${RING}.0 * many);
	r = vec3(hash(id + 0.5), hash(id + 71.5), hash(id + 193.5));
	// the room of a dot far off (CSS px), and near; a dot is measured in it
	float room = min(uPitch.x, uPitch.y), full = uCell * 0.8;
	if (col < 0) {
		if (!stays || uSide < 1.0) return vec4(0.0);
		vec4 k = beside(p, float(-1 - col), to.y / uNet, mod(to.y, uNet), vec3(hash(vec2(float(col), id.y)), r.yz));
		k.a *= max(uSide / ${SIDE}.0 * 1.16, 1.7) / full * smoothstep(0.0, 0.4, uDots) * smoothstep(4.0, 16.0, uSide);
		return k;
	}
	if (!stays && uFine <= 0.0) return vec4(0.0);
	vec2 f = a / many;
	// far off, a bay is its pier and its storey line, and the glass between them
	vec2 bay = floor(to / uNet + 0.001), k = to - bay * uNet;
	vec2 far = bay + vec2(k.x < 0.5 ? 0.0 : mix(0.28, 0.74, (k.x - 1.0) / (uNet - 2.0)), k.y < 0.5 ? 0.0 : mix(0.37, 0.66, (k.y - 1.0) / (uNet - 2.0)));
	vec2 look = stays ? mix(far, f, uFine) : f;
	float gather = smoothstep(0.0, 0.85, uFine);
	if (!stays) f = mix(to / uNet, f, gather);
	f += (r.xy - 0.5) * 0.66 / many * uFine;
	float d = f.y - uGround, size;
	vec3 c;
	float lod = log2(103.7 / mix(uNet * 1.9, many * 1.25, uFine));
	if (d > 0.02) {
		vec4 w = below(f, d, r);
		c = w.rgb;
		// the water is not cut off where the picture ends
		size = w.a * smoothstep(0.0, 30.0, uRes.y - uAt.y - (f.y - uPos) * uPitch.y);
	} else {
		float down = (uAt.y + (f.y - uPos) * uPitch.y) / uRes.y;
		c = wall(look.x <= 0.0 ? vec2(0.01, look.y) : look, lod, down).rgb;
		// far off the frame of the building is what is seen of it, and the corner catches the most light
		float frame = (k.x < 0.5 || k.y < 0.5 ? 1.62 : 0.86) * (a.x < 0.5 ? 1.45 : 1.0);
		float l = max(c.r, max(c.g, c.b));
		c *= mix(mix(frame, 1.0, smoothstep(0.2, 0.5, l)), 1.0, uFine);
		// the unlit parts are lifted a little, or the wall would go out with its photograph
		c *= mix(1.08, mix(1.62, 1.42, smoothstep(0.12, 0.5, l)), uDots);
		size = mix(0.80, 1.0, smoothstep(0.14, 0.6, l));
	}
	p = uAt + vec2(f.x, f.y - uPos) * uPitch;
	// as wide as the room between two of them, less a little; those that go have theirs taken by the ones that stay
	size *= (stays ? mix(room / uNet, room / many * 1.1, uFine) : room / many * 1.1) / full;
	if (!stays) size *= smoothstep(r.z * 0.6, r.z * 0.6 + 0.4, uFine);
	// they come up under the photograph's own light, small at first
	return vec4(c, size * smoothstep(0.0, 0.4, uDots));
}`
	};
};

/** Gives a wall its photograph. Answers whether it came. `still`: the picture is still wanted. */
export const hang = async (field: Field, address: string, still: () => boolean): Promise<boolean> => {
	const face = new Image();
	face.src = address;
	try {
		await face.decode();
	} catch {
		return false;
	}
	if (still()) field.picture('uFace', face);
	return true;
};
