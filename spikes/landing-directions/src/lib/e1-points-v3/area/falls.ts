// How much usefulness (exergy) goes into three ways of keeping a room warm, for 100 of heat that the room gets, and
// where on its way it is used up. Out of doors it is 0 °C, in the room 20 °C.
const K = 273.15, OUT = 0, ROOM = 20;
/** °C: the flame of a gas boiler, the wire of an electric heater, and how much the water of the heating cools in a room */
export const FLAME = 1750, WIRE = 500;
const DROP = 5;
/** the usefulness of gas for 1 of its heat (methane, the water it makes counted as steam) */
const GAS = 1.037;
/** of 100 of heat at `t` °C, how much is of use; and of heat given off all the way from `b` down to `a` */
const at = (t: number) => 100 * (1 - (OUT + K) / (t + K));
const from = (a: number, b: number) => 100 * (1 - ((OUT + K) * Math.log((b + K) / (a + K))) / (b - a));

/** what is left of 100 where the grade of the heat has a name: the levels of the picture */
export const GRADE = { full: 100, flame: from(OUT, FLAME), wire: at(WIRE), room: at(ROOM), out: 0 };
export const grade = (water: number) => from(water - DROP, water);

/** heat for the water from 1 of the heat in the gas: where it comes back cooler than 57 °C, some of that in the steam too */
const boiler = (water: number) => 0.97 + (Math.max(0, 57 - (water - DROP)) / 27) * 0.1;
/** heat for 1 of electricity: 49 % of what could be had between the air it cools to −6 °C and the heat it makes 2 °C over the water */
export const lift = (water: number) => (0.492 * (water + 2 + K)) / (water + 2 + 6);

/** Of what goes in, how much is left after each of the places where some is used up, down to what the room gets, in
 *  whole numbers: for each is a thread. What is used up at a place is the difference. */
export type Fall = readonly number[];
export type Three = { readonly boiler: Fall; readonly heater: Fall; readonly pump: Fall; /** of the room's 100 of heat, how much comes from out of doors */ readonly fetched: number };
export function falls(water: number): Three {
	const w = grade(water), { full, flame, wire, room } = GRADE, heat = 100 / boiler(water), power = 100 / lift(water), whole = (...left: number[]): Fall => left.map(Math.round);
	return { boiler: whole(heat * GAS, (heat * flame) / 100, w, room), heater: whole(full, wire, room), pump: whole(power, w, room), fetched: 100 - Math.round(power) };
}
