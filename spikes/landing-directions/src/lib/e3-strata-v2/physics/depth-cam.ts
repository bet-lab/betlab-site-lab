// The two curves the painters share: a value held between two others, and one that sets off and comes to rest softly.
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x: number) => {
	const k = clamp(x);
	return k * k * (3 - 2 * k);
};
