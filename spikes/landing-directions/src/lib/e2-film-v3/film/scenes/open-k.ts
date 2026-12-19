// The opening frame as a city at night whose buildings' readings are woven into one forecast
// (`?open=k`). A photograph of its own, from a rooftop over a neighbourhood of apartment blocks, low
// shops and offices, and two office towers; cars move on its streets. From thirty of its buildings a
// fine thread of light leaves — from the roof of a low building, from a lit window of a tower — and
// each thread's sway along its length is that building's own electricity over the last three days
// (the newest hour at the building, the oldest where the thread joins the others): the twice-daily
// peaks of a block of flats, the working day of an office, the evening of a shop. The threads gather
// and twist into one braid — one model learned from all of them together — and the braid runs on as
// the forecast of the district's next day: its sway is the forecast's shape, and its fibres part as
// the forecast grows less sure. Every other fibre comes down to one of the fourteen buildings that take
// the forecast (those past where it starts), the rest run on to its far end; as the light reaches a
// building, its lit windows answer.
//
// Light travels the whole way round — up from the buildings, through the braid and down — as one
// soft swell every few seconds; the braid turns slowly. A thread is behind whatever stands in front of
// it: each is drawn at a depth (its building's, coming forward to the braid's), against the
// photograph's own depth.
//
// Files (own/open-k…, MEDIA.md): the photograph and its plate; `-d.png` red which building with a
// thread a pixel is (its index below), green its lit windows, blue where the film moves; `-m.png` red
// the depth order (0 near … 1 the sky, spread out where the buildings are); `-r.webp` the film's
// reference frame: the film's change from it is added to the photograph, which keeps its own detail;
// `.mp4` the loop.
//
// The panel's numbers come from the scene's model (its data and model are assumptions, written down
// in the notes): the hourly electricity of the 44 buildings with a thread, over five weeks, by type
// (flats, offices, shops) with each building's own scale, timing and day-to-day noise and a share no
// input foresees; one ridge regression for all of them, a model per hour ahead (1–24 h) on the last
// day of readings, the hour and the day; learned on four weeks, tested on the fifth. The district's
// last 24 hours, the forecast for the next 24 with one standard deviation of the test errors at each
// hour ahead, and the test error of the district's total (CV(RMSE)).
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { clamp, type Reading, type Run } from '../types.js';
import { real } from './open-own.js';

type B = { i: number; feed: boolean; roof: boolean; x: number; y: number; d: number; s: readonly number[] };
/** Buildings with a thread: id in the data texture (index), what they do (feed: their readings rise; take: the forecast comes
 *  down to them), where the thread starts on the wide photograph (x, y 0..1), how far (depth order, as -m.png has it), and
 *  for those that feed, their last 72 hours of electricity, oldest first, each scaled to its own range. */
const BUILDINGS: readonly B[] = [
	{ i: 1, feed: true, roof: true, x: 0.136, y: 0.6294, d: 0.446, s: [0.92, 0.27, 0.07, 0.06, 0.15, 0.25, 0.48, 0.49, 0.44, 0.38, 0.66, 1, 0.69, 0.34, 0.04, 0.07, 0.18, 0.39, 0.15, 0.18, 0.28, 0.21, 0.34, 0.99, 0.82, 0.18, 0.05, 0, 0.16, 0.34, 0.15, 0.24, 0.25, 0.27, 0.46, 0.88] },
	{ i: 2, feed: true, roof: true, x: 0.1327, y: 0.6699, d: 0.290, s: [0.72, 0.45, 0.18, 0.21, 0.24, 0.43, 0.62, 0.65, 0.58, 0.49, 0.66, 0.79, 0.54, 0.27, 0.19, 0.19, 0.3, 0.46, 0.24, 0.26, 0.34, 0.32, 0.47, 0.84, 0.64, 0.1, 0.04, 0, 0.23, 0.44, 0.23, 0.26, 0.26, 0.26, 0.51, 1] },
	{ i: 3, feed: true, roof: true, x: 0.2754, y: 0.6183, d: 0.549, s: [0.66, 0.36, 0.13, 0.14, 0.2, 0.43, 0.75, 0.62, 0.69, 0.57, 0.86, 1, 0.82, 0.2, 0.08, 0.11, 0.24, 0.51, 0.21, 0.13, 0.22, 0.17, 0.32, 0.65, 0.72, 0.18, 0.11, 0.02, 0.13, 0.43, 0.26, 0.25, 0.39, 0.34, 0.53, 0.91] },
	{ i: 4, feed: true, roof: true, x: 0.32, y: 0.6601, d: 0.382, s: [0.57, 0.09, 0.08, 0.06, 0.09, 0.08, 0.29, 0.79, 0.96, 0.85, 0.96, 1, 0.6, 0.06, 0.02, 0.02, 0, 0.03, 0.17, 0.39, 0.53, 0.54, 0.72, 0.69, 0.44, 0.05, 0.03, 0, 0.03, 0.06, 0.26, 0.55, 0.69, 0.81, 0.96, 0.84] },
	{ i: 5, feed: true, roof: true, x: 0.2636, y: 0.6654, d: 0.467, s: [0.35, 0.05, 0.04, 0.01, 0, 0.04, 0.19, 0.49, 0.47, 0.66, 0.89, 0.77, 0.48, 0.17, 0.13, 0.1, 0.1, 0.11, 0.25, 0.64, 0.69, 0.7, 0.82, 0.83, 0.41, 0.09, 0.08, 0.05, 0.06, 0.11, 0.29, 0.68, 0.78, 0.75, 0.86, 0.92] },
	{ i: 6, feed: true, roof: true, x: 0.3908, y: 0.6484, d: 0.451, s: [0.7, 0.14, 0.06, 0.04, 0.06, 0.07, 0.13, 0.63, 0.84, 0.91, 0.94, 1, 0.8, 0.13, 0.06, 0.06, 0.06, 0.06, 0.12, 0.56, 0.58, 0.59, 0.74, 0.67, 0.67, 0.1, 0.02, 0, 0.06, 0.07, 0.12, 0.5, 0.58, 0.51, 0.76, 0.73] },
	{ i: 7, feed: true, roof: true, x: 0.3619, y: 0.7013, d: 0.266, s: [0.56, 0.06, 0.01, 0.02, 0.02, 0.01, 0.14, 0.62, 0.67, 0.84, 0.83, 0.78, 0.47, 0.11, 0.09, 0.09, 0.09, 0.09, 0.17, 0.61, 0.71, 0.69, 0.93, 1, 0.67, 0.09, 0.04, 0, 0.07, 0.08, 0.18, 0.61, 0.74, 0.7, 0.88, 0.97] },
	{ i: 8, feed: true, roof: true, x: 0.4335, y: 0.7408, d: 0.156, s: [0.22, 0.08, 0.09, 0.07, 0.06, 0.12, 0.53, 0.56, 0.76, 0.73, 0.75, 0.58, 0.12, 0.01, 0.04, 0.05, 0.08, 0.13, 0.39, 0.53, 0.52, 0.62, 0.74, 0.56, 0.21, 0.06, 0.05, 0.01, 0.04, 0.1, 0.49, 0.55, 0.59, 0.8, 1, 0.89] },
	{ i: 9, feed: true, roof: true, x: 0.4335, y: 0.6222, d: 0.553, s: [0.06, 0.02, 0.05, 0.03, 0.02, 0.06, 0.07, 0.11, 0.11, 0.09, 0.04, 0.05, 0, 0.04, 0.07, 0.07, 0.03, 0.15, 0.84, 0.72, 0.84, 1, 0.84, 0.29, 0.07, 0.07, 0.07, 0.1, 0.12, 0.22, 0.85, 0.93, 0.8, 0.92, 0.74, 0.23] },
	{ i: 10, feed: true, roof: true, x: 0.4397, y: 0.6843, d: 0.404, s: [0.09, 0.14, 0.1, 0.1, 0.13, 0.17, 0.15, 0.2, 0.24, 0.19, 0.15, 0.12, 0.13, 0.05, 0.07, 0.06, 0.04, 0.35, 0.85, 0.82, 0.9, 1, 0.77, 0.17, 0.1, 0, 0.01, 0.03, 0.02, 0.21, 0.79, 0.82, 0.88, 0.9, 0.71, 0.17] },
	{ i: 11, feed: true, roof: true, x: 0.509, y: 0.6758, d: 0.338, s: [0.82, 0.31, 0.06, 0.11, 0.14, 0.28, 0.47, 0.46, 0.39, 0.33, 0.49, 0.64, 0.57, 0.24, 0.02, 0.05, 0.12, 0.36, 0.2, 0.16, 0.18, 0.17, 0.23, 0.65, 0.68, 0.25, 0.07, 0, 0.16, 0.51, 0.23, 0.23, 0.21, 0.28, 0.34, 0.96] },
	{ i: 12, feed: true, roof: true, x: 0.5491, y: 0.6562, d: 0.234, s: [0.02, 0.08, 0.09, 0.09, 0.1, 0.12, 0.09, 0.07, 0.11, 0.09, 0.06, 0.04, 0.03, 0.01, 0.03, 0.04, 0.08, 0.18, 0.89, 0.75, 0.72, 0.75, 0.68, 0.19, 0.06, 0.02, 0.03, 0.03, 0.04, 0.17, 0.94, 0.96, 0.93, 0.92, 0.82, 0.25] },
	{ i: 13, feed: true, roof: true, x: 0.4926, y: 0.6392, d: 0.599, s: [0.74, 0.42, 0.19, 0.18, 0.23, 0.41, 0.51, 0.52, 0.33, 0.3, 0.48, 0.88, 0.86, 0.32, 0.11, 0.03, 0.11, 0.35, 0.15, 0.19, 0.04, 0.07, 0.26, 0.73, 0.98, 0.25, 0.06, 0.06, 0.13, 0.33, 0.16, 0.25, 0.2, 0.21, 0.39, 0.62] },
	{ i: 14, feed: true, roof: true, x: 0.5305, y: 0.6294, d: 0.492, s: [0.72, 0.21, 0.08, 0.07, 0.11, 0.26, 0.42, 0.39, 0.38, 0.35, 0.51, 0.65, 0.48, 0.13, 0.03, 0, 0.11, 0.32, 0.15, 0.19, 0.16, 0.23, 0.45, 0.83, 0.66, 0.17, 0.06, 0, 0.09, 0.31, 0.14, 0.13, 0.13, 0.08, 0.33, 0.82] },
	{ i: 15, feed: true, roof: true, x: 0.2471, y: 0.8647, d: 0.000, s: [1, 0.36, 0.09, 0.04, 0.07, 0.28, 0.42, 0.52, 0.56, 0.5, 0.61, 0.71, 0.75, 0.28, 0.01, 0.01, 0.05, 0.48, 0.26, 0.25, 0.26, 0.16, 0.36, 0.95, 0.96, 0.41, 0.19, 0.11, 0.13, 0.6, 0.3, 0.33, 0.29, 0.18, 0.22, 0.76] },
	{ i: 16, feed: true, roof: true, x: 0.1509, y: 0.734, d: 0.193, s: [0.78, 0.38, 0.19, 0.13, 0.25, 0.36, 0.68, 0.6, 0.51, 0.54, 0.69, 0.85, 0.74, 0.36, 0.18, 0.14, 0.38, 0.6, 0.29, 0.28, 0.4, 0.33, 0.51, 0.91, 0.78, 0.2, 0.06, 0, 0.11, 0.24, 0.11, 0.25, 0.19, 0.22, 0.48, 1] },
	{ i: 17, feed: true, roof: true, x: 0.5998, y: 0.7745, d: 0.009, s: [0.72, 0.36, 0.06, 0.05, 0.13, 0.33, 0.53, 0.55, 0.43, 0.4, 0.7, 1, 0.84, 0.29, 0.08, 0.07, 0.17, 0.47, 0.19, 0.17, 0.23, 0.15, 0.23, 0.51, 0.51, 0.2, 0.07, 0, 0.12, 0.38, 0.18, 0.3, 0.41, 0.31, 0.44, 0.87] },
	{ i: 18, feed: true, roof: false, x: 0.0765, y: 0.5209, d: 0.558, s: [0.55, 0.22, 0.08, 0.03, 0.15, 0.2, 0.47, 0.53, 0.36, 0.32, 0.42, 0.61, 0.45, 0.12, 0, 0.04, 0.07, 0.31, 0.16, 0.17, 0.21, 0.15, 0.31, 0.68, 0.54, 0.28, 0.1, 0.05, 0.16, 0.26, 0.06, 0.11, 0.11, 0.13, 0.34, 0.76] },
	{ i: 19, feed: true, roof: false, x: 0.2062, y: 0.4876, d: 0.732, s: [0.62, 0.21, 0.09, 0.13, 0.14, 0.42, 0.64, 0.58, 0.42, 0.62, 0.84, 1, 0.71, 0.29, 0.18, 0.21, 0.48, 0.53, 0.3, 0.3, 0.27, 0.26, 0.56, 0.88, 0.57, 0.08, 0.06, 0, 0.17, 0.21, 0.11, 0.23, 0.2, 0.2, 0.51, 0.86] },
	{ i: 20, feed: true, roof: false, x: 0.2349, y: 0.498, d: 0.601, s: [0.57, 0.29, 0.09, 0.1, 0.13, 0.28, 0.47, 0.45, 0.54, 0.49, 0.74, 0.93, 0.67, 0.33, 0.12, 0.11, 0.24, 0.55, 0.33, 0.29, 0.4, 0.23, 0.48, 0.86, 0.84, 0.24, 0.08, 0.02, 0.17, 0.26, 0.18, 0.21, 0.2, 0.11, 0.4, 0.91] },
	{ i: 21, feed: true, roof: false, x: 0.2566, y: 0.5144, d: 0.613, s: [0.85, 0.54, 0.15, 0.09, 0.1, 0.21, 0.44, 0.49, 0.46, 0.4, 0.42, 0.64, 0.78, 0.47, 0.18, 0.12, 0.09, 0.42, 0.27, 0.22, 0.27, 0.22, 0.27, 0.64, 1, 0.57, 0.13, 0.03, 0.02, 0.24, 0.25, 0.17, 0.18, 0.17, 0.16, 0.45] },
	{ i: 22, feed: true, roof: false, x: 0.3121, y: 0.4837, d: 0.635, s: [0.61, 0.21, 0.08, 0.05, 0.07, 0.21, 0.34, 0.36, 0.34, 0.32, 0.56, 0.69, 0.64, 0.34, 0.15, 0.17, 0.22, 0.38, 0.24, 0.28, 0.21, 0.21, 0.42, 0.91, 0.88, 0.15, 0.04, 0, 0.12, 0.35, 0.18, 0.24, 0.24, 0.26, 0.43, 0.69] },
	{ i: 23, feed: true, roof: false, x: 0.3504, y: 0.5137, d: 0.786, s: [0.61, 0.21, 0.07, 0, 0.03, 0.26, 0.4, 0.42, 0.39, 0.42, 0.46, 0.75, 0.36, 0.1, 0.04, 0.11, 0.27, 0.27, 0.14, 0.28, 0.15, 0.2, 0.48, 1, 0.55, 0.15, 0.08, 0.03, 0.26, 0.22, 0.15, 0.2, 0.27, 0.34, 0.58, 0.79] },
	{ i: 24, feed: true, roof: false, x: 0.3978, y: 0.4993, d: 0.635, s: [0.87, 0.43, 0.15, 0.1, 0.18, 0.4, 0.63, 0.56, 0.46, 0.46, 0.71, 1, 0.65, 0.23, 0.07, 0.03, 0.12, 0.25, 0.16, 0.18, 0.21, 0.22, 0.42, 0.87, 0.7, 0.27, 0.02, 0.05, 0.17, 0.47, 0.27, 0.29, 0.28, 0.11, 0.39, 0.74] },
	{ i: 25, feed: true, roof: false, x: 0.4279, y: 0.5641, d: 0.652, s: [0.74, 0.23, 0.13, 0.07, 0.14, 0.24, 0.42, 0.47, 0.42, 0.52, 1, 0.77, 0.56, 0.15, 0.12, 0.07, 0.21, 0.24, 0.22, 0.25, 0.25, 0.25, 0.61, 0.86, 0.6, 0.1, 0, 0.01, 0.28, 0.27, 0.1, 0.18, 0.23, 0.23, 0.53, 0.84] },
	{ i: 26, feed: true, roof: false, x: 0.4662, y: 0.5007, d: 0.679, s: [0.65, 0.3, 0.12, 0.11, 0.1, 0.3, 0.46, 0.45, 0.46, 0.36, 0.71, 1, 0.81, 0.27, 0.14, 0.16, 0.27, 0.41, 0.26, 0.28, 0.19, 0.17, 0.36, 0.7, 0.65, 0.11, 0.04, 0.02, 0.08, 0.11, 0.01, 0.04, 0.07, 0.1, 0.32, 0.73] },
	{ i: 27, feed: true, roof: false, x: 0.4835, y: 0.5013, d: 0.693, s: [0.54, 0.24, 0.13, 0.15, 0.25, 0.49, 0.8, 0.64, 0.46, 0.48, 0.8, 0.79, 0.53, 0.06, 0.02, 0.09, 0.32, 0.34, 0.14, 0.16, 0.21, 0.27, 0.65, 1, 0.62, 0.11, 0.02, 0.02, 0.3, 0.33, 0.13, 0.2, 0.22, 0.32, 0.7, 0.99] },
	{ i: 28, feed: true, roof: false, x: 0.5272, y: 0.5856, d: 0.712, s: [0.62, 0.42, 0.15, 0.09, 0.11, 0.2, 0.38, 0.47, 0.43, 0.37, 0.36, 0.51, 0.54, 0.34, 0.13, 0.1, 0.1, 0.3, 0.1, 0.06, 0.14, 0.17, 0.28, 0.61, 0.68, 0.34, 0.03, 0.02, 0.09, 0.32, 0.22, 0.24, 0.29, 0.27, 0.3, 0.7] },
	{ i: 29, feed: true, roof: false, x: 0.6114, y: 0.5261, d: 0.833, s: [0.03, 0.02, 0.06, 0.07, 0.05, 0.07, 0.1, 0.18, 0.11, 0.02, 0.02, 0.03, 0.01, 0.04, 0.07, 0.06, 0.13, 0.81, 1, 0.67, 0.85, 0.8, 0.48, 0.12, 0.07, 0.03, 0.04, 0.03, 0.06, 0.67, 0.85, 0.81, 0.78, 0.77, 0.39, 0.12] },
	{ i: 30, feed: true, roof: false, x: 0.1724, y: 0.532, d: 0.870, s: [0.56, 0.26, 0.1, 0.12, 0.08, 0.37, 0.56, 0.55, 0.4, 0.4, 0.53, 0.72, 0.46, 0.14, 0.04, 0.01, 0.07, 0.35, 0.15, 0.15, 0.18, 0.13, 0.42, 0.84, 0.76, 0.2, 0.09, 0.04, 0.14, 0.29, 0.17, 0.28, 0.24, 0.23, 0.5, 1] },
	{ i: 31, feed: false, roof: true, x: 0.6237, y: 0.5464, d: 0.670, s: [] },
	{ i: 32, feed: false, roof: true, x: 0.6528, y: 0.6248, d: 0.530, s: [] },
	{ i: 33, feed: false, roof: true, x: 0.7566, y: 0.6033, d: 0.563, s: [] },
	{ i: 34, feed: false, roof: true, x: 0.754, y: 0.6788, d: 0.402, s: [] },
	{ i: 35, feed: false, roof: true, x: 0.8789, y: 0.6477, d: 0.341, s: [] },
	{ i: 36, feed: false, roof: true, x: 0.9476, y: 0.6588, d: 0.282, s: [] },
	{ i: 37, feed: false, roof: true, x: 0.7857, y: 0.7098, d: 0.231, s: [] },
	{ i: 38, feed: false, roof: true, x: 0.8162, y: 0.8235, d: 0.032, s: [] },
	{ i: 39, feed: false, roof: true, x: 0.641, y: 0.7111, d: 0.317, s: [] },
	{ i: 40, feed: false, roof: true, x: 0.9064, y: 0.7863, d: 0.185, s: [] },
	{ i: 41, feed: false, roof: true, x: 0.9796, y: 0.7451, d: 0.124, s: [] },
	{ i: 42, feed: false, roof: false, x: 0.7312, y: 0.5791, d: 0.760, s: [] },
	{ i: 43, feed: false, roof: false, x: 0.9011, y: 0.4928, d: 0.672, s: [] },
	{ i: 44, feed: false, roof: false, x: 0.8757, y: 0.5503, d: 0.713, s: [] },
];
const PAST = [0.734, 0.474, 0.307, 0.205, 0.182, 0.151, 0.147, 0.185, 0.26, 0.402, 0.505, 0.612, 0.667, 0.718, 0.736, 0.691, 0.747, 0.727, 0.742, 0.779, 0.83, 0.889, 0.92, 0.898];
const AHEAD = [0.731, 0.491, 0.287, 0.194, 0.167, 0.142, 0.149, 0.162, 0.231, 0.341, 0.444, 0.556, 0.586, 0.586, 0.574, 0.551, 0.582, 0.577, 0.576, 0.639, 0.707, 0.771, 0.839, 0.842];
const SPREAD = [0.03, 0.045, 0.054, 0.059, 0.061, 0.062, 0.062, 0.063, 0.063, 0.063, 0.064, 0.065, 0.067, 0.068, 0.07, 0.07, 0.071, 0.072, 0.072, 0.072, 0.072, 0.072, 0.072, 0.072];
const AHEAD_SHAPE = [0.841, 0.499, 0.208, 0.075, 0.037, 0, 0.011, 0.029, 0.127, 0.284, 0.432, 0.591, 0.635, 0.635, 0.618, 0.585, 0.628, 0.622, 0.621, 0.711, 0.808, 0.899, 0.995, 1];
const SPREAD_SHAPE = [0.043, 0.065, 0.077, 0.084, 0.087, 0.088, 0.089, 0.089, 0.09, 0.09, 0.091, 0.093, 0.095, 0.097, 0.1, 0.1, 0.102, 0.102, 0.103, 0.103, 0.103, 0.103, 0.103, 0.103];
const MODEL = { buildings: 44, cv: 8.1, mape: 13.0, nowMW: 7.96 };

/** The threads' light (OKLCH): a pale cool white against the city's warm windows, the same in the panel. */
export const THREAD_INK = { l: 0.9, c: 0.07, h: 218 };
/** Where the upright composition sits in the wide photograph (its files are cut there). */
const UPRIGHT: [number, number, number, number] = [0.31, 0, 0.5, 1];
const FOCUS: [number, number] = [0.5, 0.5];
const N_IDS = 45;

/** The braid's line and the forecast's, as cubic curves across the frame (0..1, from its top left), for
 *  a wide frame and a phone held upright. They keep clear of the words (left, above) and the panel
 *  (right, above), in front of the towers. */
const PATHS = {
	wide: {
		braid: [[0.27, 0.535], [0.42, 0.525], [0.56, 0.47], [0.665, 0.44]],
		fore: [[0.665, 0.44], [0.75, 0.422], [0.86, 0.44], [0.975, 0.5]]
	},
	upright: {
		braid: [[0.22, 0.52], [0.33, 0.505], [0.45, 0.462], [0.56, 0.445]],
		fore: [[0.56, 0.445], [0.7, 0.425], [0.85, 0.45], [1.0, 0.51]]
	}
} as const;
/** Depth order the braid is drawn at (in front of the towers it passes). */
const BRAID_D = 0.25;
/** Turns of the braid along its length, and how fast it turns (turns per second). */
const TURNS = 3.4;
const SPIN = 0.07;
/** Seconds: the bare film, the threads' climb to the braid, the light's round. */
const BARE = 0.5;
const CLIMB = 1.7;
const ROUND = 5.6;

type Pt = { x: number; y: number };
type Curve = readonly (readonly number[])[];
const bez = (c: Curve, s: number, W: number, H: number): Pt => {
	const u = 1 - s;
	const a = u * u * u, b = 3 * u * u * s, d = 3 * u * s * s, e = s * s * s;
	return { x: (a * c[0][0] + b * c[1][0] + d * c[2][0] + e * c[3][0]) * W, y: (a * c[0][1] + b * c[1][1] + d * c[2][1] + e * c[3][1]) * H };
};
const bezP = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, s: number): Pt => {
	const u = 1 - s;
	const a = u * u * u, b = 3 * u * u * s, d = 3 * u * s * s, e = s * s * s;
	return { x: a * p0.x + b * p1.x + d * p2.x + e * p3.x, y: a * p0.y + b * p1.y + d * p2.y + e * p3.y };
};
const smooth = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
/** A looped list read at 0..1 between its entries (not looped: its ends are its ends). */
const at = (v: readonly number[], q: number) => {
	const x = clamp(q) * (v.length - 1);
	const i = Math.min(Math.floor(x), v.length - 2);
	return v[i] + (v[i + 1] - v[i]) * (x - i);
};

/** A list read at 0..1 through a smooth curve between its entries (Catmull-Rom). */
const atS = (v: readonly number[], q: number) => {
	const x = clamp(q) * (v.length - 1);
	const i = Math.min(Math.floor(x), v.length - 2);
	const t = x - i;
	const p0 = v[Math.max(0, i - 1)], p1 = v[i], p2 = v[i + 1], p3 = v[Math.min(v.length - 1, i + 2)];
	return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
};

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** A series with its hour-to-hour noise taken off (a five-point kernel): its daily shape stays. */
const soft = (v: readonly number[]) =>
	v.map((_, i) => {
		let a = 0, w = 0;
		for (let k = -2; k <= 2; k++) {
			const j = Math.min(v.length - 1, Math.max(0, i + k));
			const c = 3 - Math.abs(k);
			a += v[j] * c;
			w += c;
		}
		return a / w;
	});

/** A curve sampled every `step` pixels, with its normal (pointing up the frame) and its length so far. */
type Line = { x: Float32Array; y: Float32Array; nx: Float32Array; ny: Float32Array; len: Float32Array; q: Float32Array };
const sample = (f: (s: number) => Pt, step: number, from = 0, to = 1): Line => {
	const M = 256;
	const xs: number[] = [], ys: number[] = [], acc = [0];
	for (let k = 0; k <= M; k++) {
		const p = f(from + ((to - from) * k) / M);
		xs.push(p.x);
		ys.push(p.y);
		if (k) acc.push(acc[k - 1] + Math.hypot(p.x - xs[k - 1], p.y - ys[k - 1]));
	}
	const L = acc[M];
	const n = Math.max(2, Math.ceil(L / step) + 1);
	const o: Line = { x: new Float32Array(n), y: new Float32Array(n), nx: new Float32Array(n), ny: new Float32Array(n), len: new Float32Array(n), q: new Float32Array(n) };
	let k = 0;
	for (let j = 0; j < n; j++) {
		const want = (L * j) / (n - 1);
		while (k < M - 1 && acc[k + 1] < want) k++;
		const r = (want - acc[k]) / Math.max(acc[k + 1] - acc[k], 1e-6);
		o.x[j] = xs[k] + (xs[k + 1] - xs[k]) * r;
		o.y[j] = ys[k] + (ys[k + 1] - ys[k]) * r;
		o.len[j] = want;
		o.q[j] = from + ((to - from) * (k + r)) / M;
		const tx = xs[k + 1] - xs[k], ty = ys[k + 1] - ys[k];
		const tl = Math.hypot(tx, ty) || 1;
		// the normal on the side that faces up the frame
		let nx = ty / tl, ny = -tx / tl;
		if (ny > 0) (nx = -nx), (ny = -ny);
		o.nx[j] = nx;
		o.ny[j] = ny;
	}
	return o;
};

/** One fibre: where each of its points is with nothing added, and what each point is. */
type Fibre = {
	n: number;
	bx: Float32Array; by: Float32Array; nx: Float32Array; ny: Float32Array;
	/** 0 the thread from its building, 1 the braid, 2 the forecast, 3 the way down */
	sec: Uint8Array;
	/** where along its part the point is: the thread 0 (building) … 1 (the braid); the braid's and the forecast's own 0..1; the way down 0..1 */
	q: Float32Array;
	/** distance from where it joins the braid (negative before it), in device pixels */
	rel: Float32Array;
	depth: Float32Array;
	series: readonly number[];
	strand: number;
	jit: number;
	fan: number;
	/** the braid's 0..1 where it joins; the forecast's 0..1 where it leaves it */
	join: number;
	peel: number;
	/** index of the building it starts from and the one it comes down to */
	from: number;
	to: number;
};

/** The whole figure for a canvas of W×H device pixels: its fibres (laid out once for that size). */
const layout = (W: number, H: number, ratio: number, crop: number[], map: readonly number[], upright: boolean) => {
	const P = upright ? PATHS.upright : PATHS.wide;
	const toFrame = (b: B): Pt => {
		const px = (b.x - map[0]) / map[2], py = (b.y - map[1]) / map[3];
		return { x: ((px - crop[0]) / crop[2]) * W, y: ((py - crop[1]) / crop[3]) * H };
	};
	const inside = (p: Pt) => p.x > 0.01 * W && p.x < 0.99 * W && p.y > 0.02 * H && p.y < 0.98 * H;
	const braidAt = (s: number) => bez(P.braid, s, W, H);
	const foreAt = (s: number) => bez(P.fore, s, W, H);
	const step = 3 * ratio;
	const braid = sample(braidAt, step);
	const fore = sample(foreAt, step);
	const tangent = (f: (s: number) => Pt, s: number) => {
		const a = f(Math.max(0, s - 0.01)), b = f(Math.min(1, s + 0.01));
		const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
		return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
	};
	const findX = (line: Line, x: number) => {
		for (let j = 0; j < line.x.length; j++) if (line.x[j] >= x) return line.q[j];
		return 1;
	};
	const feeders = BUILDINGS.filter((b) => b.feed).map((b) => ({ b, p: toFrame(b) })).filter((o) => inside(o.p));
	// the forecast comes down only past where it starts, so no fibre turns back under the braid
	const takers = BUILDINGS.filter((b) => !b.feed).map((b) => ({ b, p: toFrame(b) })).filter((o) => inside(o.p) && o.p.x > foreAt(0).x + 0.02 * W);
	takers.sort((a, b) => a.p.x - b.p.x);
	const start = braid.x[0];
	const left = feeders.filter((o) => o.p.x < start + 0.01 * W).sort((a, b) => a.p.x - b.p.x);
	const fibres: Fibre[] = [];
	feeders.forEach((o, k) => {
		const li = left.indexOf(o);
		const join = li >= 0 ? 0.015 + (0.14 * li) / Math.max(1, left.length - 1) : clamp(findX(braid, o.p.x + 0.025 * W), 0.18, 0.78);
		const J = braidAt(join);
		const T = tangent(braidAt, join);
		const S = o.p;
		const vx = J.x - S.x, vy = J.y - S.y;
		const L = Math.hypot(vx, vy) || 1;
		const lean = o.b.roof ? 0.25 : 0.8;
		let dx = vx / L * lean, dy = vy / L * lean - (1 - lean);
		const dl = Math.hypot(dx, dy) || 1;
		dx /= dl;
		dy /= dl;
		const C1 = { x: S.x + dx * 0.4 * L, y: S.y + dy * 0.4 * L };
		const C2 = { x: J.x - T.x * 0.45 * L, y: J.y - T.y * 0.45 * L };
		const feed = sample((s) => bezP(S, C1, C2, J, s), step);
		const br = sample(braidAt, step, join, 1);
		// the building it comes down to: the fibres are dealt out across the buildings that take
		// every other fibre comes down to a building; the rest run on to the forecast's far end
		// dealt by a stride with no common factor with their number, so the order is a shuffle of them all and every building
		// that takes gets its even share
		const nD = Math.ceil(feeders.length / 2);
		let stride = 7;
		while (gcd(stride, nD) !== 1) stride++;
		const to = k % 2 === 0 && takers.length ? takers[Math.floor((((k >> 1) * stride) % nD) * takers.length / nD)] : null;
		const peel = to ? clamp(findX(fore, to.p.x - 0.03 * W) + (((k * 13) % 7) - 3) * 0.006, 0.03, 0.97) : 1;
		const fo = sample(foreAt, step, 0, peel);
		let down: Line | null = null;
		if (to) {
			const D0 = foreAt(peel);
			const Tf = tangent(foreAt, peel);
			const R = to.p;
			const Lr = Math.hypot(R.x - D0.x, R.y - D0.y) || 1;
			const C3 = { x: D0.x + Tf.x * 0.5 * Lr, y: D0.y + Tf.y * 0.5 * Lr };
			const C4 = to.b.roof ? { x: R.x - (R.x - D0.x) * 0.15, y: R.y - 0.3 * Lr } : { x: R.x - (R.x - D0.x) * 0.3, y: R.y - (R.y - D0.y) * 0.3 };
			down = sample((s) => bezP(D0, C3, C4, R, s), step);
		}
		const parts: [Line, number][] = [[feed, 0], [br, 1], [fo, 2]];
		if (down) parts.push([down, 3]);
		let n = 0;
		for (const [l] of parts) n += l.x.length;
		const f: Fibre = {
			n,
			bx: new Float32Array(n), by: new Float32Array(n), nx: new Float32Array(n), ny: new Float32Array(n),
			sec: new Uint8Array(n), q: new Float32Array(n), rel: new Float32Array(n), depth: new Float32Array(n),
			series: soft(o.b.s), strand: k % 3, jit: ((k * 37) % 11) / 5 - 1, fan: 0, join, peel, from: o.b.i, to: to ? to.b.i : 0
		};
		let j = 0;
		const feedLen = feed.len[feed.len.length - 1];
		let base = -feedLen;
		for (const [l, sec] of parts) {
			const L0 = l.len[l.len.length - 1];
			for (let m = 0; m < l.x.length; m++, j++) {
				f.bx[j] = l.x[m];
				f.by[j] = l.y[m];
				f.nx[j] = l.nx[m];
				f.ny[j] = l.ny[m];
				f.sec[j] = sec;
				f.rel[j] = base + l.len[m];
				const u = l.len[m] / Math.max(L0, 1e-6);
				f.q[j] = sec === 0 ? u : sec === 3 ? u : l.q[m];
				f.depth[j] =
					sec === 0 ? o.b.d + (BRAID_D - o.b.d) * smooth(0.3, 1, u) : sec === 3 && to ? BRAID_D + (to.b.d - BRAID_D) * smooth(0.45, 1, u) : BRAID_D;
			}
			base += L0;
		}
		fibres.push(f);
	});
	// the fibres part across the forecast by rank: one spread of quantiles, the same each time
	const order = fibres.map((f, k) => k).sort((a, b) => fibres[a].jit - fibres[b].jit || a - b);
	order.forEach((k, r) => (fibres[k].fan = ((r + 0.5) / order.length - 0.5) * 3.2));
	const maxFeed = Math.max(1, ...fibres.map((f) => -f.rel[0]));
	return { fibres, maxFeed, takers: takers.map((t) => t.b.i) };
};

// ---- drawing the threads: a program of their own, into a texture the size of the canvas --------------------------------
const TVS = `#version 300 es
in vec2 aP;    // device pixels, from the top left
in vec2 aV;    // x: across the stroke (-1 … 1), y: its light
in float aD;   // depth order
uniform vec2 uRes;
out vec2 vV;
out float vD;
void main() {
	vV = aV;
	vD = aD;
	gl_Position = vec4(aP.x / uRes.x * 2.0 - 1.0, 1.0 - aP.y / uRes.y * 2.0, 0.0, 1.0);
}`;
const TFS = `#version 300 es
precision highp float;
in vec2 vV;
in float vD;
uniform sampler2D uDepth; // the photograph's depth order (-m.png, red)
uniform vec4 uCrop;
uniform vec2 uRes;
out vec4 o;
void main() {
	vec2 p = uCrop.xy + vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes * uCrop.zw;
	// behind whatever stands nearer than the thread there
	float scene = texture(uDepth, p).r;
	float seen = smoothstep(vD - 0.035, vD - 0.008, scene);
	float a = vV.x * 3.0;
	o = vec4(vV.y * exp(-0.5 * a * a) * seen, 0.0, 0.0, 1.0);
}`;

const frag = `${HEAD}
uniform sampler2D uMore;    // red: depth order
uniform sampler2D uRef;     // the film's reference frame
uniform sampler2D uThreads; // the threads' light, the canvas's size, with its mipmaps
uniform float uResp[${N_IDS}];
uniform float uThreadsOn;
// No light spills from the buildings in look b: the threads carry their own.
float haloGate(vec2 q) { return 0.0; }
void main() {
	vec2 p = photo();
	ivec2 ts = textureSize(uData, 0);
	vec3 d = texelFetch(uData, min(ivec2(p * vec2(ts)), ts - 1), 0).rgb;
	float moves = texture(uData, p).b;
	vec3 c = texture(uBase, p).rgb;
	// the film's change (cars, a window) laid on the photograph, which keeps its own detail
	if (uHasVideo > 0.5 && moves > 0.003) {
		vec2 q = filmAt(p);
		c = clamp(c + (texture(uVideo, q).rgb - texture(uRef, q).rgb) * moves, 0.0, 1.0);
	}
	c = grade(c);
	vec3 ink = toLin(lch(${THREAD_INK.l.toFixed(3)}, ${THREAD_INK.c.toFixed(3)}, ${THREAD_INK.h.toFixed(1)}));
	vec3 lin = toLin(c);
	// on a wide frame the lit tops behind the words are let down a little, so the words read
	if (uMap.z > 0.99) {
		vec2 s = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes;
		lin *= 1.0 - 0.45 * (1.0 - smoothstep(0.4, 0.62, s.x)) * smoothstep(0.24, 0.33, s.y) * (1.0 - smoothstep(0.43, 0.5, s.y));
	}
	// a building the light reaches: its lit windows take the threads' light
	int id = int(d.r * 255.0 + 0.5);
	if (id > 0 && id < ${N_IDS}) lin += ink * texture(uData, p).g * uResp[id] * 1.1;
	if (uThreadsOn > 0.5) {
		vec2 f = gl_FragCoord.xy;
		float core = texelFetch(uThreads, ivec2(f), 0).r;
		vec2 uv = f / uRes;
		float near = textureLod(uThreads, uv, 3.0).r;
		float wide = textureLod(uThreads, uv, 5.2).r;
		// a little room is made round the threads, so they read on the lit facades
		lin *= 1.0 - clamp(wide * 1.6, 0.0, 0.22);
		lin += ink * ((1.0 - exp(-1.3 * core)) * 0.95 + near * 0.2 + wide * 0.07);
	}
	c = grain(toSrgb(lin), 1.0);
	o = vec4(finish(under(c, p), p), 1.0);
}`;

const say = {
	title: {
		en: 'Hourly electricity of the buildings in view, learned together, and the next day forecast',
		ko: '보이는 건물들의 시간별 전력을 함께 배워 내다본 다음 하루'
	},
	n: { en: 'Buildings learned together', ko: '함께 배운 건물' },
	ahead: { en: 'Forecast ahead', ko: '예측 구간' },
	err: { en: 'Forecast error, district total', ko: '예측 오차(구역 합계)' }
};
const readings: Partial<Record<Lang, Reading>> = {};
const readingOf = (lang: Lang): Reading =>
	(readings[lang] ??= {
		title: say.title[lang],
		rows: [
			[say.n[lang], `${MODEL.buildings}`],
			[say.ahead[lang], '24 h'],
			[say.err[lang], `${MODEL.cv.toFixed(1)} %`]
		],
		chart: { kind: 'forecast', past: PAST, ahead: AHEAD, spread: SPREAD, now: 0.5 }
	});

const PHONE = '(max-width: 900px) and (orientation: portrait)';

export const openK = {
	frag,
	more: { uMore: 'm.png', uRef: 'r.webp' } as Record<string, string>,
	/** its own photograph (open.ts `Way.own`): files, framing, film and colour */
	own: {
		stem: 'own/open-k',
		focus: FOCUS,
		upright: UPRIGHT,
		film: { box: [0, 0, 1, 1], matte: 0 },
		ink: THREAD_INK
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
		if (!real(gl)) return { frame() {}, reading: readingOf };
		const UNIT = 7;
		const uResp = gl.getUniformLocation(prog, 'uResp[0]');
		const uOn = gl.getUniformLocation(prog, 'uThreadsOn');
		gl.uniform1i(gl.getUniformLocation(prog, 'uThreads'), UNIT);
		gl.uniform1f(uOn, 0);
		// the threads' own program
		const sh = (type: number, src: string) => {
			const s = gl.createShader(type)!;
			gl.shaderSource(s, src);
			gl.compileShader(s);
			return s;
		};
		const tp = gl.createProgram()!;
		const vs = sh(gl.VERTEX_SHADER, TVS), fs = sh(gl.FRAGMENT_SHADER, TFS);
		gl.attachShader(tp, vs);
		gl.attachShader(tp, fs);
		gl.bindAttribLocation(tp, 0, 'aP');
		gl.bindAttribLocation(tp, 1, 'aV');
		gl.bindAttribLocation(tp, 2, 'aD');
		gl.linkProgram(tp);
		gl.deleteShader(vs);
		gl.deleteShader(fs);
		const ok = gl.getProgramParameter(tp, gl.LINK_STATUS) as boolean;
		const tl = { res: gl.getUniformLocation(tp, 'uRes'), crop: gl.getUniformLocation(tp, 'uCrop'), depth: gl.getUniformLocation(tp, 'uDepth') };
		const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null;
		const vao = gl.createVertexArray();
		gl.bindVertexArray(vao);
		const vbuf = gl.createBuffer();
		const ibuf = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, vbuf);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0);
		gl.enableVertexAttribArray(1);
		gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 8);
		gl.enableVertexAttribArray(2);
		gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf);
		gl.bindVertexArray(was);
		// half floats where they can be drawn to (the light adds up in the braid), bytes otherwise
		const float = !!gl.getExtension('EXT_color_buffer_float');
		const fbo = gl.createFramebuffer();
		const tex = gl.createTexture();
		let fw = 0, fh = 0;
		const sizeTarget = (w: number, h: number) => {
			const was = gl.getParameter(gl.ACTIVE_TEXTURE) as number;
			gl.activeTexture(gl.TEXTURE0 + UNIT);
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.texImage2D(gl.TEXTURE_2D, 0, float ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.generateMipmap(gl.TEXTURE_2D);
			gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.activeTexture(was);
			fw = w;
			fh = h;
		};

		const phone = matchMedia(PHONE).matches;
		let fig: ReturnType<typeof layout> | null = null;
		let crop = [0, 0, 1, 1];
		let ratio = 1;
		let verts = new Float32Array(0);
		let count = 0;
		const resp = new Float32Array(N_IDS);
		let t0 = -1;

		const build = (W: number, H: number) => {
			const map = phone ? UPRIGHT : [0, 0, 1, 1];
			const ac = W / H, ai = (16 / 9) * (map[2] / map[3]);
			const zw = ac > ai ? [1, ai / ac] : [ac / ai, 1];
			const [fx, fy] = phone ? [0.5, 0.5] : FOCUS;
			crop = [(1 - zw[0]) * fx, (1 - zw[1]) * fy, zw[0], zw[1]];
			const css = (gl.canvas as HTMLCanvasElement).clientWidth;
			ratio = css > 0 ? W / css : 1;
			fig = layout(W, H, ratio, crop, map, phone);
			let pts = 0;
			for (const f of fig.fibres) pts += f.n;
			verts = new Float32Array(pts * 2 * 5);
			const idx = new Uint32Array((pts - fig.fibres.length) * 6);
			let v = 0, k = 0;
			for (const f of fig.fibres) {
				for (let j = 0; j < f.n - 1; j++) {
					const a = v + j * 2;
					idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], k);
					k += 6;
				}
				v += f.n * 2;
			}
			count = k;
			gl.bindVertexArray(vao);
			gl.bindBuffer(gl.ARRAY_BUFFER, vbuf);
			gl.bufferData(gl.ARRAY_BUFFER, verts.byteLength, gl.DYNAMIC_DRAW);
			gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
		};

		// The time the light takes to a point at `rel` pixels from the braid's start (slower on the climb).
		let vUp = 1, vOn = 1;
		const when = (rel: number) => (rel < 0 ? rel / vUp : rel / vOn);
		const ox = new Float32Array(4096), oy = new Float32Array(4096), lt = new Float32Array(4096);

		/** Write the fibres for time `t` (seconds since the frame came; `still`: all there, no travelling light). */
		const fill = (t: number, still: boolean) => {
			if (!fig) return;
			const H = fh;
			const A1 = 0.016 * H, rb0 = 0.017 * H, rb1 = 0.008 * H, A2 = 0.045 * H;
			vUp = fig.maxFeed / CLIMB;
			vOn = vUp * 1.9;
			const grow = still ? 1e9 : t - BARE - CLIMB; // the head's time past the braid's start
			const cyc = still ? -1e9 : t - BARE - CLIMB - 2.2;
			// where the light's round is: it leaves the farthest building when the round starts
			const phase = cyc > 0 ? ((cyc % ROUND) + ROUND) % ROUND : -1e9;
			const pulseAt = phase + when(-fig.maxFeed);
			const wcss = 0.75 * ratio;
			resp.fill(0);
			let v = 0;
			for (const f of fig.fibres) {
				const n = f.n;
				let peelOff = 0;
				for (let j = 0; j < n; j++) {
					const s = f.sec[j], q = f.q[j];
					let off = 0, light = 0.13, z = 1;
					if (s === 0) {
						const env = smooth(0, 0.1, q) * (1 - smooth(0.78, 1, q));
						off = A1 * (atS(f.series, 1 - q) - 0.45) * env;
					} else if (s === 1 || s === 2) {
						const sb = s === 1 ? q : 1;
						const ph = 2 * Math.PI * (TURNS * sb + (s === 2 ? 1.6 * q : 0) - SPIN * (still ? 0 : t)) + (f.strand * 2 * Math.PI) / 3;
						const env = s === 1 ? smooth(f.join, f.join + 0.12, q) : 1 - smooth(0, 0.32, q);
						const rb = s === 1 ? rb0 + (rb1 - rb0) * q : rb1;
						off = (rb * Math.sin(ph) + rb * 0.07 * f.jit) * env;
						z = 1 + (Math.cos(ph) * 0.42 - 0.12) * env;
						if (s === 2) {
							off += A2 * (at(AHEAD_SHAPE, q) - AHEAD_SHAPE[0]) * smooth(0, 0.14, q);
							off += at(SPREAD_SHAPE, q) * A2 * 2.4 * f.fan * smooth(0, 0.3, q);
							peelOff = off;
							light = f.to ? 0.2 : 0.2 * (1 - smooth(0.82, 1, q));
						}
					} else {
						off = peelOff * (1 - smooth(0, 0.45, q));
						light = 0.22 - 0.08 * q;
					}
					const rel = f.rel[j];
					const tt = when(rel);
					// the threads come in as their light first travels them: a brighter head, and nothing past it
					const ahead = tt - grow;
					const seen = 1 - smooth(-0.05, 0.0, ahead);
					light = light * z * seen + 0.5 * Math.exp(-((ahead / 0.09) ** 2)) * (still ? 0 : 1);
					light += 0.32 * Math.exp(-(((tt - pulseAt) / 0.2) ** 2));
					// the thread's root: a small point of light on its building
					if (s === 0) light += 0.55 * Math.exp(-(((rel - f.rel[0]) / (5 * ratio)) ** 2)) * (still ? 1 : smooth(-0.2, 0, grow + CLIMB + 0.3));
					ox[j] = f.bx[j] + f.nx[j] * off;
					oy[j] = f.by[j] + f.ny[j] * off;
					lt[j] = light;
				}
				// a building answers when the light reaches it, and stays lit a little while (held, with motion reduced)
				if (still && f.to) resp[f.to] = 0.55;
				if (!still) {
					const end = when(f.rel[n - 1]), beg = when(f.rel[0]);
					const answer = (x: number) => (x < 0 ? Math.exp(-((x / 0.15) ** 2)) : Math.exp(-x / 1.2));
					const g = grow - end;
					const p = pulseAt - end;
					resp[f.to] = Math.max(resp[f.to], g > -0.5 ? answer(g) * 0.9 : 0, answer(p));
					const pb = pulseAt - beg;
					resp[f.from] = Math.max(resp[f.from], answer(pb) * 0.45);
				}
				for (let j = 0; j < n; j++) {
					const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1);
					let tx = ox[b] - ox[a], ty = oy[b] - oy[a];
					const l = Math.hypot(tx, ty) || 1;
					tx /= l;
					ty /= l;
					const near = 1 + 0.7 * (1 - f.depth[j]);
					const hw = wcss * 2.4 * near;
					const o = (v + j) * 10;
					verts[o] = ox[j] - ty * hw;
					verts[o + 1] = oy[j] + tx * hw;
					verts[o + 2] = -1;
					verts[o + 3] = lt[j];
					verts[o + 4] = f.depth[j];
					verts[o + 5] = ox[j] + ty * hw;
					verts[o + 6] = oy[j] - tx * hw;
					verts[o + 7] = 1;
					verts[o + 8] = lt[j];
					verts[o + 9] = f.depth[j];
				}
				v += n;
			}
		};

		return {
			frame(t, dt) {
				if (!ok) return;
				const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
				if ((gl.canvas as HTMLCanvasElement).clientWidth <= 0) return;
				const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null;
				const active = gl.getParameter(gl.ACTIVE_TEXTURE) as number;
				if (W !== fw || H !== fh) {
					sizeTarget(W, H);
					build(W, H);
				}
				// a frame seen before comes back with its threads already there
				if (t0 < 0) t0 = shown ? t - (BARE + CLIMB + 0.4) : t;
				fill(t - t0, dt === 0);
				gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
				gl.viewport(0, 0, W, H);
				gl.clearColor(0, 0, 0, 0);
				gl.clear(gl.COLOR_BUFFER_BIT);
				gl.useProgram(tp);
				gl.uniform2f(tl.res, W, H);
				gl.uniform4f(tl.crop, crop[0], crop[1], crop[2], crop[3]);
				gl.uniform1i(tl.depth, 3);
				gl.bindVertexArray(vao);
				gl.bindBuffer(gl.ARRAY_BUFFER, vbuf);
				gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts);
				gl.enable(gl.BLEND);
				gl.blendFunc(gl.ONE, gl.ONE);
				gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
				gl.disable(gl.BLEND);
				gl.bindFramebuffer(gl.FRAMEBUFFER, null);
				gl.activeTexture(gl.TEXTURE0 + UNIT);
				gl.bindTexture(gl.TEXTURE_2D, tex);
				gl.generateMipmap(gl.TEXTURE_2D);
				gl.activeTexture(active);
				gl.bindVertexArray(was);
				gl.useProgram(prog);
				gl.uniform1fv(uResp, resp);
				gl.uniform1f(uOn, 1);
			},
			reading: readingOf,
			dispose() {
				gl.deleteProgram(tp);
				gl.deleteBuffer(vbuf);
				gl.deleteBuffer(ibuf);
				gl.deleteVertexArray(vao);
				gl.deleteFramebuffer(fbo);
				gl.deleteTexture(tex);
			}
		};
	}
};

/** What this way of drawing the frame shows, for those who cannot see it. */
export const openKAlt = {
	en: 'Apartment blocks, low shops and office towers at night, seen from a rooftop, their windows lit and cars moving on the streets below. Fine threads of pale light rise from the roofs and lit windows, each swaying with its own rhythm; they gather and twist into a single braid in front of the towers, which runs on to the right, its strands slowly parting, and comes down in fine threads to other buildings, whose lit windows brighten as the light reaches them.',
	ko: '옥상에서 내려다본 밤의 아파트, 낮은 상가, 업무 건물. 창마다 불이 켜져 있고 아래 길로 차가 지나간다. 지붕과 불 켜진 창에서 옅은 빛의 고운 실이 저마다의 결로 일렁이며 올라와, 탑들 앞에서 한 가닥으로 땋아진다. 땋인 줄기는 오른쪽으로 뻗으며 가닥이 천천히 벌어지고, 고운 실로 다른 건물들에 내려앉는다. 빛이 닿으면 그 건물의 불 켜진 창이 밝아진다.'
};
