// Where things are in the two photographs of the pair of houses (`prob-odds-*`, MEDIA.md): shares of the photograph for the
// layers, px of the photograph for the windows. Written by the tools that cut the layers, not by hand.
import type { FrameId, Pt } from '../scenes.js';

/** a window's shutter: a panel of the timber on the same wall */
export type Shutter = {
	/** the opening: top left, top right, bottom right, bottom left */
	q: readonly [Pt, Pt, Pt, Pt];
	/** its panel in the file, in the first weather's row, and how large it is */
	at: Pt;
	size: Pt;
	/** the side it comes out of: left (-1) or right (1), or one leaf from each (0) */
	way: -1 | 0 | 1;
	/** where the snow stands before it: the snow's top, from the right to the left */
	snow?: readonly Pt[];
};

export type House = {
	photo: Pt;
	/** where the land's file begins and the sky's ends, and the box of the water's (left, top, right, bottom) */
	land: number;
	sky: number;
	water: readonly [number, number, number, number];
	/** the shutters' file: how high one weather's row is, and how far a panel reaches past its opening above and below */
	row: number;
	pad: number;
	shutters: readonly Shutter[];
};

export const HOUSES: Record<FrameId, House> = {
	L: {
		photo: [2336, 1752],
		land: 0.534247,
		sky: 0.840183,
		water: [0, 0.868, 0.51, 0.948],
		row: 137,
		pad: 4,
		shutters: [
			{ q: [[256.6, 1278.4], [317, 1272.7], [317, 1390.4], [256.6, 1392]], at: [2, 2], size: [61, 126], way: -1, snow: [[317, 1388.6], [306, 1386.2], [294, 1385.4], [282, 1386], [272, 1387.6], [264, 1387.6], [256.6, 1386.2]] },
			{ q: [[607.6, 1306.8], [667.9, 1311], [667.9, 1383.9], [607.6, 1382.4]], at: [67, 2], size: [61, 84], way: 1, snow: [[667.9, 1369.4], [607.6, 1372]] },
			{ q: [[912.2, 1290.3], [991.8, 1296.8], [991.8, 1413.6], [912.2, 1412.6]], at: [132, 2], size: [80, 131], way: -1 },
			{ q: [[1540.4, 1277.2], [1651, 1267.7], [1651, 1392.6], [1540.4, 1393.8]], at: [216, 2], size: [111, 133], way: 0, snow: [[1651, 1379.6], [1595, 1379.2], [1540.4, 1379.8]] },
			{ q: [[1796.4, 1267.2], [1828.8, 1269.9], [1828.8, 1322.6], [1796.4, 1321.8]], at: [331, 2], size: [33, 63], way: 1 },
			{ q: [[1913.7, 1320.3], [1950.9, 1323], [1950.9, 1390.6], [1913.7, 1389.6]], at: [368, 2], size: [38, 78], way: 1 },
			{ q: [[2033.6, 1289.4], [2093.1, 1294], [2093.1, 1411.9], [2033.6, 1411]], at: [410, 2], size: [60, 130], way: -1 }
		]
	},
	V: {
		photo: [1817, 2272],
		land: 0.681338,
		sky: 0.869718,
		water: [0, 0.878, 1, 0.955],
		row: 111,
		pad: 4,
		shutters: [
			{ q: [[200.4, 1814], [246.4, 1809.6], [246.4, 1902.3], [200.4, 1903.3]], at: [2, 2], size: [46, 101], way: -1, snow: [[246.4, 1900.7], [200.4, 1901.1]] },
			{ q: [[473, 1836.2], [518.9, 1839.6], [518.9, 1896], [473, 1895]], at: [52, 2], size: [46, 67], way: 1, snow: [[518.9, 1881.3], [473, 1882.8]] },
			{ q: [[709.3, 1823.7], [771.4, 1829], [771.4, 1920], [709.3, 1919.2]], at: [102, 2], size: [63, 104], way: -1 },
			{ q: [[1198.3, 1812.6], [1284.2, 1805.5], [1284.2, 1903.6], [1198.3, 1904.2]], at: [169, 2], size: [86, 107], way: 0, snow: [[1284.2, 1888.9], [1250, 1887.9], [1198.3, 1889.3]] },
			{ q: [[1397.1, 1804.6], [1422.6, 1806.8], [1422.6, 1848.6], [1397.1, 1848.2]], at: [259, 2], size: [26, 52], way: 1 },
			{ q: [[1488.7, 1846.8], [1517.9, 1848.4], [1517.9, 1901.2], [1488.7, 1900.2]], at: [289, 2], size: [30, 62], way: 1 },
			{ q: [[1581.8, 1822.4], [1628.9, 1826.2], [1628.9, 1918.8], [1581.8, 1918]], at: [323, 2], size: [48, 104], way: -1 }
		]
	}
};
