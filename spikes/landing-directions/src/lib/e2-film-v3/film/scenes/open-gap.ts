// The air in the opening's double-skin tower (open-tower.ts): how a facade of two skins is run through the year.
//
// Summer: the blinds are lowered in the gap between the skins and catch the sun before it reaches the rooms. The vents at the
// foot (the louvres over the lobby) and at the top (the louvres under the roof) are open, so the air the blinds warm rises
// through the gap and leaves at the top, taking the sun's heat with it before it reaches the inner skin.
//
// Winter: the vents are shut and the blinds are up, so the sun reaches the rooms. The gap's air does not leave: it is warmed by
// what the two skins take up of the sun and stays, a buffer between the rooms and the street.
//
// The model is one-dimensional along the gap's height, per metre of facade, each face solved on its own with the sun on it at
// the hour and day (ASHRAE's clear sky). Open, the flow and the temperatures are solved together. Shut, nothing flows in or out:
// the gap's air sits at the balance of the sun's heat it takes up and what it gives the street through the outer skin and the
// rooms through the inner (the same at every height: the model has no layering of warm air under the shut top).

// The tower: sixteen storeys of gap above the intake, the exhaust band one storey more, 4 m each; each face 36 m wide; the gap
// 0.9 m deep.
const STOREY = 4;
export const GAP_H = 16 * STOREY;
export const FACE_H = 17 * STOREY;
export const FACE_W = 36;
const DEPTH = 0.9;
// The skins: the inner a low-e double glazing, the outer a single clear pane, its film on the gap's side in series with the
// street's; the louvre bands and the gratings at each floor.
const U_IN = 1.8;
const FILM_GAP = 3.5;
const FILM_STREET = 20;
const U_OUT = 1 / (1 / FILM_GAP + 1 / FILM_STREET);
const FREE = 0.5;
const CD = 0.6;
const GRATINGS = 16;
const G = 9.81;
const CP = 1006;
const RHO = 1.2;
const LAT = 37.57;
const LON = 126.98;
const RIGHT_AZ = 165;
const LEFT_AZ = 255;

/** Of the sun on a face, what the gap's air takes up. Blinds lowered: through the outer pane (0.8), on the blinds (0.5), to the
 *  air (0.7). Blinds raised: of the 0.1 the outer pane takes up, the share its film on the gap's side takes; and of the 0.8 that
 *  reaches the inner skin, the 0.25 it takes up, half of it given to the gap. */
export const BLINDS_DOWN = 0.8 * 0.5 * 0.7;
export const BLINDS_UP = 0.1 * (FILM_GAP / (FILM_GAP + FILM_STREET)) + 0.8 * 0.25 * 0.5;

/** A day of the frame: the date (day of the year), the clock (Korean time, hours), the street's and the rooms'
 *  temperatures, ASHRAE's clear-sky coefficients for the month (A W/m², B, C) and what the gap's air takes up of
 *  the sun (BLINDS_DOWN or BLINDS_UP). */
export type Day = { doy: number; clock: number; street: number; room: number; a: number; b: number; c: number; gain: number };

/** The sun's height and bearing (degrees) at a day and Korean clock time. */
const sunAt = (doy: number, clock: number) => {
	const B = (2 * Math.PI * (doy - 81)) / 364;
	const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
	const solar = clock + (4 * (LON - 135) + eot) / 60;
	const r = Math.PI / 180;
	const dec = 23.45 * Math.sin((2 * Math.PI * (284 + doy)) / 365) * r;
	const h = 15 * (solar - 12) * r;
	const la = LAT * r;
	const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(h));
	const az = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(la) - Math.tan(dec) * Math.cos(la)) / r + 180;
	return { alt: alt / r, az };
};
/** The sun on a vertical face (W/m²): the beam at its angle, half the sky's diffuse light, the ground's reflection. */
const onFace = (d: Day, faceAz: number) => {
	const { alt, az } = sunAt(d.doy, d.clock);
	const r = Math.PI / 180;
	const s = Math.sin(alt * r);
	const dni = d.a * Math.exp(-d.b / s);
	const dh = d.c * dni;
	const cos = Math.cos(alt * r) * Math.cos((az - faceAz) * r);
	return dni * Math.max(cos, 0) + 0.5 * dh + 0.2 * (dni * s + dh) * 0.5;
};

/** The temperature the gap's air would come to if it stayed: the balance of the sun's heat q (W/m² to the air)
 *  with the street through the outer skin and the rooms through the inner. */
const balance = (street: number, room: number, q: number) => (U_IN * room + U_OUT * street + q) / (U_IN + U_OUT);

/** A face's gap with its vents open: the flow (m/s), the length over which the air takes up its heat (m), and its temperature
 *  at the top (°C). */
const vented = (street: number, room: number, q: number) => {
	let v = 0.3;
	let lam = 1;
	let top = street;
	const eq = balance(street, room, q);
	for (let i = 0; i < 200; i++) {
		const m = RHO * v * DEPTH;
		lam = (m * CP) / (U_IN + U_OUT);
		top = eq + (street - eq) * Math.exp(-GAP_H / lam);
		const mean = eq + ((street - eq) * lam * (1 - Math.exp(-GAP_H / lam))) / GAP_H;
		const dp = RHO * G * (((mean - street) / (mean + 273.15)) * GAP_H + ((top - street) / (top + 273.15)) * (FACE_H - GAP_H));
		const k = 2 * (DEPTH / (CD * FREE)) ** 2 + GRATINGS;
		v = 0.5 * v + 0.5 * Math.sqrt(Math.max((2 * dp) / (RHO * k), 1e-6));
	}
	return { v, lam, top };
};

/** The tower's two faces on a day, the left (toward the west) and the right (toward the south): their gaps with the vents open,
 *  and what the air in them comes to with the vents shut (°C). */
export const facesOn = (d: Day) => {
	const of = (az: number) => {
		const q = d.gain * onFace(d, az);
		return { ...vented(d.street, d.room, q), shut: balance(d.street, d.room, q) };
	};
	return { L: of(LEFT_AZ), R: of(RIGHT_AZ) };
};

/** The air between the skins of both faces together (°C) on a day: with the vents open, what leaves at the top (each
 *  face's counting by how much of it flows); with them shut, what it comes to. */
export const gapAir = (d: Day) => {
	const { L, R } = facesOn(d);
	return { open: (L.v * L.top + R.v * R.top) / (L.v + R.v), shut: (L.shut + R.shut) / 2 };
};

// A clear summer midday: 21 July at 12:40, the sun due south and 73° up (Seoul); the street at 31 °C (a clear
// day in late July), the rooms held at 26 °C; July's clear-sky coefficients; the blinds lowered.
export const SUMMER_DAY: Day = { doy: 202, clock: 12 + 40 / 60, street: 31, room: 26, a: 1085, b: 0.207, c: 0.136, gain: BLINDS_DOWN };
// A clear winter midday: 21 December at 12:32, the sun due south and 29° up; the street at 2 °C, the rooms
// held at 22 °C; December's coefficients; the blinds raised.
export const WINTER_DAY: Day = { doy: 355, clock: 12 + 32 / 60, street: 2, room: 22, a: 1233, b: 0.142, c: 0.057, gain: BLINDS_UP };
