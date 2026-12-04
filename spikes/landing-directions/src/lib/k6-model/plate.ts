// The plates. A plate is one render of the white model plus its three readings, all padded to the
// same canvas so they register pixel for pixel. Two plates exist: a landscape one for wide screens
// and a portrait one for phones. Sizes and flat border colours come from the build script
// (plates.json in the work folder, see static/k6-model/MEDIA.md).

export type PlateId = 'land' | 'phone';
export type Reading = 'heat' | 'frame' | 'points';

export const READINGS: readonly Reading[] = ['heat', 'frame', 'points'];

export type Rgb = readonly [number, number, number];
/** A place on the model, as fractions of the original render inside the canvas. */
export type Spot = readonly [number, number];

export interface Plate {
	id: PlateId;
	/** canvas size in px */
	w: number;
	h: number;
	/** the original render inside the canvas: x, y, w, h */
	inner: readonly [number, number, number, number];
	flat: Record<'base' | Reading, Rgb>;
	/** lens radius as a fraction of the inner width */
	lens: number;
	spots: { plant: Spot; tower: Spot; homes: Spot; centre: Spot; rest: Spot };
}

export const PLATES: Record<PlateId, Plate> = {
	land: {
		id: 'land',
		w: 3108,
		h: 1804,
		inner: [420, 300, 2688, 1504],
		flat: { base: [206, 199, 198], heat: [0, 1, 99], frame: [32, 29, 26], points: [0, 0, 0] },
		lens: 0.142,
		spots: {
			plant: [0.812, 0.612],
			tower: [0.412, 0.43],
			homes: [0.852, 0.275],
			centre: [0.62, 0.5],
			rest: [0.612, 0.455]
		}
	},
	phone: {
		id: 'phone',
		w: 1520,
		h: 3288,
		inner: [0, 600, 1520, 2688],
		flat: { base: [205, 199, 199], heat: [0, 2, 97], frame: [31, 29, 27], points: [0, 0, 0] },
		lens: 0.265,
		spots: {
			plant: [0.71, 0.668],
			tower: [0.29, 0.598],
			homes: [0.69, 0.522],
			centre: [0.5, 0.62],
			rest: [0.47, 0.6]
		}
	}
};

/** Phones in portrait get the portrait plate; everything else the landscape one. */
export const PHONE_QUERY = '(max-aspect-ratio: 17/25)';
/** Small landscape screens take the half-size files. */
export const HALF_QUERY = '(max-width: 900px)';

export function files(plate: PlateId, half: boolean) {
	const s = plate === 'land' && half ? '-h' : '';
	return {
		base: `media/${plate}-base${s}.webp`,
		heat: `media/${plate}-heat${s}.webp`,
		frame: `media/${plate}-frame${s}.webp`,
		points: `media/${plate}-points${s}.webp`,
		depth: `media/${plate}-depth.webp`
	};
}

/** A spot in canvas px. */
export function toCanvas(plate: Plate, [u, v]: Spot): [number, number] {
	const [x, y, w, h] = plate.inner;
	return [x + u * w, y + v * h];
}

export const css = ([r, g, b]: Rgb) => `rgb(${r} ${g} ${b})`;
