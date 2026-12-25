// What the pages under Contact share with the picture that stands behind them all (Frame.svelte): the way that is
// pointed at, or reached by the keyboard.
import { getContext, setContext } from 'svelte';
import type { WayId } from './view.js';

const KEY = Symbol('e1-points-v4 porch');

export class Porch {
	/** the way asked for by the pointer or the keyboard */
	asked = $state<WayId | null>(null);
	/** whether the picture is in: what stood in for it goes */
	shown = $state(false);
}

export const setPorch = () => setContext(KEY, new Porch());
export const getPorch = () => getContext<Porch>(KEY);
