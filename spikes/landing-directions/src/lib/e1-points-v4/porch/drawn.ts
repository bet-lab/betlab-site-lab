// The lab's lit hall at night, drawn in the site's dots (dots/field.ts): the glass room the landing's last place begins
// in, seen from the plaza in front of it, with its two doors. Every dot looks along its own ray: at the wet ground, the
// concrete, the glass with its bars, or through the glass at the room behind it (its walls, its table and who sits there
// are the photograph's, laid on planes at their own depth, so they move against the bars as the reader's place moves).
// What the reader changes is drawn, not photographed: the lamps, the doors, and all that follows from them.
//
// Units: a pixel of the photograph at the plane of the glass (42 to a metre); y goes down, z into the room.

/** where the photograph was taken from, and how far from the glass */
export const TAKEN = { x: 660, y: 528, z: -1000 } as const;
/** the ground before the glass */
export const GROUND = 585;
/** the bays the two doors stand in, from post to post */
export const DOORS = [[177.3, 219.5], [546.8, 589]] as const;
/** the five rows of lamps across the ceiling */
export const LAMPS = [177, 274.25, 371.5, 468.75, 566] as const;

const scene = /* glsl */ `
uniform sampler2D uFace;
uniform sampler2D uRoom;
uniform sampler2D uDesk;
// (a phone shows the two doors one over the other: the second view starts at uSplit)
uniform vec3 uCam;
uniform vec3 uLens;
uniform vec3 uCam2;
uniform vec3 uLens2;
uniform float uSplit;
// (on a low one the hall reaches up behind the title: from where it may be lit, how much it matters, and how soon the
// second part comes out of the dark, px)
uniform vec3 uHead;
uniform float uLamp[5];
uniform vec2 uDoor;
uniform float uFade;
uniform vec4 uDark;
uniform vec3 uWords;
uniform float uTop;
vec3 cam, lens;
// how far a place of the wet ground stands in an open door's light
float streak;
const vec2 AXIS = vec2(${TAKEN.x}.0, ${TAKEN.y}.0);
const float BACK = 541.0, TABLE = 133.0, FRONT = -73.0, CEIL = 405.2, GROUND = ${GROUND}.0, TOP = 391.6, LEFT = 115.6, RIGHT = 640.0;
const float G0 = 124.5, G1 = 637.0, RAIL = 490.7, STEP = 46.185, POST = 129.15;
const vec3 SKY = vec3(0.0235, 0.051, 0.0863);

// where a place of the scene is in the photograph
vec2 shot(vec3 q) { return AXIS + (q.xy - AXIS) * 1000.0 / (1000.0 + q.z); }
vec3 face(vec2 q) { return textureLod(uFace, vec2(clamp(q.x, 1.0, 1342.0), clamp(q.y, 1.0, 638.0)) / vec2(1344.0, 640.0), 0.0).rgb; }
vec3 hall(vec2 q) { return textureLod(uRoom, (clamp(q, vec2(131.0, 393.0), vec2(624.0, 587.0)) - vec2(120.0, 392.0)) / vec2(526.667, 198.0), 0.0).rgb; }
float sq(float x) { return x * x; }

// how much of the hall's light there is at a place along it: each lamp gives its own share
float lit(float x, float w) {
	float a = 0.0, b = 0.0001;
	for (int j = 0; j < 5; j++) {
		float g = exp(-sq((x - 177.0 - 97.25 * float(j)) / w));
		a += g * uLamp[j];
		b += g;
	}
	return a / b;
}

// ---- the room behind the glass: q where the ray passes the glass, m how it goes on (units across for one inwards) ----
vec3 room(vec2 q, vec2 m) {
	if (q.y < 415.0) return hall(q) * mix(0.35, 1.0, lit(q.x, 74.0));
	float z = BACK;
	int on = 0;
	float t = m.x < 0.0 ? (LEFT - q.x) / m.x : m.x > 0.0 ? (RIGHT - q.x) / m.x : 1e6;
	if (t < z) { z = t; on = m.x < 0.0 ? 1 : 2; }
	t = m.y < 0.0 ? (CEIL - q.y) / m.y : m.y > 0.0 ? (GROUND - q.y) / m.y : 1e6;
	if (t < z) { z = t; on = m.y < 0.0 ? 3 : 4; }
	vec3 at = vec3(q + m * z, z);
	vec2 u = shot(at);
	vec3 c = hall(on == 2 ? vec2(612.0, u.y) : u) * (on == 2 ? 0.86 : 1.0);
	float l = lit(at.x, on == 0 ? 62.0 : 70.0);
	c *= l;
	if (on == 3) {
		// the lamps themselves
		float j = clamp(round((at.x - 177.0) / 97.25), 0.0, 4.0), i = clamp(round((at.z - 158.6) / 140.7), 0.0, 2.0);
		vec3 lamp = vec3(177.0 + 97.25 * j, CEIL, 158.6 + 140.7 * i);
		vec2 d = (u - shot(lamp)) / vec2(4.0, 1.5);
		c += vec3(1.5, 1.32, 1.02) * (1.0 - smoothstep(0.6, 1.35, length(d))) * uLamp[int(j)];
	}
	// the tables, the chairs, and the one who is still at work
	if (z > TABLE) {
		vec3 b = vec3(q + m * TABLE, TABLE);
		vec2 v = (shot(b) - vec2(423.333, 526.667)) / vec2(123.333, 56.0);
		if (v.x > 0.004 && v.x < 0.99 && v.y > 0.004 && v.y < 0.99) {
			float a = textureLod(uDesk, vec2(0.5 + v.x * 0.5, v.y), 0.0).r;
			c = mix(c, textureLod(uDesk, vec2(v.x * 0.5, v.y), 0.0).rgb * lit(b.x, 66.0), a);
		}
	}
	return c;
}

// ---- the bars of the glass wall: rgb and how much they cover; e is half a dot ----
vec4 bars(vec2 q, vec2 m, float e, float l) {
	vec2 far = q + m * 9.0, lo = min(q, far), hi = max(q, far);
	vec3 c = vec3(0.0);
	float a = 0.0, k = floor((q.x - POST) / STEP);
	bool door1 = q.x > 175.3 && q.x < 221.5, door2 = q.x > 544.8 && q.x < 591.0, low = q.y > RAIL;
	for (float j = 0.0; j < 2.0; j++) {
		float x = POST + STEP * (k + j);
		if (x < 120.0 || x > 640.0) continue;
		float side = (1.0 - smoothstep(2.1 - e, 2.1 + e, max(lo.x - x, x - hi.x))), front = (1.0 - smoothstep(2.1 - e, 2.1 + e, abs(q.x - x)));
		c = mix(c, mix(vec3(0.2, 0.155, 0.11) * l, vec3(0.05, 0.046, 0.046), front), side);
		a = max(a, side);
	}
	float side = (1.0 - smoothstep(1.8 - e, 1.8 + e, max(lo.y - RAIL, RAIL - hi.y))), front = (1.0 - smoothstep(1.8 - e, 1.8 + e, abs(q.y - RAIL)));
	c = mix(c, mix(vec3(0.2, 0.155, 0.11) * l, vec3(0.05, 0.046, 0.046), front), side);
	a = max(a, side);
	float rim = max((1.0 - smoothstep(395.0 - e, 395.0 + e, q.y)), door1 || door2 ? 0.0 : smoothstep(581.4 - e, 581.4 + e, q.y));
	c = mix(c, vec3(0.05, 0.046, 0.046), rim);
	return vec4(c, max(a, rim));
}

// ---- a door: its leaf turns on its hinge, out over the plaza ----
vec4 leaf(int i, vec2 q, vec2 m, float e, out float glass) {
	float way = i == 0 ? 1.0 : -1.0, hinge = i == 0 ? 177.3 : 589.0, turn = uDoor[i] * 1.38;
	vec2 d = vec2(way * cos(turn), -sin(turn));
	glass = 0.0;
	float s = (hinge - q.x) / (d.y * m.x - d.x), z = s * d.y, y = q.y + m.y * z;
	if (s < 0.0 || s > 42.2 || y < 492.4 || y > 585.5) return vec4(0.0);
	float frame = max(max((1.0 - smoothstep(6.4 - e, 6.4 + e, s)), smoothstep(36.0 - e, 36.0 + e, s)), max((1.0 - smoothstep(499.0 - e, 499.0 + e, y)), smoothstep(577.0 - e, 577.0 + e, y)));
	float l = lit(hinge + way * 21.0, 60.0);
	vec3 c = mix(vec3(0.052, 0.048, 0.048), vec3(0.3, 0.225, 0.15) * l, 0.6 * sin(turn));
	// (the handle)
	float grip = (1.0 - smoothstep(1.3 - e, 1.3 + e, abs(y - 544.5))) * smoothstep(29.0, 30.5, s) * (1.0 - smoothstep(39.0, 40.5, s));
	c = mix(c, vec3(0.05) + vec3(0.6, 0.52, 0.42) * l, grip);
	glass = 1.0 - max(frame, grip);
	return vec4(c, max(frame, grip));
}

// ---- the front of the hall as the wet ground gives it back: no depth, only its light ----
vec3 mirrored(vec2 q) {
	if (q.x < G0 || q.x > G1 || q.y < TOP) {
		vec3 c = face(shot(vec3(q, FRONT)));
		return q.x > 655.0 ? face(vec2(q.x, max(q.y, 300.0))) : c * mix(0.6, 1.0, lit(q.x, 90.0));
	}
	vec4 b = bars(q, vec2(0.0), 1.6, 1.0);
	vec3 c = hall(q) * lit(q.x, 62.0);
	for (int i = 0; i < 2; i++) {
		float x0 = i == 0 ? 175.3 : 544.8;
		if (q.y > RAIL && q.x > x0 && q.x < x0 + 46.2) {
			float frame = max((1.0 - smoothstep(6.0, 8.0, min(q.x - x0, x0 + 46.2 - q.x))), smoothstep(576.0, 578.0, q.y));
			b.a = max(b.a, frame * (1.0 - uDoor[i]));
			c *= 1.0 + 0.45 * uDoor[i];
		}
	}
	return mix(c, b.rgb, b.a);
}

vec3 plaza(vec3 g, vec3 rd, vec3 r, float px) {
	float away = -g.z;
	// tiles of 90 by 45 cm, laid in rows
	float row = floor(g.z / 19.0), col = floor(g.x / 38.0 + 0.5 * mod(row, 2.0));
	vec2 in1 = vec2(fract(g.x / 38.0 + 0.5 * mod(row, 2.0)) * 38.0, fract(g.z / 19.0) * 19.0);
	float own = hash(vec2(col, row) + 7.0);
	float deep = px * sq(g.z - cam.z) / (lens.z * (GROUND - cam.y)), wide = px * (g.z - cam.z) / lens.z;
	float joint = max((1.0 - smoothstep(0.0, 0.9 + deep * 0.5, min(in1.y, 19.0 - in1.y))) * min(1.0, 2.6 / deep), (1.0 - smoothstep(0.0, 0.7 + wide * 0.5, min(in1.x, 38.0 - in1.x))) * min(1.0, 2.4 / wide) * 0.8);
	float wet = mix(0.35, 1.0, smoothstep(0.28, 0.72, noise(g.xz / vec2(74.0, 34.0)) * 0.7 + noise(g.xz / vec2(17.0, 9.0) + 40.0) * 0.3)) * mix(0.72, 1.0, own);
	// the light that falls on it out of the hall
	float l = lit(g.x, 74.0 + 0.3 * away), near = 1.0 / (1.0 + pow(max(away - 60.0, 0.0) / 150.0, 1.5));
	float over = smoothstep(G0 - 60.0 - away * 0.3, G0 + 30.0, g.x) * (1.0 - smoothstep(G1 - 30.0, G1 + 60.0 + away * 0.3, g.x));
	vec3 c = vec3(0.2, 0.138, 0.086) * l * near * over * mix(0.8, 1.15, own);
	for (int i = 0; i < 2; i++) {
		float x = i == 0 ? 198.4 : 567.9;
		c += vec3(0.42, 0.3, 0.18) * uDoor[i] * exp(-sq((g.x - x) / (24.0 + away * 0.22))) * exp(-away / 170.0) * mix(0.75, 1.15, own);
	}
	c += SKY * 0.5;
	// what it gives back: rough, so every dot looks a little up or down of where a mirror would show it
	vec3 up = vec3(rd.x, -rd.y, rd.z);
	float rough = mix(1.5, 0.6, wet);
	up.y *= max(0.05, 1.0 + (r.x - 0.42) * rough + (noise(g.xz / vec2(9.0, 5.0)) - 0.5) * 0.5);
	up.x += (r.y - 0.5) * 0.022 * rough * rd.z;
	vec2 q = g.xy + up.xy / up.z * away;
	float gives = 0.1 + 0.9 * pow(1.0 - min(1.0, rd.y / length(rd)), 5.0);
	for (int i = 0; i < 2; i++) {
		float x0 = i == 0 ? 177.3 : 546.8;
		streak = max(streak, uDoor[i] * smoothstep(-6.0, 5.0, min(q.x - x0, x0 + 42.2 - q.x)));
	}
	c += mirrored(q) * gives * wet * (0.62 + 0.85 * streak);
	return c * (1.0 - 0.6 * joint);
}

vec3 look(vec2 p, vec3 r) {
	vec3 rd = vec3((p - lens.xy) / lens.z, 1.0);
	float e = 0.5 * uCell / (lens.z / -cam.z) * 0.9;
	vec2 q = cam.xy - rd.xy * cam.z, f = q + rd.xy * FRONT;
	vec3 c;
	float through = 1.0;
	vec3 before = vec3(0.0);
	for (int i = 0; i < 2; i++) {
		float glass;
		vec4 d = uDoor[i] > 0.001 ? leaf(i, q, rd.xy, e, glass) : vec4(0.0);
		if (uDoor[i] <= 0.001) glass = 0.0;
		before += through * d.rgb * d.a;
		through *= (1.0 - d.a) * mix(1.0, 0.84, glass);
		before += vec3(0.02, 0.026, 0.034) * glass * uDoor[i];
	}
	bool open = f.x > G0 && f.x < G1 && f.y > TOP;
	if (rd.y > 0.0 && (f.y > GROUND || (open && q.y > GROUND))) {
		float t = (GROUND - cam.y) / rd.y;
		vec3 g = cam + rd * t;
		c = plaza(g, rd, r, uCell);
	} else if (open) {
		if (q.y < TOP) {
			vec3 s = vec3(f + rd.xy * ((TOP - f.y) / rd.y), FRONT + (TOP - f.y) / rd.y);
			c = face(shot(s)) * (lit(s.x, 80.0) + vec3(0.1, 0.13, 0.18));
		} else if (q.x < G0 || q.x > G1) {
			float x = q.x < G0 ? G0 : G1, z = FRONT + (x - f.x) / rd.x;
			c = face(shot(vec3(G0, cam.y + rd.y * (z - cam.z), z))) * (lit(x, 80.0) + vec3(0.13, 0.17, 0.24)) * (q.x < G0 ? 1.0 : 0.8);
		} else {
			c = room(q, rd.xy);
			float l = lit(q.x, 60.0);
			// the night stands in the glass where the hall is dark
			bool d1 = q.x > 177.3 && q.x < 219.5, d2 = q.x > 546.8 && q.x < 589.0;
			float gone = q.y > RAIL ? (d1 ? uDoor.x : d2 ? uDoor.y : 0.0) : 0.0;
			c = mix(c * vec3(0.94, 0.95, 0.94) + vec3(0.012, 0.017, 0.024) * (1.3 - l), c * 1.05, gone);
			for (int i = 0; i < 2; i++) {
				if (uDoor[i] > 0.001) continue;
				float glass;
				vec4 d = leaf(i, q, rd.xy, e, glass);
				c = mix(c, d.rgb, d.a);
			}
			vec4 b = bars(q, rd.xy, e, l);
			c = mix(c, b.rgb, b.a);
		}
	} else if (f.x < 655.0 && f.y > 366.4) {
		vec3 k = face(shot(vec3(f, FRONT)));
		float warm = clamp((k.r - k.b) / max(k.r, 0.03) * 2.4 - 0.45, 0.0, 1.0);
		c = k * mix(1.0, lit(clamp(f.x, 150.0, 600.0), 90.0), warm * 0.8);
	} else {
		vec3 s = cam + rd * (3000.0 - cam.z);
		vec2 u = shot(s);
		if (u.y > 350.0 && u.x < 667.0) u.x = 667.0 + (667.0 - u.x) * 0.1;
		c = face(u);
	}
	return before + c * through;
}
`;

export const ink = /* glsl */ `${scene}
vec4 ink(inout vec2 p, vec2 cell, vec3 r) {
	bool second = p.y >= uSplit;
	cam = second ? uCam2 : uCam;
	lens = second ? uLens2 : uLens;
	streak = 0.0;
	vec3 c = look(p, r);
	// the words' ground: the light out of an open door runs on past them (uWords.z: how far, px)
	float down = p.y - lens.y - lens.z * (GROUND - cam.y) / -cam.z;
	c *= mix(1.0 - uDark.z, 1.0, smoothstep(uDark.x, uDark.y, p.x)) * (1.0 - uDark.w * smoothstep(uWords.x, uWords.y, down) * (1.0 - streak * (1.0 - smoothstep(uWords.z * 0.35, uWords.z + 0.01, down))));
	// (and the menu's, wherever the page stands, and between a phone's two parts)
	float menu = smoothstep(46.0, 122.0, p.y - uTop);
	c = min(c, vec3(0.3 + 4.0 * menu));
	c *= mix(mix(0.14, 0.1, min(1.0, uTop / 80.0)), 1.0, menu) * smoothstep(0.0, second ? uHead.z : 40.0, abs(p.y - uSplit)) * (1.0 - 0.86 * uHead.y * (1.0 - smoothstep(uHead.x - 14.0, uHead.x + 34.0, p.y)));
	float y = dot(c, vec3(0.3, 0.59, 0.11));
	return vec4(c * mix(1.5, 1.2, smoothstep(0.25, 0.8, y)) * uFade, mix(0.62, 1.04, smoothstep(0.02, 0.5, y)));
}
`;
