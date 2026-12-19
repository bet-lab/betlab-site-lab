// The opening frame as a neighbourhood that shares its power (`?open=l`): a late afternoon in early
// autumn, a few blocks of flats and offices seen obliquely from above, solar panels on nearly every
// roof. A cloud's shadow drifts slowly across and away. The panels that make more than their own
// building uses now take a warm colour, as deep as that surplus; where the shadow passes over them
// they lose it, and the light that runs along the streets (the cables under them) shifts: it carries
// what the sunny roofs have to spare to the offices, the school and the shops that need more than
// their roofs make, and to or from the grid at the far end of the main street.
//
// The film is the light alone (one grey panel): at each point, its brightness in that frame against
// its brightest in the loop, measured in a loop of film made from the photograph. The picture is the
// photograph itself dimmed by it, so it stays as sharp as the photograph; the panels' colour and the
// buildings' output read the same light, so they keep to the shadow frame by frame.
//
// `-d.png` red: the solar panels (soft at their edges, from segmentation masks of the photograph);
// green: which building they stand on ((index + 1) / 255); blue: how much of the cables' light shows
// there (all of it on open ground, less under the trees' crowns, none where a building stands in front).
// `-m.png` the cables, laid along the streets as the photograph has them: the nearest stretch, red
// which ((index + 1) / 255), green where along it (0 at its first node … 1), blue how near the
// street's middle. `-n.png` the second nearest stretch the same way, blue how much of its light mixes
// in (half where the two are equally near, none a little way in).
//
// The model (the panel's numbers): Gwangju, 24 September, 15:40, the sun 32° up in the south-west.
// The clear sky on panels tilted 25° to the south (ASHRAE's model, September), beam and sky; modules
// 21.5 % efficient, 0.86 of their output reaching the cables. Each building's panel area is measured
// off the photograph (metres per pixel from the panels' own modules, foreshortened by the view), its
// floor area from its roof and floors, and its demand now from the floor area by use (W/m²: flats 3.5,
// the school 14, offices 15, shops 22). Under the cloud a panel loses the share of the beam the film's
// light says it has lost. The flows are a DC network solved frame by frame along the streets, with the
// grid at the far end of the main street taking or making up the rest.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { U, clamp, loopAt, ring, warm, type Reading, type Run } from '../types.js';
import { real } from './open-own.js';

/** The colour of the panels' surplus and the cables' light (OKLCH), the same in the panel. */
export const OPEN_L_INK = { l: 0.84, c: 0.14, h: 80 };

type Building = { pv: number; load: number; node: number; shade: number[] };
/** Each building: its panels' output in full sun now (kW), its demand now (kW), the node where it
 *  joins the cables, and the share of the beam the cloud takes off its panels through the loop of
 *  film (every fourth frame). In the data texture's order (its green − 1). */
const BUILDINGS: readonly Building[] = [
	{ pv: 10.37, load: 2.81, node: 6, shade: [0, 0, 0.001, 0.001, 0.002, 0.001, 0.003, 0.001, 0.002, 0.001, 0.003, 0.001, 0.001, 0.001, 0.006, 0.001, 0.002, 0.002, 0.005, 0.008, 0.02, 0.015, 0.019, 0.006, 0.008, 0.011, 0.026, 0.078, 0.159, 0.349, 0.437, 0.638, 0.719, 0.777, 0.851, 0.897, 0.918, 0.921, 0.922, 0.92, 0.915, 0.899, 0.891, 0.894, 0.893, 0.897, 0.9, 0.903, 0.907, 0.916, 0.918, 0.911, 0.861, 0.643, 0.508, 0.294, 0.154, 0.099, 0.046, 0.051] }, // front-left flats
	{ pv: 21.87, load: 6.52, node: 7, shade: [0.003, 0.003, 0.006, 0.006, 0.008, 0.005, 0.008, 0.006, 0.009, 0.011, 0.019, 0.01, 0.014, 0.016, 0.021, 0.022, 0.034, 0.043, 0.064, 0.074, 0.089, 0.102, 0.108, 0.126, 0.155, 0.211, 0.254, 0.342, 0.437, 0.534, 0.613, 0.671, 0.693, 0.701, 0.709, 0.711, 0.712, 0.712, 0.708, 0.703, 0.7, 0.695, 0.694, 0.692, 0.687, 0.674, 0.66, 0.612, 0.522, 0.394, 0.303, 0.17, 0.086, 0.047, 0.029, 0.02, 0.017, 0.021, 0.031, 0.029] }, // brick flats, centre left
	{ pv: 14.77, load: 4.4, node: 5, shade: [0.004, 0.002, 0.003, 0.003, 0.004, 0.001, 0.001, 0.002, 0.003, 0.002, 0.005, 0.002, 0.003, 0.005, 0.01, 0.005, 0.009, 0.005, 0.011, 0.021, 0.033, 0.021, 0.023, 0.033, 0.043, 0.048, 0.071, 0.138, 0.195, 0.351, 0.487, 0.617, 0.662, 0.675, 0.679, 0.677, 0.682, 0.678, 0.679, 0.685, 0.689, 0.679, 0.671, 0.675, 0.675, 0.671, 0.668, 0.66, 0.646, 0.615, 0.572, 0.463, 0.355, 0.212, 0.149, 0.123, 0.095, 0.101, 0.097, 0.112] }, // brick flats, left
	{ pv: 8.35, load: 2.99, node: 4, shade: [0, 0, 0, 0, 0.001, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.001, 0, 0.001, 0, 0.001, 0.005, 0.009, 0.002, 0.001, 0.004, 0.01, 0.002, 0.003, 0.008, 0.023, 0.104, 0.19, 0.368, 0.449, 0.489, 0.512, 0.535, 0.546, 0.543, 0.546, 0.559, 0.562, 0.559, 0.561, 0.569, 0.573, 0.573, 0.57, 0.566, 0.562, 0.539, 0.514, 0.484, 0.438, 0.289, 0.185, 0.14, 0.112, 0.086, 0.077, 0.075] }, // flats, far left
	{ pv: 9.52, load: 60.83, node: 2, shade: [0, 0, 0.001, 0.001, 0.001, 0, 0, 0, 0, 0.001, 0, 0, 0, 0.001, 0.001, 0, 0.001, 0, 0.001, 0.003, 0.008, 0.002, 0.003, 0, 0.002, 0.001, 0.007, 0.026, 0.061, 0.103, 0.152, 0.206, 0.224, 0.22, 0.21, 0.217, 0.228, 0.227, 0.233, 0.252, 0.271, 0.296, 0.316, 0.319, 0.316, 0.301, 0.258, 0.142, 0.076, 0.061, 0.05, 0.049, 0.054, 0.019, 0.016, 0.018, 0.02, 0.014, 0.021, 0.026] }, // long office block
	{ pv: 24.46, load: 33.32, node: 9, shade: [0.002, 0.001, 0.003, 0.002, 0.006, 0.001, 0.002, 0.002, 0.004, 0.004, 0.006, 0.013, 0.023, 0.031, 0.039, 0.034, 0.039, 0.032, 0.042, 0.031, 0.039, 0.029, 0.037, 0.035, 0.043, 0.046, 0.048, 0.052, 0.062, 0.059, 0.06, 0.084, 0.064, 0.056, 0.05, 0.051, 0.052, 0.053, 0.045, 0.042, 0.042, 0.033, 0.034, 0.023, 0.023, 0.013, 0.015, 0.016, 0.02, 0.014, 0.016, 0.016, 0.018, 0.008, 0.013, 0.015, 0.014, 0.013, 0.021, 0.028] }, // school
	{ pv: 12.78, load: 4.57, node: 8, shade: [0.006, 0.001, 0.005, 0.001, 0.003, 0.004, 0.009, 0.004, 0.006, 0.004, 0.006, 0.003, 0.006, 0.01, 0.016, 0.011, 0.021, 0.058, 0.109, 0.199, 0.317, 0.448, 0.522, 0.554, 0.571, 0.573, 0.583, 0.576, 0.585, 0.585, 0.591, 0.613, 0.622, 0.623, 0.617, 0.619, 0.618, 0.61, 0.611, 0.623, 0.622, 0.61, 0.568, 0.368, 0.183, 0.057, 0.035, 0.026, 0.019, 0.017, 0.017, 0.016, 0.021, 0.01, 0.012, 0.009, 0.012, 0.005, 0.01, 0.008] }, // flats behind the crossing
	{ pv: 20.66, load: 6.72, node: 10, shade: [0.022, 0.009, 0.011, 0.013, 0.02, 0.013, 0.021, 0.014, 0.02, 0.019, 0.027, 0.02, 0.029, 0.018, 0.024, 0.022, 0.049, 0.111, 0.192, 0.328, 0.454, 0.598, 0.666, 0.669, 0.673, 0.659, 0.656, 0.649, 0.647, 0.641, 0.647, 0.659, 0.653, 0.671, 0.67, 0.668, 0.662, 0.661, 0.636, 0.564, 0.487, 0.312, 0.168, 0.059, 0.035, 0.025, 0.023, 0.026, 0.028, 0.013, 0.012, 0.011, 0.016, 0.011, 0.013, 0.009, 0.011, 0.005, 0.011, 0.016] }, // flats, centre
	{ pv: 17.5, load: 5.21, node: 12, shade: [0.03, 0.019, 0.026, 0.032, 0.037, 0.026, 0.043, 0.018, 0.022, 0.039, 0.046, 0.07, 0.09, 0.107, 0.159, 0.312, 0.435, 0.516, 0.544, 0.543, 0.557, 0.551, 0.561, 0.57, 0.575, 0.587, 0.591, 0.591, 0.593, 0.59, 0.595, 0.6, 0.609, 0.605, 0.589, 0.52, 0.418, 0.246, 0.133, 0.052, 0.036, 0.009, 0.009, 0.008, 0.015, 0.006, 0.015, 0.007, 0.01, 0.008, 0.015, 0.004, 0.006, 0.002, 0.004, 0.003, 0.005, 0.004, 0.014, 0.008] }, // flats, middle row
	{ pv: 15.27, load: 5.46, node: 14, shade: [0.058, 0.035, 0.039, 0.051, 0.064, 0.057, 0.066, 0.049, 0.058, 0.068, 0.079, 0.111, 0.156, 0.231, 0.313, 0.489, 0.622, 0.699, 0.722, 0.718, 0.721, 0.721, 0.723, 0.709, 0.698, 0.703, 0.705, 0.705, 0.707, 0.717, 0.728, 0.736, 0.723, 0.702, 0.651, 0.511, 0.302, 0.058, 0.018, 0.011, 0.017, 0.012, 0.017, 0.018, 0.023, 0.022, 0.025, 0.008, 0.012, 0.003, 0.004, 0.007, 0.013, 0.008, 0.006, 0.008, 0.012, 0.007, 0.011, 0.023] }, // flats, middle right
	{ pv: 10.15, load: 3.02, node: 15, shade: [0.053, 0.038, 0.048, 0.026, 0.036, 0.034, 0.041, 0.059, 0.112, 0.185, 0.257, 0.399, 0.465, 0.508, 0.551, 0.589, 0.607, 0.605, 0.61, 0.625, 0.629, 0.618, 0.616, 0.605, 0.58, 0.586, 0.583, 0.495, 0.389, 0.258, 0.19, 0.145, 0.109, 0.092, 0.079, 0.057, 0.043, 0.017, 0.025, 0.005, 0.011, 0.006, 0.005, 0.005, 0.023, 0.005, 0.009, 0.005, 0.006, 0.002, 0.004, 0.007, 0.014, 0.006, 0.007, 0.004, 0.008, 0.005, 0.02, 0.009] }, // flats, back
	{ pv: 17.56, load: 6.28, node: 17, shade: [0.119, 0.083, 0.082, 0.102, 0.134, 0.2, 0.271, 0.359, 0.458, 0.597, 0.661, 0.697, 0.721, 0.729, 0.731, 0.742, 0.737, 0.717, 0.704, 0.684, 0.668, 0.658, 0.649, 0.605, 0.569, 0.538, 0.484, 0.4, 0.351, 0.248, 0.146, 0.102, 0.07, 0.029, 0.022, 0.017, 0.029, 0.017, 0.032, 0.019, 0.02, 0.014, 0.021, 0.008, 0.011, 0.008, 0.014, 0.007, 0.012, 0.006, 0.013, 0.008, 0.013, 0.006, 0.008, 0.004, 0.013, 0.006, 0.011, 0.007] }, // flats, back right
	{ pv: 12.52, load: 3.73, node: 19, shade: [0.078, 0.066, 0.086, 0.139, 0.19, 0.244, 0.275, 0.305, 0.309, 0.325, 0.333, 0.314, 0.318, 0.322, 0.315, 0.308, 0.304, 0.285, 0.257, 0.193, 0.163, 0.129, 0.111, 0.064, 0.038, 0.029, 0.046, 0.047, 0.055, 0.034, 0.049, 0.057, 0.069, 0.033, 0.031, 0.021, 0.026, 0.01, 0.033, 0.015, 0.016, 0.015, 0.026, 0.008, 0.01, 0.011, 0.024, 0.009, 0.016, 0.004, 0.006, 0.01, 0.017, 0.007, 0.013, 0.003, 0.015, 0.006, 0.015, 0.007] }, // flats, far back right
	{ pv: 10.76, load: 3.85, node: 20, shade: [0.166, 0.144, 0.157, 0.191, 0.261, 0.397, 0.567, 0.839, 0.952, 0.969, 0.966, 0.959, 0.959, 0.942, 0.921, 0.915, 0.907, 0.906, 0.901, 0.904, 0.901, 0.9, 0.897, 0.837, 0.755, 0.547, 0.386, 0.207, 0.113, 0.079, 0.078, 0.087, 0.086, 0.065, 0.061, 0.035, 0.037, 0.025, 0.024, 0.016, 0.025, 0.02, 0.033, 0.012, 0.016, 0.027, 0.044, 0.022, 0.019, 0.012, 0.025, 0.017, 0.018, 0.008, 0.017, 0.004, 0.008, 0.002, 0.018, 0.024] }, // flats, right
	{ pv: 7.4, load: 31.5, node: 18, shade: [0.073, 0.059, 0.075, 0.063, 0.07, 0.05, 0.056, 0.053, 0.069, 0.122, 0.191, 0.365, 0.573, 0.838, 0.957, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.971, 0.81, 0.26, 0.034, 0.014, 0.03, 0.017, 0.036, 0.025, 0.036, 0.025, 0.031, 0.03, 0.03, 0.017, 0.025, 0.021, 0.029, 0.013, 0.038, 0.013, 0.013, 0.009, 0.022, 0.015, 0.027, 0.018, 0.026, 0.021] }, // green-roofed offices
	{ pv: 15.29, load: 4.97, node: 13, shade: [0.038, 0.016, 0.026, 0.037, 0.047, 0.03, 0.029, 0.041, 0.053, 0.066, 0.089, 0.065, 0.061, 0.063, 0.074, 0.09, 0.149, 0.383, 0.583, 0.758, 0.832, 0.881, 0.919, 0.922, 0.916, 0.908, 0.903, 0.892, 0.883, 0.88, 0.876, 0.886, 0.891, 0.884, 0.872, 0.876, 0.869, 0.799, 0.717, 0.356, 0.124, 0.025, 0.019, 0.022, 0.03, 0.017, 0.024, 0.016, 0.017, 0.014, 0.023, 0.013, 0.018, 0.014, 0.016, 0.006, 0.009, 0.007, 0.014, 0.015] }, // flats, right of the crossing
	{ pv: 7.12, load: 1.93, node: 16, shade: [0.038, 0.024, 0.033, 0.042, 0.053, 0.036, 0.031, 0.033, 0.043, 0.056, 0.079, 0.049, 0.04, 0.054, 0.078, 0.104, 0.175, 0.404, 0.566, 0.78, 0.873, 0.902, 0.925, 0.926, 0.921, 0.93, 0.938, 0.923, 0.912, 0.907, 0.899, 0.91, 0.913, 0.919, 0.916, 0.915, 0.904, 0.864, 0.769, 0.316, 0.09, 0.024, 0.016, 0.016, 0.024, 0.028, 0.04, 0.031, 0.033, 0.025, 0.034, 0.026, 0.033, 0.025, 0.03, 0.017, 0.021, 0.031, 0.044, 0.038] }, // flats, front right
	{ pv: 9.57, load: 2.28, node: 1, shade: [0, 0, 0, 0, 0.001, 0, 0, 0, 0.001, 0.001, 0.002, 0.001, 0.002, 0.006, 0.012, 0.001, 0.004, 0.002, 0.003, 0.005, 0.011, 0.005, 0.006, 0.012, 0.011, 0.007, 0.009, 0.009, 0.019, 0.015, 0.013, 0.039, 0.032, 0.026, 0.029, 0.019, 0.038, 0.043, 0.052, 0.033, 0.042, 0.024, 0.018, 0.024, 0.036, 0.023, 0.024, 0.016, 0.017, 0.004, 0.005, 0.008, 0.014, 0.007, 0.007, 0.002, 0.004, 0, 0.001, 0.002] }, // small roofs, far left
	{ pv: 0, load: 34.32, node: 23, shade: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }, // shops by the crossing
];
/** The cables: each stretch's two nodes and its length (m). */
const EDGES: readonly (readonly [number, number, number])[] = [
	[0, 1, 8.9],
	[1, 2, 7.2],
	[2, 3, 25.2],
	[1, 4, 9.9],
	[4, 5, 11.0],
	[5, 6, 9.3],
	[3, 7, 3.7],
	[7, 8, 2.4],
	[8, 9, 1.2],
	[9, 10, 9.9],
	[10, 11, 7.5],
	[11, 12, 12.0],
	[12, 13, 5.9],
	[13, 14, 2.3],
	[14, 15, 5.7],
	[15, 16, 8.2],
	[16, 17, 2.1],
	[17, 18, 6.4],
	[18, 19, 4.9],
	[19, 20, 8.8],
	[20, 21, 26.3],
	[11, 22, 9.0],
	[11, 23, 6.4],
	[23, 24, 1.2]
];
const NODES = 25;
/** The node at the far end of the main street, where the cables meet the grid. */
const FEEDER = 21;
/** Each building's panels' mean lightness in the photograph (OKLab L), so the colour on them sits at
 *  a lightness set by the surplus, with each panel's own cells and sheen kept on it. */
const MEAN_L = [0.5, 0.652, 0.583, 0.671, 0.788, 0.748, 0.595, 0.585, 0.513, 0.532, 0.508, 0.529, 0.502, 0.506, 0.467, 0.465, 0.473, 0.445, 0.753, 0.5];

/** Of the sun on the panels now, the share that is beam (535 of 636 W/m²: what a cloud takes off). */
const BEAM = 535 / 636;
/** The film's light on a panel in the cloud's deepest shade, against its brightest (the second
 *  percentile of every panel pixel through the loop): there the panel has lost all of its beam. */
const F_FULL = 0.628;
/** What a surface in the photograph's sun keeps of its light under the cloud's deepest shade: the
 *  sky's light on a surface turned to the sun, as the photograph's own shaded faces stand to their
 *  sunlit neighbours (under a third). */
const SKY_LEFT = 0.3;
/** A building's surplus, as a share of its panels' full-sun output, at which its colour is deepest
 *  (the flats that use least of what their roofs make). */
const RICH = 0.73;
/** A stretch carrying this much (kW) shows its light at full strength. */
const FMAX = 60;
/** The light's pattern along the cables: its wavelength (m) and how fast it moves at full flow (m/s). */
const WAVE = 9;
const SPEED = 9;
/** How quickly the flows answer a change (s). */
const LAG = 0.45;

const HUE = OPEN_L_INK.h;
/** On a panel, the colour's lightness at no surplus and what the surplus adds; its chroma at full
 *  surplus; how much of each pixel's own shading against its panel is kept; how much of the
 *  photograph's colour it covers. */
const L0 = 0.54;
const LSPAN = 0.22;
const CMAX = 0.125;
const TEX = 1.05;
const OVER = 0.74;
/** The cables' light at full flow, added to the street's own light. */
const GLOW = 0.75;

const frag = `${HEAD}
uniform sampler2D uMore; // the nearest stretch of cable: red which, green where along it, blue how near its middle
uniform sampler2D uNext; // the second nearest: red which, green where along it, blue how much of its light mixes in
uniform float uNeed[20]; // each building's demand now, as a share of its panels' full-sun output (index: data green × 255)
uniform float uMean[20]; // each building's panels' mean lightness in the photograph
uniform float uFlow[24]; // each stretch's flow now, first node to second, as a share of FMAX
uniform float uWave[24]; // how far the light's pattern has moved along each stretch, in wavelengths
uniform float uLen[24];  // each stretch's length, in wavelengths
uniform float uOn;       // how far the colour has come in (0 … 1): the panels first, then the cables
// In look b the panels' colour spills light round them, once it has come.
float haloGate(vec2 q) { return smoothstep(0.0, 0.5, min(uRead, uOn)); }
// The light here in this frame, against its brightest in the loop (full without the film).
float lightAt(vec2 p) { return uHasVideo > 0.5 ? texture(uVideo, filmAt(p)).r : 1.0; }
ivec2 texel(sampler2D s, vec2 p) { ivec2 n = textureSize(s, 0); return clamp(ivec2(p * vec2(n)), ivec2(0), n - 1); }
// One stretch's strength at a point (s: where along it): x as steady light, y with its pattern.
vec2 cable(int e, float s) {
	if (e < 0) return vec2(0.0);
	float w = 0.5 + 0.5 * cos(6.2831853 * (s * uLen[e] - uWave[e]));
	float q = sqrt(min(abs(uFlow[e]), 1.0));
	return vec2(q, q * (0.25 + 0.75 * w * w));
}
// The strength the cables have at a point: its nearest stretch's, with the second nearest's mixed in
// where the two meet.
vec2 strength(vec2 q) {
	vec3 m = texelFetch(uMore, texel(uMore, q), 0).rgb;
	vec3 n = texelFetch(uNext, texel(uNext, q), 0).rgb;
	return mix(cable(int(m.r * 255.0 + 0.5) - 1, m.g), cable(int(n.r * 255.0 + 0.5) - 1, n.g), texture(uNext, q).b);
}
void main() {
	vec2 p = photo();
	float f = lightAt(p);
	// The photograph in this frame's light. The film's shade is soft: where it is deepest, a sunlit
	// surface has lost its direct sun, all but the sky's light (the model's reading of it, which the
	// panels' output follows), so the picture dims to that depth there: a point in the photograph's
	// sun keeps SKY_LEFT of its light under the deepest shade, a point already in shade keeps all of it,
	// and red dims more than blue (what is left is the sky's light).
	float cut = clamp((1.0 - f) / ${(1 - F_FULL).toFixed(3)}, 0.0, 1.0);
	float keep = 1.0 - ${(1 - SKY_LEFT).toFixed(3)} * cut;
	vec3 c = grade(toSrgb(toLin(texture(uBase, p).rgb) * pow(vec3(keep), vec3(1.14, 0.96, 0.71))));
	float on = smoothstep(0.0, 0.55, min(uRead, uOn));
	float amt = 0.0;
	float cover = texture(uData, p).r;
	int id = int(texelFetch(uData, texel(uData, p), 0).g * 255.0 + 0.5);
	if (cover > 0.004 && id > 0) {
		// What this patch of panel makes now, as a share of full sun (the cloud takes off the beam alone),
		// and what is left over once its building's demand is met.
		float made = ${BEAM.toFixed(3)} * (1.0 - cut) + ${(1 - BEAM).toFixed(3)};
		float depth = clamp((made - uNeed[id]) / ${RICH.toFixed(3)}, 0.0, 1.0);
		amt = cover * smoothstep(0.0, 0.12, depth) * on;
		float L = clamp(${L0.toFixed(3)} + ${LSPAN.toFixed(3)} * depth + ${TEX.toFixed(3)} * (toLab(c).x - uMean[id]), 0.05, 0.95);
		c = mix(c, lch(L, ${CMAX.toFixed(3)} * depth, ${HUE.toFixed(1)}), amt * ${OVER.toFixed(2)});
	}
	// The cables' light along the streets: as strong as the power the stretch carries, with a soft
	// pattern of light moving along it the way the power goes, faster the more it carries. Near where
	// two stretches meet, the light of the second nearest mixes in, so it passes from one strength to
	// the other without a seam; the trees' crowns and the buildings in front hide some or all of it.
	float lit = 0.0;
	float across = texture(uMore, p).b;
	if (across > 0.003) {
		// The strength is averaged over a disc about half a street wide (wider near, narrower far: metres
		// per pixel go with height in the photograph), so where three streets meet at a crossing it passes
		// from one to the next without an edge. The light's shape across the street stays the pixel's own.
		float y = p.y * 900.0;
		float r = 0.5 * 4.5 / (0.05 + (700.0 - y) / 555.0 * 0.075) * 1.6;
		vec2 px = r / vec2(textureSize(uMore, 0));
		vec2 sum = strength(p);
		for (int i = 0; i < 8; i++) {
			float t = float(i) * 0.785398 + 0.39;
			sum += strength(p + vec2(cos(t), sin(t)) * px * (i % 2 == 0 ? 1.0 : 0.55));
		}
		sum /= 9.0;
		float a2 = across * across;
		float core = a2 * a2 * a2;
		lit = (0.12 * across * sum.x + core * sum.y) * texture(uData, p).b * smoothstep(0.35, 1.0, uOn) * smoothstep(0.2, 0.8, uRead);
		vec3 ink = toLin(lch(${OPEN_L_INK.l.toFixed(3)}, ${OPEN_L_INK.c.toFixed(3)}, ${HUE.toFixed(1)}));
		c = toSrgb(toLin(c) + ink * lit * ${GLOW.toFixed(3)});
	}
	o = vec4(finish(grain(under(c, p), max(amt, lit)), p), 1.0);
}`;

/** The network's flows for a set of what each node puts in (kW, positive: power to spare). It is a
 *  tree from the grid's node, so each stretch carries all that the nodes beyond it put in. Solved as
 *  a DC network all the same (each stretch's conductance its inverse length), so a loop in the streets
 *  would split the power between its ways. */
const network = () => {
	const idx = (n: number) => (n < FEEDER ? n : n - 1);
	const k = NODES - 1;
	const lap = Array.from({ length: k }, () => new Float64Array(k));
	for (const [a, b, len] of EDGES) {
		const g = 1 / len;
		for (const [x, y] of [
			[a, b],
			[b, a]
		]) {
			if (x === FEEDER) continue;
			lap[idx(x)][idx(x)] += g;
			if (y !== FEEDER) lap[idx(x)][idx(y)] -= g;
		}
	}
	// its inverse, once (Gauss–Jordan)
	const inv = Array.from({ length: k }, (_, i) => {
		const r = new Float64Array(k);
		r[i] = 1;
		return r;
	});
	for (let i = 0; i < k; i++) {
		let pv = i;
		for (let r = i + 1; r < k; r++) if (Math.abs(lap[r][i]) > Math.abs(lap[pv][i])) pv = r;
		[lap[i], lap[pv]] = [lap[pv], lap[i]];
		[inv[i], inv[pv]] = [inv[pv], inv[i]];
		const d = lap[i][i];
		// a node with no way to the grid leaves the balance without a solution: never solve around it
		if (Math.abs(d) < 1e-9) throw new Error('open-l: a cable node is cut off from the grid');
		for (let j = 0; j < k; j++) {
			lap[i][j] /= d;
			inv[i][j] /= d;
		}
		for (let r = 0; r < k; r++) {
			if (r === i || lap[r][i] === 0) continue;
			const f = lap[r][i];
			for (let j = 0; j < k; j++) {
				lap[r][j] -= f * lap[i][j];
				inv[r][j] -= f * inv[i][j];
			}
		}
	}
	const theta = new Float64Array(NODES);
	return (put: Float64Array, flows: Float64Array) => {
		for (let n = 0; n < NODES; n++) {
			if (n === FEEDER) {
				theta[n] = 0;
				continue;
			}
			const row = inv[idx(n)];
			let s = 0;
			for (let m = 0; m < NODES; m++) if (m !== FEEDER) s += row[idx(m)] * put[m];
			theta[n] = s;
		}
		EDGES.forEach(([a, b, len], i) => (flows[i] = (theta[a] - theta[b]) / len));
	};
};

const say = {
	title: { en: "This neighbourhood's solar power and demand", ko: '이 동네의 태양광 발전과 수요' },
	made: { en: 'Solar power', ko: '동네의 발전' },
	fromGrid: { en: 'From the grid', ko: '전력망에서 받음' },
	toGrid: { en: 'To the grid', ko: '전력망으로 보냄' },
	need: { en: 'Demand', ko: '수요' },
	shared: { en: 'Shared between buildings', ko: '이웃 건물끼리 나눔' },
	self: { en: 'Self-sufficiency', ko: '자급률' }
};
const kw = (x: number) => `${Math.round(x)} kW`;
/** The chart's scale (kW at its foot and top): the range the neighbourhood's output and demand move in. */
const FOOT = 110;
const TOP = 270;
const onChart = (kw: number) => (kw - FOOT) / (TOP - FOOT);

export const openL = {
	frag,
	more: { uMore: 'm.png', uNext: 'n.png' } as Record<string, string>,
	/** its own photograph (open.ts `Way.own`): files, framing, film and colour */
	own: {
		stem: 'own/open-l',
		focus: [0.5, 0.6] as [number, number],
		upright: [0.25, 0, 0.5, 1] as [number, number, number, number],
		film: { box: [0, 0, 1, 1], matte: 0 },
		ink: OPEN_L_INK
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
		const drawn = real(gl);
		const u = drawn ? U(gl, prog) : null;
		if (u) {
			const need = new Float32Array(20).fill(9);
			const mean = new Float32Array(MEAN_L);
			BUILDINGS.forEach((b, i) => (need[i + 1] = b.pv > 0 ? b.load / b.pv : 9));
			gl.uniform1fv(u('uNeed[0]'), need);
			gl.uniform1fv(u('uMean[0]'), mean);
			gl.uniform1fv(u('uLen[0]'), new Float32Array(EDGES.map(([, , len]) => len / WAVE)));
		}
		const solve = network();
		const put = new Float64Array(NODES);
		const flows = new Float64Array(EDGES.length);
		const eased = new Float64Array(EDGES.length);
		const wave = new Float64Array(EDGES.length);
		const flowU = new Float32Array(EDGES.length);
		const waveU = new Float32Array(EDGES.length);
		const now = { made: 0, need: 0, shared: 0 };
		const mades = ring(48, onChart(246));
		const needs = ring(48, onChart(224));
		let acc = 0;
		let t0 = Number.NaN;
		return warm({
			frame(t, dt, clip, filmed) {
				// the model: each building's panels under the cloud's shade in this frame (only while the film
				// is on the frame, or while the panel's history is made before the frame is first seen)
				const live = filmed || t < 0;
				put.fill(0);
				let made = 0;
				let need = 0;
				let spare = 0;
				let short = 0;
				BUILDINGS.forEach((b, i) => {
					const cut = live ? loopAt(b.shade, clip) : 0;
					const p = b.pv * (BEAM * (1 - cut) + (1 - BEAM));
					// demand drifts a little round its mean (machines, lifts, people)
					const l = b.load * (1 + 0.035 * Math.sin(t * (0.31 + 0.07 * i) + 1.9 * i));
					made += p;
					need += l;
					const net = p - l;
					if (net > 0) spare += net;
					else short -= net;
					put[b.node] += net;
				});
				now.made = made;
				now.need = need;
				now.shared = Math.min(spare, short);
				solve(put, flows);
				const k = dt > 0 ? 1 - Math.exp(-dt / LAG) : 1;
				for (let i = 0; i < flows.length; i++) {
					eased[i] += (flows[i] - eased[i]) * k;
					const q = eased[i] / FMAX;
					wave[i] = (wave[i] + (Math.sign(q) * SPEED * Math.sqrt(Math.min(Math.abs(q), 1)) * dt) / WAVE) % 1000;
					flowU[i] = q;
					waveU[i] = wave[i];
				}
				if (u && t >= 0) {
					if (Number.isNaN(t0)) t0 = t;
					gl.uniform1fv(u('uFlow[0]'), flowU);
					gl.uniform1fv(u('uWave[0]'), waveU);
					// the colour comes after a beat; held still (motion reduced) or already seen, it is all there
					gl.uniform1f(u('uOn'), dt === 0 || shown ? 1 : clamp((t - t0 - 0.15) / 1.4));
				}
				acc += dt;
				if (acc >= 0.25) {
					acc = 0;
					mades.push(onChart(made));
					needs.push(onChart(need));
				}
			},
			reading(lang: Lang): Reading {
				const gap = now.need - now.made;
				return {
					title: say.title[lang],
					rows: [
						[say.made[lang], kw(now.made)],
						[(gap > 0 ? say.fromGrid : say.toGrid)[lang], kw(Math.abs(gap))],
						[say.need[lang], kw(now.need)],
						[say.shared[lang], kw(now.shared)],
						[say.self[lang], `${Math.round((Math.min(now.made, now.need) / now.need) * 100)} %`]
					],
					chart: { kind: 'pair', a: mades.values.slice(), b: needs.values.slice() }
				};
			}
		});
	}
};

/** What the frame shows, for those who cannot see it. */
export const openLAlt = {
	en: 'Blocks of flats and offices in late afternoon sun, seen obliquely from above, with solar panels on nearly every roof and trees along the streets. The shadow of a cloud drifts slowly across and away. Panels on roofs with power to spare glow a warm gold, deepest where the most is left over, and fade as the shadow passes over them. Soft gold light runs along the streets toward the buildings that need more than their roofs make, and as the shadow passes, the light along each street grows, fades or turns.',
	ko: '늦은 오후 햇빛 속의 공동주택과 사무 건물들을 비스듬히 내려다본 모습. 거의 모든 지붕에 태양광 패널이 있고, 거리를 따라 나무가 늘어서 있다. 구름 그림자가 천천히 지나간다. 전기가 남는 지붕의 패널은 따뜻한 금빛을 띠는데, 많이 남을수록 짙고, 그림자가 지나가면 옅어진다. 부드러운 금빛이 거리를 따라 지붕이 만드는 것보다 많이 쓰는 건물 쪽으로 흐르고, 그림자가 지나가는 동안 거리마다 그 빛이 세지거나 잦아들고 방향을 바꾼다.'
};
