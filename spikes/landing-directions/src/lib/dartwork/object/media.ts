// Media lives beside the page, not at a fixed site path: the page address ends in `…/object/`, so
// `../media/object/x.webp` resolves wherever the folder is mounted.
export const MEDIA = '../media/object';

/** The stage is drawn on one plate per orientation. Every layer of a plate has this aspect ratio. */
export const PLATE = {
	landscape: { w: 1912, h: 1084, dir: 'seq-l' },
	portrait: { w: 1084, h: 1912, dir: 'seq-p' }
} as const;

export type Orientation = keyof typeof PLATE;

export const FRAME_COUNT = 121;

export function frameUrl(orientation: Orientation, index: number): string {
	return `${MEDIA}/${PLATE[orientation].dir}/${String(index).padStart(3, '0')}.webp`;
}

/**
 * Where the light is in the frame sequence when each part of the work begins and ends:
 * the rough glass, the polished glass, the collar and its spectrum.
 */
export const BEATS: Record<Orientation, [number, number, number, number]> = {
	landscape: [0, 52, 80, 120],
	portrait: [0, 45, 62, 120]
};
