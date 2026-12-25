// How a reading is set in the AI scenes that have one (ai-twin-2.ts, ai-transfer-2.ts): a name and, larger, its figure, in ink
// straight on the photograph.
import { clamp } from './depth-cam.js';

const FACE = '"Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';
export const NAME = (px: number) => `500 ${px}px ${FACE}`;
export const FIGURE = (px: number) => `${px < 26 ? 400 : 300} ${px}px ${FACE}`;
export const INK = 'rgba(23, 24, 27, 0.98)';
/** px a reading keeps from the frame's edge */
export const EDGE = 4;
/** its figure's size on one line with its name */
export const LOW = 20;
/** its sizes in a box so wide, px: the name's, the figure's under it, how far in from the box's side it stands, and how far over a roof */
export const sizesIn = (W: number) => ({
	name: W < 370 ? 12 : W < 520 ? 13 : 15,
	figure: Math.round(clamp(W * 0.031, 22, 34)),
	x: Math.round(W < 520 ? clamp(W * 0.026, 9, 12) : clamp(W * 0.021, 14, 24)),
	gap: clamp(W * 0.014, 8, 14)
});
/** from a figure's foot up to that of the name over it, and from a reading's foot to its top, px */
export const under = (figure: number) => Math.round(figure * 0.98 + 2);
export const tallOf = (figure: number, name: number, line: boolean) => (line ? figure * 0.74 : figure * 0.98 + 2 + name * 0.76);
/** px words from `up` (their top) down, between `x0` and `x1`, let the stage grow from the middle of its top before they meet its edge */
export const roomFor = (W: number, H: number, up: number, x0: number, x1: number) => Math.max(0, Math.min(up - EDGE, H * ((W / 2 - 2) / Math.max(1, W / 2 - x0, x1 - W / 2) - 1)));
