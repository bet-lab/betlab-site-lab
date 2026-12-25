// Which of the AI's painters a canvas now belongs to. The stage makes a new painter on the same canvas when
// the version, the language or the frame changes; a painter whose picture arrives late draws only if the
// canvas is still its own.
const OWNER = new WeakMap<HTMLCanvasElement, object>();
/** the canvas is now this painter's (the token to keep) */
export const claimAI = (c: HTMLCanvasElement) => {
	const me = {};
	OWNER.set(c, me);
	return me;
};
/** the painter with this token is done with the canvas: a picture of its own that is still on its way draws nothing any more */
export const leaveAI = (c: HTMLCanvasElement, me: object) => {
	if (OWNER.get(c) === me) OWNER.delete(c);
};
/** whether the canvas is still the painter's with this token */
export const ownsAI = (c: HTMLCanvasElement, me: object) => OWNER.get(c) === me;
