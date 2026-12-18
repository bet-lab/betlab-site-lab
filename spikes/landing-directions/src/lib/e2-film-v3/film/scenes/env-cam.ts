// The room of the environment frame, in metres, as the photograph's camera sees it: what the
// trial versions of the frame need before (and without) the air itself (env-room.ts).
//
// The camera was found from the photograph's own lines (the back wall's floor and ceiling, the
// corner, the window's head and track): its focal length, where it looks, its height. With it a
// point in the room has its place on the photograph, and a point on the photograph its ray.
// Room axes: X along the back wall (to the right), Y up from the floor, Z from the camera toward
// the back wall. The camera stands at (0, CAM.h, 0).

export const CAM = { f: 1.5023, yaw: (18.2134 * Math.PI) / 180, cy: 0.4237, roll: (1.4966 * Math.PI) / 180, h: 1.1819 };
/** The back wall (Z), the window wall (X), the ceiling (Y). */
export const ROOM = { D: 9.6178, R: 4.6141, H: 2.5 };
/** The open part of the door to the balcony, on the window wall: from Z0 to Z1, up to its head. */
export const GAP = { z0: 8.1, z1: 9.0, top: 2.33 };
/** Where the person sits and the desk and lamp stand (boxes: x0, x1, y0, y1, z0, z1). */
export const PERSON = [1.75, 2.15, 0.42, 1.18, 7.85, 8.42] as const;
export const DESK = [1.3, 2.45, 0.62, 0.72, 8.2, 8.9] as const;
export const LAMP = [1.42, 0.95, 8.62] as const;

const sy = Math.sin(CAM.yaw);
const cyw = Math.cos(CAM.yaw);
const cr = Math.cos(CAM.roll);
const sr = Math.sin(CAM.roll);

/** A room point on the 16:9 photograph (x, y in 0..1 from its top left) and its depth along the view. */
export function project(x: number, y: number, z: number, out: Float32Array | number[] = [0, 0, 0], o = 0) {
	const dy = y - CAM.h;
	const xc = x * cyw - z * sy;
	const zc = x * sy + z * cyw;
	const u = (CAM.f * xc) / zc;
	const v = (-CAM.f * dy) / zc;
	out[o] = 0.5 + u * cr - v * sr;
	out[o + 1] = CAM.cy + (u * sr + v * cr) / 0.5625;
	out[o + 2] = zc;
	return out;
}

/** The same camera as GLSL: the ray through a point of the wide photograph, in room axes. */
export const camGLSL = () => `
const float CAM_F = ${CAM.f.toFixed(5)};
const float CAM_SY = ${sy.toFixed(6)};
const float CAM_CY = ${cyw.toFixed(6)};
const float CAM_CR = ${cr.toFixed(6)};
const float CAM_SR = ${sr.toFixed(6)};
const float CAM_V = ${CAM.cy.toFixed(5)};
const vec3 CAM_O = vec3(0.0, ${CAM.h.toFixed(5)}, 0.0);
const float ROOM_D = ${ROOM.D.toFixed(5)};
const float ROOM_R = ${ROOM.R.toFixed(5)};
vec3 roomRay(vec2 w) {
	float dx = w.x - 0.5, dy = (w.y - CAM_V) * 0.5625;
	float u = dx * CAM_CR + dy * CAM_SR, v = -dx * CAM_SR + dy * CAM_CR;
	vec3 fwd = vec3(CAM_SY, 0.0, CAM_CY), right = vec3(CAM_CY, 0.0, -CAM_SY);
	return normalize(fwd + right * (u / CAM_F) - vec3(0.0, 1.0, 0.0) * (v / CAM_F));
}`;

// The grid: the room from its left side (hidden behind the door frame) to the window wall, floor
// to ceiling, and from the open side behind the camera's view to the back wall.
export const G = { nx: 24, ny: 12, nz: 26, x0: -0.6, z0: 4.0 };
