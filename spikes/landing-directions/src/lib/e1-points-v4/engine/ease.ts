// The curves everything moves along.
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
export const smoother = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * t * (t * (6 * t - 15) + 10);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
