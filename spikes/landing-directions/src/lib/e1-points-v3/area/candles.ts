// The sums under the candles. Out of doors it is 0 °C, and a room loses 49 W for every degree it is warmer than that:
// 980 W at 20 °C. A candle stands for the usefulness (exergy) of the paraffin it burns: 77 W of heat (Hamins, Bundy and
// Dillon 2005: 77 ± 9 W), 1.069 times as much in usefulness. As much of it is taken as gas or as electricity and used
// in one way or another; the fewer candles it takes to keep the room at 20 °C, the less usefulness is used up.
import { clamp } from './math.js';

const T0 = 273.15, LOSS = 49;
/** °C at which the room is warm, and from which on it is so to whoever lives there */
export const WARM = 20;
/** the usefulness of a candle, W; of natural gas for every W of heat it gives; what of that heat a boiler brings into the room */
const CANDLE = 77 * 1.069, GAS = 1.037, BOILER = 0.95;
/** heat a heat pump gives for every W of electricity: at 0 °C out of doors, into water of 35 °C, 49 % of what could be had at best */
const PUMP = (0.492 * (35 + 2 + T0)) / (35 + 2 + 6);

/** the ways of using them, as they stand in the row to choose from */
export const WAYS = ['boiler', 'heater', 'pump'] as const;
export const PUMPS = 2;
/** °C that a candle warms the room by; of that, what is the heat of the electricity itself */
export const RISE = [((CANDLE / GAS) * BOILER) / LOSS, CANDLE / LOSS, (CANDLE * PUMP) / LOSS] as const;
export const OWN = CANDLE / LOSS;
/** how many it takes to have the room warm, and how many have to stand there for that */
const NEED = RISE.map((r) => WARM / r);
export const COUNT = NEED.map((n) => Math.ceil(n - 0.01));
/** the most there are */
export const ALL = Math.max(...COUNT);
/** °C in the room with `n` of them: once it is warm no more is burnt */
export const temp = (way: number, n: number) => Math.min(WARM, n * RISE[way]);

/** the usefulness of the warmth of a room at `t` °C, in candles; at 20 °C it is 0.81, as few as could ever do */
const kept = (t: number) => (LOSS * t * t) / (T0 + t) / CANDLE;
/** what of the usefulness that is spent the warmth of the room has, 0…1 */
export const share = (way: number, n: number) => kept(temp(way, n)) / clamp(n, 1e-6, NEED[way]);
