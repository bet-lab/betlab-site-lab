// The opened building as it is drawn (dots/field.ts). Under the dots stands the photograph: each room at the light it
// has (lights.ts), the ground as far as it is shown, and, until it comes away, the front wall of the landing's building.
// The dots are the five things the lab works on, each where it is in a building: tomorrow's mornings in its rooms, the word
// that goes between its rooms and the office that thinks ahead, the heat that rises from the plant and is used up, the
// ground's warmth in fine pipes, and the air that turns in the rooms and passes over the roof.
//
// As the page goes on, the building itself comes apart into its dots: they fall, and gather under it into the pictures
// of the five areas (Places.svelte), each from the part of the building that stands over it.
import { OFFICE, PLANT, ROOMS, STOREYS } from './plan.js';

/** the ground's pipes: so many go out from the plant, each with two finer ones that leave it, and the dots of each kind */
export const ROOTS = { out: 46, dots: [640, 250] } as const;
/** how many dots each of them has on a wide window; the front wall takes what its own grid needs, last */
export const DOTS = { heat: 24000, roots: ROOTS.out * (ROOTS.dots[0] + 2 * ROOTS.dots[1]), word: 13160, air: 78000, snow: 1500 };
/** dots on a way of the air: a head and what trails it */
const TRAIL = 12;
/** s it takes the opening to go from the depth of the ground to the roof, and until the last of it has gone */
export const OPENING = { from: 0.95, over: 2.4, done: 4.3 };

const shared = /* glsl */ `
uniform vec3 uView;
uniform sampler2D uRooms;
uniform sampler2D uMap;
uniform sampler2D uShot;
uniform sampler2D uFace;
uniform vec2 uLean;
uniform float uWalls;
uniform float uPick[5];
uniform float uOpen;
uniform float uGrain;
uniform float uMind;
uniform float uDawn;
uniform vec2 uSide;
uniform vec4 uBand;
uniform float uTop;
uniform float uAway;
uniform float uFall;
uniform vec4 uList;
uniform float uHeads[8];
const float SPEED = ${(1050 / OPENING.over).toFixed(1)};
const float TAU = 6.2831853;

// The drawing keeps to the window; the page has gone up under it by uTop, and at its end the drawing goes with it (uAway).
// the menu's ground: how much of the picture is left under its words
float under(vec2 p) { return mix(mix(0.45, 0.1, smoothstep(0.0, 70.0, uTop)), 1.0, smoothstep(24.0, 108.0, p.y - uAway)); }
// … and the words' that stand in the opening
float seen(vec2 p) {
	float y = p.y + uTop, high = 1.0 - smoothstep(0.0, 260.0, y - uList.y - uTop + 250.0), a = smoothstep(uSide.x - 430.0 * high, uSide.y, p.x);
	// (over the names the sky goes on, thinner and thinner, or its edge would stand there as a line)
	return a * mix(1.0, a, high) * smoothstep(uBand.x, uBand.y, y) * (1.0 - smoothstep(uBand.z, uBand.w, y)) * under(p);
}
// what is small and bright in the sky keeps clear of the words beside the building
float beside(float x) { return smoothstep(uSide.x - 50.0, uSide.y, x); }
// s since the opening passed a height of the picture
float since(float y) { return uOpen - (1130.0 - y) / SPEED; }
// and since it took a dot of the front wall with it
float loose(vec2 q) { return since(q.y) - (hash(q * 0.37) - 0.5) * 0.24 - (noise(q / 60.0) - 0.5) * 0.52; }
// The part of the picture that is the building, and how far a dot of it is on its way down to the areas' pictures
// (below 0: it still stands). Its foot goes first, in patches as large as a room.
const vec4 HOUSE = vec4(389.0, 86.0, 1531.0, 1020.0);
float falls(vec2 q) { return (uFall - 0.3 * (HOUSE.w - q.y) / (HOUSE.w - HOUSE.y) - 0.16 * noise(q / 74.0) - 0.05 * hash(q * 0.41)) / 0.49; }

// ---- tomorrow: a room is one of the mornings that may come (tomorrow.ts) ----
uniform float uDay;
uniform float uFire;
uniform vec2 uHours;
const float FLOORS[7] = float[7](${STOREYS.slice(0, 7).map(([, y]) => y.toFixed(1)).join(', ')});
// the storey a height of the picture is of
int storey(float y) { return int(clamp((y - 135.0) / 105.6, 0.0, 6.0)); }
`;

/** the photograph as it stands lit: read whole under the dots, and by each dot that leaves it */
const scene = /* glsl */ `
const vec3 NIGHT = vec3(0.0235, 0.051, 0.0863);

// a dot, or a point of the screen, takes in so many units of the picture
float wide1 = 1.0;
vec3 shot(vec2 q) {
	// Past its sides and under its foot the picture goes on, turned back on itself. Above its top there is only its last
	// row to go on with: that is taken softly, or each grain of it would stand as a line up the sky
	float top = 1.0 - smoothstep(4.0, 74.0, q.y);
	q.x = q.x < 0.0 ? -q.x : q.x > 1920.0 ? 3840.0 - q.x : q.x;
	q.y = q.y > 1078.0 ? 1078.0 - abs(mod(q.y - 1078.0 + 44.0, 88.0) - 44.0) : max(q.y, mix(3.0, 30.0, top));
	float lod = max(0.0, log2(float(textureSize(uShot, 0).x) / 1920.0 * wide1));
	return textureLod(uShot, q / vec2(1920.0, 1080.0), max(lod, top * 5.5)).rgb;
}
float within(vec2 q, vec4 b, float soft) {
	vec2 e = min(q - b.xy, b.zw - q);
	return smoothstep(-soft, soft, min(e.x, e.y));
}
// The winter sky over tomorrow: stars while it is night, and the first light of the day, lowest on the right.
vec3 sky1(vec3 c, vec2 q) {
	float low = clamp((q.y + 60.0) / 825.0, 0.0, 1.0);
	// (the stars go over with the hours, and come back with them)
	vec2 s = q + vec2(-15.0, -4.0) * uHours.y, at = floor(s / 17.0), star = (at + 0.2 + 0.6 * vec2(hash(at + 3.0), hash(at + 17.0))) * 17.0;
	float size = hash(at + 41.0);
	vec3 stars = vec3(0.78, 0.87, 1.0) * step(0.76, size) * (size - 0.6) * 2.0 * (1.0 - smoothstep(0.35, 1.2, length(s - star))) * (1.0 - smoothstep(0.1, 0.8, low)) * 0.4 * beside(uView.x + q.x * uView.z);
	// (above its top the picture has only its last row to give)
	c = mix(vec3(0.012, 0.028, 0.052), c, smoothstep(0.0, 60.0, q.y));
	// (what stands on the skyline is no part of the sky)
	float air = smoothstep(0.02, 0.1, c.b - c.r * 1.2) * (1.0 - smoothstep(0.07, 0.2, c.g)), east = mix(0.5, 1.0, smoothstep(300.0, 1750.0, q.x));
	vec3 dawn = mix(vec3(0.035, 0.075, 0.17), vec3(0.17, 0.2, 0.36), low) * mix(0.75, 1.0, east) + vec3(0.34, 0.16, 0.12) * low * low * low * east + vec3(0.5, 0.24, 0.1) * exp(-max(690.0 - q.y, 0.0) / 110.0) * east * east;
	return c * vec3(0.9, 1.0, 1.15) + stars * (1.0 - uDay) + dawn * uDay * mix(1.0, mix(0.2, 1.0, air), smoothstep(360.0, 560.0, q.y));
}
// A room on its morning. Its lamps are off. Cold, it stands in the blue of the hour, the paler the nearer to the window;
// the heating's warmth rises in it from the floor, and once it is warm it is so up to the ceiling.
vec3 morning(vec3 c, vec2 q, vec4 box, vec4 is) {
	// (the one that is looked at has run ahead to eight o'clock)
	float day = mix(uDay, 1.0, is.w), y = dot(c, vec3(0.3, 0.59, 0.11)), up = clamp((box.w - q.y) / (box.w - box.y), 0.0, 1.0);
	// (what was the brightest of it, its lamps, is hardly brighter now than the ceiling they are in)
	float g = y < 0.58 ? y : 0.58 + 0.1 * (1.0 - exp(-(y - 0.58) * 5.0));
	g *= 0.36 + 0.86 * g;
	vec3 own = mix(vec3(g), c * g / max(y, 0.02), 0.72);
	float glass = box.x < 420.0 ? exp(-(q.x - box.x) / 70.0) : box.z > 1500.0 ? exp(-(box.z - q.x) / 70.0) : 0.0;
	vec3 blue = mix(vec3(0.62, 0.8, 1.14), vec3(0.25, 0.41, 0.92), is.z);
	vec3 cold = mix(vec3(g), own, 0.4) * blue * mix(0.72, 1.2, day) * mix(1.05, 0.78, up) * (0.9 + 0.95 * glass * day) + blue * vec3(0.008, 0.014, 0.028);
	// the light of the warmth stands lowest and is brightest there
	vec3 warm = own * mix(vec3(1.78, 1.36, 0.92), mix(vec3(1.4, 1.02, 0.7), vec3(0.98, 0.65, 0.4), is.y), smoothstep(0.0, 0.92, up)) + vec3(0.05, 0.028, 0.01) * (1.0 - up);
	float wave = noise(vec2(q.x * 0.021 + box.y, uTime * 0.22)) - 0.5;
	float a = 1.0 - smoothstep(is.x - 0.34, is.x + 0.2, up + wave * 0.3);
	return mix(cold, warm, a * mix(0.6, 1.0, is.y)) * (1.0 + 0.22 * is.w);
}
// What has snowed: how much of a place is under it. It lies on the roof, on the parapet's two ends, on the plant room's roof
// and along the ground on both sides, no two hands of it as deep, and deeper by the hour.
float snowed(vec2 q) {
	float n = noise(vec2(q.x * 0.05, 3.0)) * 1.6 + noise(vec2(q.x * 0.31, 8.0)) * 0.7, x = abs(q.x - 960.0), much = mix(0.5, 1.0, clamp(uHours.x / 10.0, 0.0, 1.0));
	bool out1 = x > 571.0;
	float top = out1 ? 759.0 + 2.0 * noise(vec2(q.x * 0.011, 5.0)) : x > 542.0 && x < 561.0 ? 109.5 : q.x > 628.0 && q.x < 1291.0 ? 88.0 : 122.0;
	float deep = (out1 ? 2.4 + 2.2 * n : 1.6 + n) * much;
	return smoothstep(top - deep - 1.4, top - deep, q.y) * (1.0 - smoothstep(top + 0.6, top + (out1 ? 3.4 : 1.8), q.y)) * (out1 ? 1.0 : step(x, 567.0));
}

vec3 drawn(vec2 q) {
	int id = -1;
	if (q.x > 0.0 && q.x < 1920.0 && q.y > 0.0 && q.y < 1080.0) id = int(texelFetch(uMap, ivec2(q / 4.0), 0).r * 255.0 + 0.5) - 1;
	float in1 = 0.0, deep = 0.0;
	vec4 lamp = vec4(0.0), box = vec4(0.0);
	if (id >= 0) {
		box = texelFetch(uRooms, ivec2(id, 0), 0);
		lamp = texelFetch(uRooms, ivec2(id, 1), 0);
		vec2 e = min(q - box.xy, box.zw - q);
		in1 = smoothstep(-0.7, 0.9, min(e.x, e.y));
		// The far wall of a room moves against its front edge as the reader's place moves: whole, so that what is upright on
		// it stays upright; the side walls, the floor and the ceiling take up the difference. (The shaft and the plant are
		// full of pipes that stand near the front: they keep still.)
		deep = box.z - box.x > 97.0 && id != ${PLANT} ? min(smoothstep(0.0, 15.0, e.x), min(smoothstep(0.0, 20.0, q.y - box.y), smoothstep(0.0, 9.0, box.w - q.y))) : 0.0;
	}
	vec3 c = shot(q + uLean * deep);
	float house = max(max(within(q, vec4(391.0, 122.0, 1529.0, 894.0), 1.0), within(q, vec4(628.0, 88.0, 1291.0, 130.0), 1.0)), within(q, vec4(942.0, 880.0, 1296.0, 1019.0), 1.0));
	float ground = smoothstep(763.0, 770.0, q.y) * (1.0 - house), open = (1.0 - house) * (1.0 - ground);
	float shown = smoothstep(0.0, 0.7, since(q.y));

	// ---- the rooms ----
	vec3 dark = pow(c, vec3(1.25)) * vec3(0.16, 0.19, 0.27);
	float y = dot(c, vec3(0.3, 0.59, 0.11));
	vec3 room = mix(dark, c, lamp.x) * mix(vec3(1.0), vec3(0.34, 0.56, 0.95), min(lamp.y, 1.0) * 0.85) + lamp.y * (1.0 - 0.55 * min(lamp.x, 1.0)) * (y * y * 1.25 + y * 0.42 + 0.035) * mix(vec3(0.1, 0.4, 1.0), vec3(0.34, 0.66, 1.0), y) * 1.1;
	float walls = mix(0.34, uWalls, shown);
	vec3 solid = c * walls;
	// the heat's own light on the shaft it climbs in
	float shaft = exp(-(q.x - 1016.0) * (q.x - 1016.0) / 1156.0) * (1.0 - smoothstep(900.0, 1000.0, q.y)) * smoothstep(70.0, 130.0, q.y);
	vec3 warm = vec3(1.0, 0.2, 0.05) * mix(0.12, 1.0, smoothstep(140.0, 880.0, q.y));
	// the rooms give up their colour for the heat's (what is left of it is told by how deep its red is), and for the air's
	float grey = max(smoothstep(0.62, 1.0, uPick[2]) * 0.86, smoothstep(0.5, 1.0, uPick[4]) * 0.8);
	room = mix(room, vec3(dot(room, vec3(0.3, 0.59, 0.11))) * vec3(0.92, 0.97, 1.04), grey);
	solid = mix(solid, vec3(dot(solid, vec3(0.3, 0.59, 0.11))) * vec3(0.92, 0.97, 1.04), grey * house);
	if (box.z - box.x > 97.0 && id != ${PLANT}) room += (y * 0.8 + 0.03) * vec3(1.0, 0.16, 0.05) * exp(-abs(q.x - 1016.0) / 210.0) * exp(-(q.y - box.y) / 30.0) * uPick[2] * uPick[2] * smoothstep(0.8, 2.0, since(q.y));
	room += (y * 0.7 + 0.03) * warm * shaft * uPick[2] * smoothstep(0.4, 1.6, since(q.y)) * step(q.x, 1063.0) * step(967.0, q.x);
	float tomorrow = uPick[0];
	if (tomorrow > 0.002) {
		vec4 is = id >= 0 ? texelFetch(uRooms, ivec2(id, 2), 0) : vec4(-2.0);
		if (is.x > -1.0) room = mix(room, morning(shot(q + uLean * deep), q, box, is), tomorrow);
		else if (id == ${PLANT}) room *= mix(1.0, mix(0.34, 1.05, smoothstep(-0.1, 0.25, uFire)), tomorrow);
		else if (id >= 0) room *= mix(1.0, 0.42, tomorrow);
		// The heating comes on: its warmth climbs the pipes from the plant and runs out along every storey's floor, brightest
		// where it has just come to.
		float gone = max(uFire, 0.0) * 2300.0, floor1 = FLOORS[storey(q.y - 8.0)], up1 = gone - (893.0 - q.y), out1 = gone - (893.0 - floor1) - abs(q.x - 1016.0);
		room += (y * 0.9 + 0.02) * vec3(1.0, 0.62, 0.27) * shaft * smoothstep(0.0, 160.0, up1) * (1.0 + 1.1 * exp(-max(up1, 0.0) / 500.0)) * tomorrow * step(q.x, 1063.0) * step(967.0, q.x);
		solid = mix(solid, solid * mix(vec3(0.6, 0.72, 1.0), vec3(0.95, 1.04, 1.32), uDay), tomorrow * house);
		solid += vec3(1.0, 0.55, 0.2) * exp(-max(q.y - floor1, 0.0) / 3.4) * step(floor1 - 1.0, q.y) * smoothstep(0.0, 140.0, out1) * (0.3 + 0.75 * exp(-max(out1, 0.0) / 700.0)) * tomorrow * smoothstep(400.0, 425.0, q.x) * (1.0 - smoothstep(1495.0, 1520.0, q.x)) * step(q.y, 890.0);
	}
	c = mix(solid, room, in1);

	// ---- the ground: dark until it is opened; the pipes' warmth lies in it ----
	vec2 d = vec2(max(abs(q.x - 1119.0) - 160.0, 0.0), max(abs(q.y - 950.0) - 60.0, 0.0));
	float near = exp(-length(d * vec2(0.62, 1.0)) / 150.0);
	float soil = c.g / max(walls, 0.01);
	vec3 earth = c / max(walls, 0.01) * mix(0.05, 0.42 + 0.28 * uPick[3], shown);
	earth += soil * vec3(1.9, 0.84, 0.42) * near * near * (0.1 + 1.05 * uPick[3]) * shown;
	c = mix(c, earth * exp(-max(q.y - 1040.0, 0.0) / 150.0), ground);
	c = mix(c, c / max(walls, 0.01) * 0.8, open);

	if (tomorrow > 0.002) {
		float posts = within(vec2(abs(q.x - 960.0), q.y), vec4(545.0, 109.0, 558.0, 126.0), 0.8);
		vec3 w = mix(c, sky1(c, q), open * (1.0 - posts));
		c = mix(c, w, tomorrow * (1.0 - ground));
		c = mix(c, mix(vec3(0.24, 0.31, 0.44), vec3(0.52, 0.58, 0.72), uDay), tomorrow * snowed(q) * 0.85);
	}
	return c;
}
`;

/** the photograph under the dots */
export const back = /* glsl */ `${shared}${scene}
vec3 back(vec2 p) {
	float clear = seen(p) * uDawn;
	if (clear < 0.003) return NIGHT;
	vec2 q = (p - uView.xy) / uView.z;
	wide1 = 1.0 / (uView.z * uDpr);
	vec3 c = drawn(q);

	// ---- the front wall, until it comes away ----
	vec2 f = (q - vec2(403.0, 128.0)) / vec2(111.4, 105.7);
	if (uOpen < ${OPENING.done.toFixed(1)} && f.x > 0.0 && f.x < 10.0 && f.y > 0.0 && f.y < 6.0) {
		vec2 g = (floor((q - vec2(403.0, 128.0)) / uGrain) + 0.5) * uGrain + vec2(403.0, 128.0);
		float gone = loose(g);
		if (gone < 0.0) {
			vec2 at = vec2(21.2 + f.x * 103.7, f.y < 5.0 ? 65.0 + f.y * 92.9 : 621.0 + (f.y - 5.0) * 109.0) / vec2(1075.0, 734.0);
			vec3 wall = textureLod(uFace, at, 0.0).rgb * 1.05;
			// it comes apart into its dots before they go
			float a = smoothstep(-0.34, -0.04, gone), r = length(q - g) / uGrain;
			c = mix(mix(c * 0.4, wall, 1.0 - smoothstep(0.3, 0.52, r)), wall, 1.0 - a);
		}
	}
	// ---- and the building, once it goes itself: each patch of it is its dots a moment before they leave (ink parts) ----
	if (uFall > 0.0) {
		vec2 g = (floor((q - HOUSE.xy) / uGrain) + 0.5) * uGrain + HOUSE.xy;
		bool in2 = all(greaterThan(q, HOUSE.xy)) && all(lessThan(q, HOUSE.zw));
		float gone = falls(in2 ? g : clamp(q, HOUSE.xy, HOUSE.zw)), r = length(q - g) / uGrain;
		clear *= in2 ? mix(1.0, 1.0 - smoothstep(0.3, 0.52, r), smoothstep(-0.3, -0.05, gone)) * step(gone, 0.0) : 1.0 - smoothstep(-0.5, 0.25, gone);
	}
	return mix(NIGHT, c, clear);
}
`;

/** the dots */
export const ink = /* glsl */ `${shared}${scene}
uniform sampler2D uDoors;
uniform float uDoor[20];
uniform float uCome[5];
uniform vec4 uParts;
uniform float uStack;
uniform sampler2D uAir;
uniform vec4 uWay;
uniform float uGap;
uniform float uEnds[8];
uniform float uFrontCols;

vec2 place(vec2 q) { return uView.xy + q * uView.z; }
vec4 boxOf(int i) { return texelFetch(uRooms, ivec2(i, 0), 0); }
const vec4 NONE = vec4(0.0);

// ---- the heat: up the shaft from the plant, along each storey's ceiling, down into its rooms. None of it is lost on
// the way; its use is, and with that its colour ----
vec4 heat(inout vec2 p, float n, vec3 r, float on) {
	float q1 = hash(vec2(n * 0.0137, 3.1)), q2 = hash(vec2(n * 0.0211, 9.7)), q3 = hash(vec2(n * 0.0173, 21.3));
	float floor1 = floor(r.x * 7.0), side = q1 < 0.52 ? -1.0 : 1.0;
	float ceiling = floor1 < 6.0 ? 135.0 + floor1 * 106.0 : 772.0;
	float end = side < 0.0 ? 418.0 : 1502.0, lane = floor(r.y * 11.0);
	float x0 = 1016.0 + (lane - 5.0) * 4.6 + (q3 - 0.5) * 3.4;
	float rise = 884.0 - ceiling - 13.0;
	// where it leaves the duct
	float reach = abs(end - x0) * pow(q2, 0.8), sink = 26.0 + 46.0 * q3;
	float a = 56.0, b = a + rise * 0.5, c = b + reach * 1.5, whole = c + sink * 4.2;
	float s = fract(r.z + uTime * 78.0 / whole + q3 * 7.0) * whole;
	vec2 q;
	float use, k = 1.0;
	float wave = noise(vec2(lane * 7.3 + side, s * 0.021 - uTime * 0.6));
	if (s < a) {
		// from the heat pump, along the plant's ceiling, to the shaft
		float t = s / a;
		q = t < 0.45 ? vec2(1076.0 + (r.y - 0.5) * 24.0, mix(930.0, 893.0, t / 0.45)) : vec2(mix(1076.0, x0, (t - 0.45) / 0.55), 893.0 + (r.y - 0.5) * 9.0);
		use = 1.0;
		k = 0.62;
	} else if (s < b) {
		float u = (s - a) / rise;
		q = vec2(x0 + (noise(vec2(lane * 3.1, u * rise * 0.012 - uTime * 0.35)) - 0.5) * 11.0, 884.0 - u * rise);
		use = mix(1.0, 0.66, u * rise / 760.0);
		k = 0.3 + 0.62 * wave;
	} else if (s < c) {
		float u = (s - b) / (c - b);
		q = vec2(mix(x0, x0 + sign(end - x0) * reach, u), ceiling + 12.0 + (r.y - 0.5) * 11.0 + sin(s * 0.03 + n) * 1.4);
		use = mix(0.72, 0.02, pow(min(u * reach / 560.0, 1.0), 0.85));
		k = 0.7 + 0.5 * wave;
	} else {
		float u = (s - c) / (whole - c);
		q = vec2(x0 + sign(end - x0) * reach + (noise(vec2(n * 0.7, u * 2.0 + uTime * 0.1)) - 0.5) * 44.0 * u, ceiling + 14.0 + sink * u);
		use = mix(mix(0.72, 0.02, pow(min(reach / 560.0, 1.0), 0.85)) * 0.7, 0.0, smoothstep(0.0, 0.7, u));
		k = 0.62 * (1.0 - smoothstep(0.6, 1.0, u));
	}
	vec3 hot = vec3(1.0, 0.13, 0.03), mild = vec3(0.98, 0.3, 0.15), spent = vec3(0.5, 0.53, 0.58);
	vec3 col = use > 0.5 ? mix(mild, hot, (use - 0.5) * 2.0) : mix(spent, mild, use * 2.0);
	p = place(q);
	k *= smoothstep(0.2, 1.4, since(q.y)) * on;
	return vec4(col * k * 0.72, 0.52 + 0.1 * use);
}

// ---- the pipes in the ground, that take their way like roots ----
vec2 bent(vec2 s0, float a0, float bend, float s) {
	float h = bend * s * 0.5;
	return s0 + s * (abs(h) < 1e-3 ? 1.0 : sin(h) / h) * vec2(cos(a0 + h), sin(a0 + h));
}
vec2 waver(float k, float s) {
	return vec2(sin(s * 0.0135 + k * 2.4) * 17.0 + sin(s * 0.029 + k * 5.1) * 9.0 + sin(s * 0.071 + k * 3.7) * 2.6, 0.0) * smoothstep(0.0, 240.0, s);
}
// a pipe that goes out from the plant, at s along it
vec2 main1(float m, float s, out float a0, out float bend, out float len) {
	float side = mod(m, 3.0), u = (floor(m / 3.0) + 0.5) / ${(ROOTS.out / 3).toFixed(2)}, h = hash(vec2(m, 5.0)), h2 = hash(vec2(m, 17.0));
	vec2 s0;
	if (side > 1.5) {
		s0 = vec2(972.0 + u * 294.0, 1016.0);
		a0 = TAU * 0.25 + (0.5 - u) * 2.0 + (h - 0.5) * 0.4;
		bend = (h2 - 0.5) * 0.004;
		len = mix(170.0, 380.0, h);
	} else {
		float way = side < 0.5 ? -1.0 : 1.0;
		s0 = vec2(way < 0.0 ? 950.0 : 1288.0, 908.0 + u * 100.0);
		// the upper ones run on under the building and out beside it; the lower ones go down
		float tilt = mix(0.05, 1.0, u) + (h - 0.5) * 0.2, curl = mix(-0.0006, 0.0008, h2) - 0.0005 * (1.0 - u);
		a0 = way < 0.0 ? TAU * 0.5 - tilt : tilt;
		bend = way < 0.0 ? -curl : curl;
		len = mix(430.0, 860.0, h) * mix(1.0, 0.55, u);
	}
	float a = a0 + bend * s;
	return bent(s0, a0, bend, s) + vec2(-sin(a), cos(a)) * waver(m, s).x;
}
vec4 roots(inout vec2 p, float n, vec3 r, float on) {
	float thick = floor(${ROOTS.dots[0]}.0 * uEnds[7]), fine = floor(${ROOTS.dots[1]}.0 * uEnds[7]), most = ${ROOTS.out}.0 * thick, m, j, s, end, w, along;
	float a0, bend, len;
	vec2 q;
	float out1, a;
	if (n < most) {
		m = floor(n / thick);
		j = mod(n, thick);
		s = (j + r.x) / thick * 860.0;
		q = main1(m, s, a0, bend, len);
		if (s > len) return NONE;
		end = s / len;
		w = mix(3.4, 0.9, sqrt(end));
		a = a0 + bend * s;
		along = s;
	} else {
		// a finer one that leaves it
		float l = n - most, limb = floor(l / fine), way = mod(limb, 2.0) < 0.5 ? 1.0 : -1.0, h = hash(vec2(limb, 31.0));
		m = floor(limb / 2.0);
		j = mod(l, fine);
		s = (j + r.x) / fine * 330.0;
		main1(m, 0.0, a0, bend, len);
		float from = len * (0.2 + 0.5 * h), l1 = min(330.0, (len - from) * (0.5 + 0.4 * hash(vec2(limb, 37.0))));
		if (s > l1) return NONE;
		vec2 q0 = main1(m, from, a0, bend, len);
		float a1 = a0 + bend * from + way * (0.35 + 0.45 * h), b1 = -way * mix(0.0008, 0.0034, hash(vec2(limb, 41.0)));
		a = a1 + b1 * s;
		q = bent(q0, a1, b1, s) + vec2(-sin(a), cos(a)) * waver(limb + 200.0, s).x * 0.5;
		end = mix(from / len, 1.0, s / l1);
		w = mix(mix(3.4, 0.9, sqrt(from / len)) * 0.8, 0.7, sqrt(s / l1));
		along = from + s;
	}
	// cold down the one side of it, warm back up the other, a filament of many dots
	out1 = mod(j, 2.0);
	q += vec2(-sin(a), cos(a)) * ((out1 - 0.5) * 1.15 * w + (r.y + hash(vec2(n, 3.7)) - 1.0) * 0.8 * w);
	if (q.y < 768.0 || (q.x > 393.0 && q.x < 1527.0 && q.y < 893.0) || (q.x > 943.0 && q.x < 1295.0 && q.y < 1018.0)) return NONE;
	float band = 0.5 + 0.5 * sin(TAU * (out1 < 0.5 ? along / 250.0 - uTime * 0.2 + hash(vec2(m, 2.0)) : -along / 250.0 - uTime * 0.17 + hash(vec2(m, 8.0))));
	float glow = 0.36 + 0.62 * band * band;
	vec3 cold = mix(vec3(0.14, 0.42, 1.0), vec3(0.32, 0.62, 0.95), end), ember = mix(vec3(1.0, 0.33, 0.09), vec3(0.95, 0.52, 0.26), end);
	p = place(q);
	float k = glow * (1.0 - 0.62 * end) * (1.0 - smoothstep(0.8, 1.02, end)) * smoothstep(0.1, 1.1, since(q.y) - along / 900.0) * on;
	return vec4((out1 < 0.5 ? cold * 0.85 : ember) * k, 0.56 - 0.16 * end);
}

// ---- the word between the rooms and the office that thinks ahead: along the ceilings and the shaft ----
vec4 word(inout vec2 p, float n, vec3 r, float on) {
	if (on < 0.004) return NONE;
	int i = int(mod(n, ${ROOMS.length}.0));
	vec4 b = boxOf(i), lamp = texelFetch(uRooms, ivec2(i, 1), 0);
	if (i == ${OFFICE} || i == ${PLANT} || lamp.z + lamp.w < 0.1) return NONE;
	float per = floor((uEnds[2] - uEnds[1]) / ${ROOMS.length}.0), lane = mod(float(i) * 5.0, 13.0);
	float cx = (b.x + b.z) * 0.5, y0 = b.y + 6.0 + mod(lane, 4.0) * 1.8, xs = cx < 1015.0 ? 974.0 + lane * 2.1 : 1060.0 - lane * 1.6, yo = 459.0 + lane * 0.9;
	float d1 = abs(cx - xs), d2 = abs(y0 - yo), d3 = abs(1181.0 - xs), len = d1 + d2 + d3 + 52.0;
	float s = (floor(n / ${ROOMS.length}.0) + r.x) / per * len;
	vec2 q = s < d1 ? vec2(mix(cx, xs, s / d1), y0) : s < d1 + d2 ? vec2(xs, mix(y0, yo, (s - d1) / d2)) : s < d1 + d2 + d3 ? vec2(mix(xs, 1181.0, (s - d1 - d2) / d3), yo) : vec2(1181.0 + (lane - 6.0) * 1.7, yo + s - d1 - d2 - d3);
	float x = (uMind - 0.2) / 1.7 * (len + 60.0) - s, back1 = (uMind - 2.7) * 860.0 - (len - s);
	float a = smoothstep(0.0, 14.0, x) * exp(-max(x, 0.0) / 120.0) * lamp.z, c = smoothstep(0.0, 14.0, back1) * exp(-max(back1, 0.0) / 170.0) * lamp.w;
	p = place(q + (r.yz - 0.5) * vec2(2.2, 2.6));
	vec3 col = vec3(1.0, 0.7, 0.34) * a * 1.1 + vec3(0.2, 0.55, 1.0) * c * 1.3;
	return vec4(col * on, 0.5 + 0.24 * max(a, c));
}

// ---- the air: cold in at the windows, up where it is warmed, along the ceilings to the riser and out over the roof,
// where the wind takes it. Its ways were worked out beforehand (ways.ts): indoors a dot tells how warm it is, outdoors
// how fast ----
vec4 way(int row, int i) { int line = int(uWay.z); return texelFetch(uAir, ivec2((row % line) * int(uWay.y) + i, row / line), 0); }
// the wind: deep blue where the air stands, nearly white where it is fastest; the rooms: cold, as it should be, warm
const vec3 STILL = vec3(0.17, 0.30, 0.80), BLOWS = vec3(0.19, 0.84, 0.82), FAST = vec3(0.92, 0.99, 1.0);
const vec3 COLD = vec3(0.30, 0.62, 1.0), MILD = vec3(1.0, 0.83, 0.62), WARM = vec3(1.0, 0.60, 0.22);
vec4 air(inout vec2 p, float n, vec3 r, float on) {
	const float TRAIL = ${TRAIL}.0;
	int row = int(n / TRAIL), last = int(uWay.y) - 3;
	float j = mod(n, TRAIL);
	if (float(row) >= uWay.x || on < 0.004) return NONE;
	vec4 a = way(row, 0), b = way(row, 1);
	bool slow = b.y > 2.0;
	// each dot of the trail is where the head was a moment before
	float s = mod(uTime - a.x, uWay.w) / a.y, e = s - j * uGap * (slow ? 4.5 : 0.8) / a.y;
	if (s > 1.0 || e < 0.0) return NONE;
	float x = e * float(last), i0 = min(floor(x), float(last - 1)), f = x - i0;
	int i = int(i0) + 2;
	vec4 k1 = way(row, i), k2 = way(row, i + 1);
	if (k1.w < 0.5 || k2.w < 0.5) return NONE;
	vec4 k0 = i > 2 ? way(row, i - 1) : k1 * 2.0 - k2, k3 = i - 1 < last ? way(row, i + 2) : k2 * 2.0 - k1;
	if (k3.w < 0.5) k3 = k2 * 2.0 - k1;
	// (a curve through the samples: an eddy is round)
	vec2 q = 0.5 * (2.0 * k1.xy + (k2.xy - k0.xy) * f + (2.0 * k0.xy - 5.0 * k1.xy + 4.0 * k2.xy - k3.xy) * f * f + (3.0 * k1.xy - k0.xy - 3.0 * k2.xy + k3.xy) * f * f * f);
	bool in1 = (f < 0.5 ? k1.w : k2.w) > 3.5;
	float speed = mix(k1.z, k2.z, f), warm = mix(k1.w - (k1.w > 3.5 ? 4.0 : 2.0), k2.w - (k2.w > 3.5 ? 4.0 : 2.0), f), tail = 1.0 - j / TRAIL;
	float k = smoothstep(0.0, a.z, s) * (1.0 - smoothstep(a.w, 1.0, s)) * pow(tail, 1.25), grow = 1.0;
	vec3 col;
	if (in1) {
		warm = pow(clamp(warm, 0.0, 1.0), 1.25);
		col = warm < 0.4 ? mix(COLD, MILD, warm * 2.5) : mix(MILD, WARM, (warm - 0.4) / 0.6);
		k *= 0.86;
	} else {
		float fast = smoothstep(0.1, 1.22, sqrt(speed)), w = smoothstep(0.03, 0.6, warm);
		col = mix(fast < 0.5 ? mix(STILL, BLOWS, fast * 2.0) : mix(BLOWS, FAST, fast * 2.0 - 1.0), WARM, w);
		k *= mix(mix(0.34, 1.0, pow(fast, 0.9)), 0.85, w) * smoothstep(-335.0, -150.0, q.y);
		grow = mix(0.72, 1.2, fast);
	}
	k *= smoothstep(0.3, 1.2, since(q.y)) * on;
	p = place(q);
	// (as many ways lie over a small building as over a large one: their dots go with its size)
	return vec4(col * k, (slow ? b.y - 2.0 : b.y) * mix(0.42, 0.82, tail) * grow * clamp(sqrt(uView.z * 4.6 / uCell), 0.74, 1.4));
}

// ---- the snow of that night: in the sky and down to the ground beside the building, never before it. Far flakes are small
// and slow, near ones larger; it comes down a little faster while the hours run, and goes back up with them ----
vec4 snow(inout vec2 p, float n, vec3 r, float on) {
	if (on < 0.004) return NONE;
	float near = r.z * r.z, v = mix(7.0, 24.0, near) * (0.8 + 0.4 * r.x), high = 1110.0;
	float y = -344.0 + mod(hash(vec2(n, 2.3)) * high + uTime * v + uHours.y * v * 0.8, high);
	float x = mix(-420.0, 2340.0, hash(vec2(n, 1.1))) + sin(uTime * (0.22 + 0.3 * r.y) + n) * mix(4.0, 13.0, near) + (y + 344.0) * 0.07 * (r.x - 0.2);
	float roof = x > 622.0 && x < 1297.0 ? 84.0 : 104.0;
	if (x > 384.0 && x < 1536.0 && y > roof) return NONE;
	p = place(vec2(x, y));
	return vec4(vec3(0.74, 0.85, 1.0) * mix(0.3, 0.92, near) * (1.0 - smoothstep(748.0, 764.0, y)) * mix(0.62, 1.0, uDay) * beside(p.x) * on, mix(0.4, 1.5, near));
}

// ---- the building's own dots on their way to the areas' pictures, and those pictures as they gather ----
// from a place of the building to one of the page: down first, then across, and a little astray on the way
vec2 fall(vec2 a, vec2 b, float u, vec3 r) {
	vec2 stir = vec2(noise(a / 90.0 + vec2(uTime * 0.16, u * 2.0)), noise(a / 90.0 + vec2(7.0 + u * 2.0, uTime * 0.16))) - 0.5;
	return vec2(mix(a.x, b.x, smoothstep(0.24, 1.0, u)), mix(a.y, b.y, u * u * (2.2 - 1.2 * u))) + (stir * vec2(uStack > 0.5 ? 70.0 : 190.0, 110.0) + (r.xy - 0.5) * 34.0) * sin(u * 3.1416);
}
vec4 door(int i) { return vec4(uDoor[i * 4], uDoor[i * 4 + 1], uDoor[i * 4 + 2], uDoor[i * 4 + 3]); }
vec3 told(int i, vec2 uv, float lod) { return textureLod(uDoors, vec2((float(i) + clamp(uv.x, 0.02, 0.98)) / 5.0, uv.y), lod).rgb * 0.84; }
// the names keep their ground: what comes down behind them is hardly lit there, and none of it lies on the words that head
// the pictures (they are lit up to a little way off them)
float off(vec2 p, vec4 b) { return length(max(max(b.xy - p, p - b.zw), 0.0)); }
float quiet(vec2 p) {
	float a = mix(uStack > 0.5 ? 0.1 : 0.03, 1.0, smoothstep(2.0, 40.0, off(p, uList)));
	for (int i = 0; i < 8; i += 4) a *= smoothstep(5.0, 30.0, off(p, vec4(uHeads[i], uHeads[i + 1], uHeads[i + 2], uHeads[i + 3])));
	// (in a list the words stand on the right of the pictures)
	if (uStack > 0.5) a *= mix(1.0, mix(1.0, 0.14, smoothstep(uDoor[0] + uDoor[2], uDoor[0] + uDoor[2] + 16.0, p.x)), smoothstep(uDoor[1] - 90.0, uDoor[1] - 20.0, p.y));
	return a;
}
vec4 parts(inout vec2 p, float n, vec3 r) {
	vec2 g = (vec2(mod(n, uParts.x), floor(n / uParts.x)) + 0.5) * uGrain + HOUSE.xy;
	if (g.y > HOUSE.w) return NONE;
	float u = falls(g);
	if (u <= 0.0 || u >= 1.0) return NONE;
	vec2 of = (g - HOUSE.xy) / (HOUSE.zw - HOUSE.xy);
	// (in a list the first pictures are the ones in sight)
	int i = uStack > 0.5 ? int(r.z * 2.0) : int(min(of.x * 5.0, 4.0));
	vec4 d = door(i);
	vec2 to = uStack > 0.5 ? vec2(of.x, r.y) : vec2(fract(of.x * 5.0), mix(of.y, r.y, 0.4));
	wide1 = uGrain;
	vec3 c = drawn(g);
	float y = max(c.r, max(c.g, c.b)), at = seen(place(g));
	p = fall(place(g), d.xy + to * d.zw, u, r);
	c = mix(c * (1.3 + 0.8 * exp(-u * 14.0)), told(i, to, 2.0) * 1.2, smoothstep(0.55, 0.95, u));
	return vec4(c * at * (1.0 - smoothstep(0.62, 1.0, u)), uGrain * uView.z / uCell * mix(1.05, 0.8, u) * smoothstep(0.02, 0.16, y + 0.4 * r.z * u));
}
vec4 gather(inout vec2 p, float n, vec3 r) {
	float each = uParts.y * uParts.z;
	int i = int(n / each);
	float m = n - float(i) * each, come = uCome[i];
	if (come <= 0.0 || come >= 1.0) return NONE;
	vec2 at = vec2(mod(m, uParts.y), floor(m / uParts.y));
	vec4 d = door(i);
	vec2 to = (at + 0.5 + (r.xy - 0.5) * 0.5) * uCell, uv = to / d.zw;
	if (uv.x > 1.0 || uv.y > 1.0) return NONE;
	float u = clamp((come - 0.24 * (1.0 - uv.y) - 0.14 * noise(to / 40.0 + float(i) * 9.0) - 0.04 * r.z) / 0.5, 0.0, 1.0);
	if (u <= 0.0) return NONE;
	vec2 of = uStack > 0.5 ? vec2(uv.x, 0.7 + 0.3 * r.z) : vec2((float(i) + uv.x) / 5.0, uv.y);
	vec2 a = place(HOUSE.xy + of * (HOUSE.zw - HOUSE.xy)), b = d.xy + to;
	// (the building may be far above by then: they come in from over the window)
	a.y = max(a.y, b.y - uRes.y * 0.9);
	// (in a list each comes down its own column, beside the words)
	if (uStack > 0.5) a.x = mix(b.x, a.x, 0.16);
	p = u >= 1.0 ? b : fall(a, b, u, r);
	vec3 c = told(i, uv, 1.0);
	float y = max(c.r, max(c.g, c.b));
	c = mix(vec3(1.0, 0.72, 0.42) * (0.12 + 0.6 * y), c * 1.35, smoothstep(0.35, 0.9, u));
	return vec4(c * smoothstep(0.12, 0.5, u), mix(0.8, 1.02, u) * smoothstep(0.015, 0.12, y));
}

// ---- the front wall's dots, as they go ----
vec4 front(inout vec2 p, float n, vec3 r) {
	vec2 at = vec2(mod(n, uFrontCols), floor(n / uFrontCols));
	vec2 g = (at + 0.5) * uGrain + vec2(403.0, 128.0);
	vec2 f = (g - vec2(403.0, 128.0)) / vec2(111.4, 105.7);
	if (f.x > 10.0 || f.y > 6.0) return NONE;
	float s = loose(g), life = 0.85 + 0.9 * r.z;
	if (s < 0.0 || s > life) return NONE;
	vec3 c = textureLod(uFace, vec2(21.2 + f.x * 103.7, f.y < 5.0 ? 65.0 + f.y * 92.9 : 621.0 + (f.y - 5.0) * 109.0) / vec2(1075.0, 734.0), 1.0).rgb;
	float u = s / life;
	vec2 stir = vec2(noise(g / 46.0 + vec2(uTime * 0.7, 0.0)), noise(g / 46.0 + vec2(9.0, uTime * 0.7))) - 0.5;
	g += vec2(stir.x * 150.0 + (r.x - 0.5) * 34.0, -(60.0 + 170.0 * r.y + stir.y * 120.0) * (0.25 + 0.75 * u)) * u * u * 1.5;
	// it catches light as it comes off, and goes out on the way
	float y = max(c.r, max(c.g, c.b)), spark = exp(-s * 5.0);
	vec3 col = c * (1.25 + spark) + vec3(1.0, 0.52, 0.2) * (0.1 + 0.55 * step(0.86, r.x)) * (0.35 + spark) * (0.4 + y);
	p = place(g);
	return vec4(col * (1.0 - u) * (1.0 - u), 1.05 * (1.0 - 0.6 * u) * uGrain * uView.z / uCell);
}

vec4 ink(inout vec2 p, vec2 cell, vec3 r) {
	float n = cell.y * 256.0 + cell.x;
	vec4 o;
	if (n < uEnds[0]) o = heat(p, n, r, uPick[2]);
	else if (n < uEnds[1]) o = roots(p, n - uEnds[0], r, uPick[3]);
	else if (n < uEnds[2]) o = word(p, n - uEnds[1], r, uPick[1]);
	else if (n < uEnds[3]) o = air(p, n - uEnds[2], r, uPick[4]);
	else if (n < uEnds[4]) o = snow(p, n - uEnds[3], r, uPick[0]);
	else if (n < uEnds[5]) o = parts(p, n - uEnds[4], r);
	else if (n < uEnds[6]) o = gather(p, n - uEnds[5], r);
	else o = front(p, n - uEnds[6], r);
	if (o.a <= 0.0) return NONE;
	if (n >= uEnds[4] && n < uEnds[6]) {
		o.rgb *= under(p) * quiet(p);
		return o;
	}
	// (what falls and blows keeps clear of the menu, and goes with the part of the building it is in)
	o.rgb *= seen(p) * uDawn * mix(0.3, 1.0, smoothstep(34.0, 92.0, p.y - uAway));
	if (uFall > 0.0) o.rgb *= 1.0 - smoothstep(-0.25, 0.05, falls(clamp((p - uView.xy) / uView.z, HOUSE.xy, HOUSE.zw)));
	return o;
}
`;
