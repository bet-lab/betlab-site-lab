// The landing's AI scene as transfer learning (`?ai=s2`, scenes.ts `trialPhoto`): the two buildings of `?ai=s` across
// their paved square, an old one with years of metered days on the left, a new one with none on the right.
//
// Nothing is drawn over the photograph but the photograph itself in another light, and two readings in the sky, each over
// its building: for how long the old one has been measured, and how far off the forecast of the new one is, which falls
// as its rooms come on. The light is a second plate of the photograph, every room lit behind its glass and the paving in sun (`ai-transfer-2-lit-*`, MEDIA.md), shows through the windows and the
// slabs, one window or one slab at a time. The windows are rectangles of the picture (both fronts face the camera
// square on); a slab is a piece of a strip between two receding joints, from one cross joint to the next, all met in
// the photograph (a point of the ground at a joint X', in camera heights, and a row y lies at x = vx + X' (y − hy)).
//
// One cycle of CYCLE seconds:
// 1. learn: a day passes in the old building and another begins. Its rooms come on from the left, the lower floors
//    first, go out from the top right, and a few stay on late (`latesIn`): the building's habit. With the second morning
//    slab after slab at its foot takes the sun;
// 2. carry: the sun goes from slab to slab across the square, in front of the gap, to the new building's foot; a slab
//    comes up, holds and goes down again, the way it went staying faintly on the stone;
// 3. use: as the sun comes in under them, the new building's rooms come on as brightly as the old one's and in the same
//    habit, from the left, the lower floors first; then evening and morning pass in both at once, the same few rooms
//    late in each.
//
// Where the story goes with the reader's scroll (`Painter.frame`'s `tell`), it is told once and without the days between: the
// old building's day comes and goes; the sun crosses the square; a day comes and goes in both. It ends in the evening, the
// same few rooms lit in either building and the way between them still on the stone. Each room has its places in the story
// and is lit or not by whether the reader has come past them, so that wherever the scroll stands there is a whole picture;
// only the switching goes by time, and what lives in a picture that stands: thin cloud over the sun on the stone, and
// somebody in a lit room.
import type { Lang, Text } from '#lib/site/topics.js';
import type { FrameId, MakePainter, View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, scaleOf, stagePhoto } from './ai-plate.js';
import { EDGE, FIGURE, INK, LOW, NAME, roomFor, sizesIn, tallOf, under } from './ai-reading.js';
import { clamp, ease } from './depth-cam.js';
import { storyOf, watch } from './sight.js';

/** a room's window, photograph px (x0, y0, x1, y1), its place along the front (0 left … 1 right) and its floor (0 the ground) */
type Room = { r: readonly [number, number, number, number]; x: number; f: number };
type Pair = readonly [number, number];
type Geo = {
	/** the photograph's size, and the part of it the stage shows (x0, y0, w, h) */
	w: number;
	h: number;
	cut: readonly [number, number, number, number];
	/** the paving's vanishing point */
	vx: number;
	hy: number;
	/** the receding joints met in the photograph, X' (camera heights), and their step past either end */
	joints: readonly number[];
	step: number;
	/** each strip's cross joints, photograph y, from the buildings' foot toward the viewer; past either end, `plain` */
	rows: readonly (readonly number[])[];
	plain: readonly number[];
	/** the way across: from under the old front to under the new one (photograph x), and its nearest row half way (y) */
	way: Pair;
	near: number;
	old: Room[];
	neu: Room[];
	/** the rooms that stay on late (`latesIn`): their column in the old front and in the new one, where the box shows it */
	late: Pair;
	/** the sky's: the higher of the two roofs (y), and where the new building's side and its front begin (x), shares of the shown part */
	roof: number;
	side: number;
	corner: number;
};

/** a front's rooms: columns (x0, x1) × floors (y0, y1, from the top down), gaps left out */
const front = (cols: readonly Pair[], floors: readonly Pair[], base: number, skip: (c: number, f: number) => boolean = () => false): Room[] =>
	floors.flatMap(([y0, y1], i) => cols.flatMap(([x0, x1], c) => (skip(c, i) ? [] : [{ r: [x0, y0, x1, y1] as const, x: c / (cols.length - 1), f: base + floors.length - 1 - i }])));
/** a ground floor whose windows do not stand under the floors' columns */
const ground = (wins: readonly (readonly [number, number, number])[], y0: number, y1: number): Room[] => wins.map(([x0, x1, x]) => ({ r: [x0, y0, x1, y1] as const, x, f: 0 }));

const GEO: Record<FrameId, Geo> = {
	L: {
		w: 2336,
		h: 1752,
		cut: [118, 176, 2100, 1575],
		vx: 1164,
		hy: 1364.6,
		joints: [
			-5.566, -5.256, -4.944, -4.644, -4.332, -4.038, -3.728, -3.424, -3.112, -2.802, -2.49, -2.178, -1.864, -1.55, -1.234, -0.92, -0.608, -0.292, 0.026, 0.34, 0.656, 0.974,
			1.294, 1.612, 1.932, 2.26, 2.576, 2.892, 3.212, 3.522, 3.854, 4.166, 4.478, 4.788, 5.12
		],
		step: 0.3148,
		rows: [
			[1455, 1468, 1481, 1497, 1512, 1533, 1566],
			[1455, 1481, 1497, 1513, 1566],
			[1455, 1481, 1506, 1527, 1566, 1598],
			[1455, 1466, 1481, 1510, 1538, 1566, 1592, 1620],
			[1455, 1469, 1481, 1508, 1529, 1566, 1600, 1643],
			[1455, 1481, 1508, 1534, 1566, 1616, 1662],
			[1455, 1481, 1510, 1566, 1626, 1665, 1694],
			[1455, 1481, 1510, 1544, 1566, 1613, 1654, 1707],
			[1455, 1481, 1511, 1539, 1566, 1626, 1666, 1693, 1726],
			[1455, 1481, 1512, 1538, 1566, 1597, 1708, 1743],
			[1455, 1481, 1499, 1526, 1566, 1606, 1644, 1692, 1726],
			[1455, 1481, 1510, 1566, 1616, 1680, 1708],
			[1455, 1465, 1481, 1511, 1532, 1566, 1607, 1644, 1726],
			[1455, 1465, 1481, 1511, 1526, 1566, 1599, 1631, 1676, 1738],
			[1455, 1481, 1510, 1530, 1566, 1607, 1641, 1719],
			[1455, 1481, 1500, 1517, 1543, 1566, 1598, 1631, 1702, 1737],
			[1455, 1481, 1504, 1530, 1566, 1605, 1661, 1718],
			[1455, 1481, 1505, 1538, 1566, 1627, 1672, 1701, 1736],
			[1455, 1481, 1511, 1532, 1566, 1603, 1638, 1686, 1716],
			[1455, 1468, 1481, 1532, 1566, 1610, 1648, 1734],
			[1455, 1466, 1481, 1538, 1566, 1586, 1637, 1684, 1714],
			[1455, 1481, 1510, 1529, 1566, 1592, 1626, 1670, 1734],
			[1455, 1481, 1510, 1548, 1566, 1586, 1635, 1659, 1714],
			[1455, 1481, 1504, 1518, 1566, 1592, 1646, 1733],
			[1455, 1481, 1510, 1537, 1566, 1612, 1680],
			[1455, 1481, 1510, 1538, 1566, 1625, 1696, 1730],
			[1455, 1481, 1507, 1544, 1566, 1586, 1642, 1683, 1712],
			[1455, 1481, 1508, 1522, 1544, 1566, 1615, 1652, 1696, 1730],
			[1455, 1481, 1492, 1509, 1528, 1550, 1566, 1587, 1620, 1662, 1710],
			[1455, 1481, 1492, 1508, 1535, 1566, 1611, 1671],
			[1455, 1481, 1513, 1536, 1566, 1592, 1638],
			[1455, 1481, 1515, 1533, 1566, 1610],
			[1455, 1481, 1510, 1566, 1603],
			[1455, 1481, 1510, 1566, 1597]
		],
		plain: [1455, 1481, 1510, 1538, 1566, 1600],
		way: [430, 2060],
		near: 1622,
		// seven columns (the first cut by the frame), three floors over a ground floor with a door
		old: [
			...front([[0, 40], [115, 180], [255, 320], [395, 460], [535, 600], [675, 740], [820, 872]], [[783, 880], [938, 1040], [1100, 1205]], 1),
			...ground([[0, 22, 0], [108, 165, 0.17], [388, 448, 0.5], [530, 592, 0.67], [673, 735, 0.83], [820, 872, 1]], 1278, 1393)
		],
		// three columns of the main block (its loggias left out) and one of the lower block, which has no top floor
		neu: [
			...front([[1533, 1652], [1737, 1857], [1938, 2060], [2132, 2232]], [[668, 778], [822, 935], [975, 1088], [1130, 1243], [1293, 1433]], 0, (c, i) => c === 3 && i === 0)
		],
		late: [4, 1],
		roof: 0.2405,
		side: 0.57,
		corner: 0.603
	},
	V: {
		w: 1817,
		h: 2272,
		cut: [91, 227, 1635, 2044],
		vx: 902,
		hy: 1761.7,
		joints: [
			-3.674, -3.418, -3.126, -2.842, -2.564, -2.278, -1.994, -1.708, -1.42, -1.132, -0.844, -0.556, -0.266, 0.026, 0.316, 0.606, 0.898, 1.194, 1.484, 1.782, 2.08, 2.37, 2.66, 2.958,
			3.254, 3.55
		],
		step: 0.2883,
		rows: [
			[1873, 1894, 1912, 1952, 1985, 2030],
			[1873, 1912, 1931, 1954, 2030],
			[1873, 1890, 1912, 1931, 1954, 1978, 1998, 2030, 2070],
			[1873, 1893, 1912, 1956, 1992, 2030, 2082],
			[1873, 1883, 1912, 1931, 1956, 1976, 2030, 2106, 2146],
			[1873, 1884, 1912, 1939, 1954, 1976, 2004, 2030, 2082, 2130, 2194],
			[1873, 1894, 1912, 1932, 1955, 1984, 2030, 2094, 2178, 2215],
			[1873, 1895, 1912, 1932, 1956, 1982, 2030, 2082, 2130, 2178, 2238],
			[1873, 1894, 1912, 1926, 1946, 1974, 2030, 2054, 2080, 2114, 2172, 2210, 2254],
			[1873, 1887, 1912, 1954, 1981, 2030, 2082, 2126, 2229],
			[1873, 1912, 1940, 1963, 2007, 2030, 2071, 2114, 2207, 2253],
			[1873, 1895, 1912, 1932, 1953, 1980, 2030, 2080, 2154, 2228],
			[1873, 1912, 1947, 1992, 2030, 2070, 2109, 2168, 2206, 2252],
			[1873, 1912, 1933, 1955, 1982, 2030, 2077, 2124, 2185, 2226],
			[1873, 1912, 1953, 1983, 2030, 2086, 2136, 2191, 2249],
			[1873, 1894, 1912, 1992, 2030, 2056, 2122, 2183, 2223],
			[1873, 1912, 1926, 1953, 1978, 2030, 2063, 2108, 2165, 2248],
			[1873, 1912, 1954, 2004, 2030, 2055, 2119, 2181, 2223],
			[1873, 1912, 1946, 1964, 2001, 2030, 2063, 2102, 2134, 2247],
			[1873, 1884, 1912, 1954, 2006, 2030, 2088, 2138, 2178, 2219],
			[1873, 1894, 1912, 1954, 1991, 2030, 2106, 2173],
			[1873, 1889, 1912, 1950, 1970, 2000, 2030, 2075, 2130],
			[1873, 1912, 1952, 1970, 1999, 2030, 2098],
			[1873, 1912, 1929, 1952, 1978, 2006, 2030, 2056],
			[1873, 1912, 1929, 1951, 1986, 2008, 2030]
		],
		plain: [1873, 1912, 1933, 1956, 1982, 2030, 2080],
		way: [250, 1600],
		near: 2092,
		old: [
			...front([[0, 48], [140, 219], [309, 388], [486, 550]], [[1006, 1135], [1209, 1341], [1416, 1556]], 1),
			...ground([[0, 35, 0], [134, 210, 0.33], [309, 384, 0.67], [486, 548, 1]], 1650, 1797)
		],
		neu: front([[1352, 1497], [1600, 1745]], [[855, 1005], [1057, 1207], [1257, 1405], [1457, 1607], [1666, 1851]], 0),
		late: [2, 0],
		roof: 0.239,
		side: 0.597,
		corner: 0.647
	}
};

/** one cycle, s, and its steps */
const CYCLE = 17.8;
/** learn: the old building's days, DAY s each, the second one lasting through the way across */
const LEARN = 0.2;
const DAY = 2.9;
/** the slabs at its foot come up one after another from here on, and the way across begins */
const GATHER = 3.7;
const CARRY = [5.2, 8.9] as const;
/** use: the new building's day begins as the sun reaches its foot, then an evening and a morning in both */
const USE = 7.4;
const USE_DAY = 4.6;
/** the way's last light goes with that evening; then both fronts, the top right first */
const FADE = [10.8, 12.6] as const;
const OUT = [16.4, 17.4] as const;
/** the still (reduced motion): the new building lit as the old one is, the way across still on the stone */
const STILL_T = 10.1;

// ---- by the scroll, in shares of the story -------------------------------------------------------------------------------
/** the rooms come on and go out in the habit's order: the old building's day, then the day of both */
const LEARNS = { on: [0.02, 0.14], off: [0.18, 0.29] } as const;
const USES = { on: [0.53, 0.68], off: [0.75, 0.86] } as const;
/** the sun's way: from the old building's foot on to the new one's */
const CROSS = [0.3, 0.56] as const;
/** what a slab keeps of it, one that holds a trace and one that does not */
const LEFT = [0.86, 0.3] as const;
/** s a room takes to light and to go out, however far the scroll has gone */
const SWITCH = { on: 0.12, off: 0.1 } as const;
/** not asked for a frame for longer than this, s, the picture stands at once where the story is */
const STALE = 1;
/** thin cloud before the sun: how much of the light it takes, how long it is from one to the next, s, and how many there are
 *  over the way at a time */
const CLOUD = { takes: 0.34, every: 9, over: 0.7 } as const;
/** a lit room is so much darker at times, each at its own pace */
const STIRS = 0.12;

// ---- readings ----------------------------------------------------------------------------------------------------------
/** a reading: its name in two halves, which may stand on two lines; the first half for a narrow box; the whole of it in fewer words,
 *  for a box too low for two lines and too narrow for it on one; a name without the building where there is no room for that
 *  either; and its unit */
type Says = { readonly name: readonly [Text, Text]; readonly first?: Text; readonly brief?: Text; readonly short: Text; readonly unit: Text };
const OLD: Says = {
	name: [{ en: 'Old building,', ko: '오래된 건물,' }, { en: 'measured for', ko: '재어 온 지' }],
	short: { en: 'Measured for', ko: '재어 온 지' },
	unit: { en: 'years', ko: '년' }
};
const NEW: Says = {
	name: [{ en: 'New building after 3 days,', ko: '사흘 잰 새 건물,' }, { en: 'energy forecast off by', ko: '에너지 예측이 빗나가는 폭' }],
	first: { en: 'New, after 3 days,', ko: '사흘 잰 새 건물,' },
	brief: { en: 'New, after 3 days, energy forecast off by', ko: '사흘 잰 새 건물, 에너지 예측 오차' },
	short: { en: 'Energy forecast off by', ko: '에너지 예측이 빗나가는 폭' },
	unit: { en: '', ko: '' }
};
const YEARS = '10';
/** The mean absolute error of the new building's hourly forecast over its next eight weeks, % of its load: learnt from its own
 *  first three days, and from the old building's ten years fitted to those days (notes/e3-strata-v2.md) */
const OFF = [15, 9] as const;
/** when they come up: the old building's with its day, the new one's once all the rooms of that day have come on; by the clock, s,
 *  and in shares of the story */
const SAID = { clock: [0.2, 1.7], tell: [0.02, 0.16] } as const;
/** s a reading takes to come, by the clock and by the scroll, and to go */
const COMING = [0.35, 0.14] as const;
const GOING = 0.6;

/** a small fixed draw, 0–1 */
const draw01 = (a: number, b: number) => {
	const s = Math.sin(a * 91.17 + b * 47.31 + 3.7) * 24634.6345;
	return s - Math.floor(s);
};

/** the rooms that stay on late in either building, the same few: two above each other in a column, one and two floors up,
 *  and the lower one's neighbour. Their columns stand whole in the box (`x0` … `x1`, from `y0` down, photograph px), the
 *  nearest to their own (`Geo.late`); a box that shows only one column of a front has no neighbour in either, and one too
 *  low for the first floor has them on the ground floor */
const latesIn = (g: Geo, x0: number, y0: number, x1: number) => {
	const floor = (rooms: readonly Room[], f: number) => rooms.filter((q) => q.f === f);
	const up = [g.old, g.neu].every((rooms) => floor(rooms, 1)[0].r[1] >= y0) ? 1 : 0;
	const place = (rooms: readonly Room[], home: number) => {
		const seen = floor(rooms, up).flatMap((q, c) => (q.r[0] >= x0 && q.r[2] <= x1 ? [c] : []));
		const wide = seen.filter((c) => seen.includes(c + 1));
		// none whole in a very narrow box: the one that shows the most
		const part = floor(rooms, up).map((q) => Math.min(q.r[2], x1) - Math.max(q.r[0], x0));
		const from = wide.length ? wide : seen.length ? seen : [part.indexOf(Math.max(...part))];
		return { col: from.reduce((a, c) => (Math.abs(c - home) < Math.abs(a - home) ? c : a)), wide: wide.length > 0 };
	};
	const [a, b] = [place(g.old, g.late[0]), place(g.neu, g.late[1])];
	const set = (rooms: readonly Room[], col: number) => new Set([floor(rooms, up)[col], ...(up ? [floor(rooms, 2)[col]] : []), ...(a.wide && b.wide ? [floor(rooms, up)[col + 1]] : [])]);
	return { old: set(g.old, a.col), neu: set(g.neu, b.col) };
};
/** the habit: how brightly a room is lit at an hour of the day (0–1), the same in both buildings */
const habit = (q: Room, isLate: boolean, hour: number) => {
	const on = 0.03 + 0.24 * q.x + 0.05 * q.f;
	const off = isLate ? 2 : 0.8 + 0.12 * (1 - q.x) - 0.022 * q.f;
	return ease((hour - on) / 0.09) * (1 - ease((hour - off) / 0.07));
};

/** a room's place in the order the habit has them come on (0–1), and in the one it has them go out: the same in both */
const comesOn = (q: Room) => (0.24 * q.x + 0.05 * q.f) / 0.44;
const goesOut = (q: Room) => (0.12 * (1 - q.x) + 0.022 * (4 - q.f)) / 0.208;

type Slab = {
	/** its four corners, the photograph's shown part (fractions) */
	p: readonly number[];
	/** along the way (0 the old foot … 1 the new one) */
	u: number;
	/** how strongly it takes the sun: less toward the way's edges and far to the side, where a slab is seen as a sliver */
	k: number;
	/** when it is up, s, and whether it holds a trace afterwards */
	on: number;
	keeps: boolean;
	gathers: boolean;
};

const slabsOf = (g: Geo): Slab[] => {
	const [cx, cy, cw, ch] = g.cut;
	const n = g.joints.length;
	const joint = (k: number) => (k < 0 ? g.joints[0] + k * g.step : k > n - 1 ? g.joints[n - 1] + (k - n + 1) * g.step : g.joints[k]);
	const foot = g.plain[0] - g.hy;
	const out: (Slab & { col: number; y: Pair })[] = [];
	const span = CARRY[1] - CARRY[0];
	for (let k = -16; k < n + 14; k++) {
		const rows = g.rows[k] ?? g.plain;
		for (let i = 0; i + 1 < rows.length; i++) {
			// a px inside its joints, which stay as the photograph has them
			const y0 = rows[i] + 0.9;
			const y1 = rows[i + 1] - 0.9;
			const a = joint(k);
			const b = joint(k + 1);
			const mid = (y0 + y1) / 2 - g.hy;
			const x = g.vx + ((a + b) / 2) * mid;
			if (x < cx - 60 || x > cx + cw + 60) continue;
			const u = (x - g.way[0]) / (g.way[1] - g.way[0]);
			// the way's middle: along the old foot, out toward the viewer across the gap, and in to the new foot
			const bow = Math.sin(Math.PI * clamp((u - 0.12) / 0.76)) ** 1.2;
			const from = Math.log(foot * 1.32);
			const c = from + (Math.log(g.near - g.hy) - from) * bow;
			const off = Math.abs(Math.log(mid) - c) / (0.3 + 0.1 * bow);
			const r = draw01(k * 7.3, i + 2.1);
			// ragged at its edges: whole in the middle, a slab here and there farther out
			const ends = ease((u + 0.16) / 0.16) * ease((1.14 - u) / 0.14);
			if (off > 0.55 + 0.75 * r || r > 0.25 + ends) continue;
			const gathers = u < 0.27;
			const v = draw01(k * 3.7 + 9, i * 5.3);
			out.push({
				p: [[a, y0, 1], [b, y0, -1], [b, y1, -1], [a, y1, 1]].flatMap(([q, y, side]) => [(g.vx + q * (y - g.hy) + side - cx) / cw, (y - cy) / ch]),
				u,
				k: (0.62 + 0.38 * draw01(k, i * 3.1)) * (1 - 0.6 * ease((off - 0.2) / 0.85)) * (1 - 0.7 * ease((Math.abs((a + b) / 2) - 2.7) / 2)),
				on: gathers ? GATHER + (CARRY[0] - GATHER) * clamp(0.75 * clamp(u / 0.27) + 0.25 * v) : CARRY[0] + span * ((u - 0.27) / 0.78) + 0.34 * (v - 0.5),
				keeps: draw01(k * 1.9, i + 0.7) < 0.62,
				gathers,
				col: k,
				y: [y0, y1]
			});
		}
	}
	// none on its own: a slab in light has another beside it or next to it in its strip
	return out.filter((s) => out.some((o) => o !== s && Math.abs(o.col - s.col) < 2 && o.y[0] < s.y[1] + 4 && o.y[1] > s.y[0] - 4));
};

/** a slab's light at a moment: up in half a second, held, down to a trace (or to nothing), and, in the loop, out with the way */
const UP = 0.5;
const HOLD = 1.6;
const DOWN = 1.6;
const TRACE = 0.55;
/** the light around the slabs: its strength, and the scale it is blurred at */
const SPILL = 0.5;
const SOFT = 0.09;
const slabUp = (s: Slab, t: number, left: number) => {
	if (t <= s.on) return 0;
	const go = s.gathers ? CARRY[0] + 0.9 + 1.2 * clamp(s.u / 0.27) : s.on + HOLD;
	return s.k * ease((t - s.on) / UP) * (1 - (1 - left) * ease((t - go) / DOWN));
};
const slabAt = (s: Slab, t: number) => slabUp(s, t, s.keeps ? TRACE : 0) * (1 - ease((t - (FADE[0] + 0.7 * s.u)) / (FADE[1] - FADE[0] - 0.7)));

export const makeAITransfer2: MakePainter = ({ front: ctx, frame, lang: first }) => {
	const g = GEO[frame];
	const me = claimAI(ctx.canvas);
	const active = () => ownsAI(ctx.canvas, me);
	const slabs = slabsOf(g);
	let late = latesIn(g, 0, 0, g.w);
	let lang: Lang = first;
	let view: View | undefined;
	/** the new building's rooms this box shows */
	let shown: readonly Room[] = g.neu;
	/** the loop goes on where it was: on a turned screen, and on the page its link leads to */
	const story = storyOf<{ clock: number; air: number; told?: number }>(ctx.canvas, 'transfer learning');
	let clock = story.from?.clock ?? 0;
	/** what the cloud goes by where the story goes with the scroll, s; how far that is told, and when it was last asked for */
	let air = story.from?.air ?? 0;
	let told = story.from?.told;
	let asked = -Infinity;
	const keep = () => story.keep({ clock, air, told });
	const eye = watch(ctx.canvas);
	const again = () => draw();
	const plate = makePlate(frame, 'ai-transfer-2', 'lit', active, again);
	const photo = stagePhoto(ctx.canvas, frame, 'ai-transfer-2', active, again);

	/** the slabs in light, cut out of the plate on a canvas of the paving's size */
	const sheet = typeof document === 'undefined' ? null : document.createElement('canvas');
	/** the same slabs, very small: drawn large again, the light a slab gives the stone around it */
	const soft = typeof document === 'undefined' ? null : document.createElement('canvas');
	const [cx, cy, cw, ch] = g.cut;
	const top = (g.plain[0] - cy) / ch;

	const windows = (im: HTMLImageElement, rooms: readonly Room[], level: (q: Room) => number) => {
		const v = view!;
		for (const q of rooms) {
			const a = level(q);
			if (a < 0.004) continue;
			const [x0, y0, x1, y1] = [(q.r[0] - cx) / cw, (q.r[1] - cy) / ch, (q.r[2] - cx) / cw, (q.r[3] - cy) / ch];
			const [l, r] = [Math.max(0, x0), Math.min(1, x1)];
			if (r <= l) continue;
			ctx.globalAlpha = clamp(a);
			ctx.drawImage(im, l * im.naturalWidth, y0 * im.naturalHeight, (r - l) * im.naturalWidth, (y1 - y0) * im.naturalHeight, v.ox + l * v.dw, v.oy + y0 * v.dh, (r - l) * v.dw, (y1 - y0) * v.dh);
		}
		ctx.globalAlpha = 1;
	};

	const paving = (im: HTMLImageElement, level: (s: Slab) => number) => {
		const v = view!;
		const c = sheet?.getContext('2d');
		const b = soft?.getContext('2d');
		if (!sheet || !soft || !c || !b) return;
		const y0 = Math.max(0, Math.floor(v.oy + top * v.dh));
		const h = v.H - y0;
		if (h < 2) return;
		const lights = slabs.map((s) => ({ p: s.p, a: level(s) })).filter((s) => s.a > 0.004);
		if (!lights.length) return;
		const fill = (to: CanvasRenderingContext2D, scale: number) => {
			const [W, H] = [Math.max(1, Math.round(v.W * scale)), Math.ceil(h * scale)];
			if (to.canvas.width !== W || to.canvas.height !== H) {
				to.canvas.width = W;
				to.canvas.height = H;
			}
			to.setTransform(1, 0, 0, 1, 0, 0);
			to.globalCompositeOperation = 'source-over';
			to.clearRect(0, 0, W, H);
			to.setTransform(scale, 0, 0, scale, 0, -y0 * scale);
			to.fillStyle = '#000';
			for (const { p, a } of lights) {
				to.globalAlpha = clamp(a);
				to.beginPath();
				for (let i = 0; i < 8; i += 2) to[i ? 'lineTo' : 'moveTo'](v.ox + p[i] * v.dw, v.oy + p[i + 1] * v.dh);
				to.closePath();
				to.fill();
			}
			to.globalAlpha = 1;
			return [W / scale, H / scale] as const;
		};
		const [sw, sh] = fill(c, scaleOf(ctx.canvas, v));
		const [bw, bh] = fill(b, SOFT);
		c.globalCompositeOperation = 'destination-over';
		c.globalAlpha = SPILL;
		c.imageSmoothingQuality = 'high';
		c.drawImage(soft, 0, y0, bw, bh);
		c.globalAlpha = 1;
		c.globalCompositeOperation = 'source-in';
		c.drawImage(im, 0, top * im.naturalHeight, im.naturalWidth, (1 - top) * im.naturalHeight, v.ox, v.oy + top * v.dh, v.dw, (1 - top) * v.dh);
		ctx.drawImage(sheet, 0, y0, sw, sh);
	};

	/** what there is to see at a moment, whatever the story goes by: how brightly a room of either building is lit, and a slab;
	 *  how plain the readings are (0–1), and how many of the new building's rooms the habit has come to (0–1) */
	type Moment = { old(q: Room): number; neu(q: Room): number; slab(s: Slab): number; said: Pair; learnt: number };
	/** a share of the rooms shown */
	const share = (of: (q: Room) => number) => shown.reduce((sum, q) => sum + of(q), 0) / Math.max(1, shown.length);

	/** the loop at its clock */
	const byTime = (): Moment => {
		const t = clock % CYCLE;
		/** a day of `len` s, its night, and a second morning, whose light stays: `at` s into them */
		const days = (q: Room, isLate: boolean, at: number, len: number) => {
			if (at <= 0) return 0;
			if (at < len) return habit(q, isLate, at / len);
			return isLate ? 1 : habit(q, false, Math.min(at / len - 1, 0.7));
		};
		const out = (q: Room) => 1 - ease((t - (OUT[0] + 0.4 * (1 - q.x) + 0.08 * (4 - q.f))) / 0.5);
		// the old building is lit since its second morning, until the new building's first evening
		const since = t - USE;
		return {
			old: (q) => (since > 0.7 * USE_DAY ? days(q, late.old.has(q), since, USE_DAY) : days(q, late.old.has(q), t - LEARN, DAY)) * out(q),
			neu: (q) => days(q, late.neu.has(q), since, USE_DAY) * out(q),
			slab: (s) => slabAt(s, t),
			said: SAID.clock.map((at) => ease((t - at) / COMING[0]) * (1 - ease((t - OUT[0]) / GOING))) as unknown as Pair,
			learnt: share((q) => habit(q, true, Math.min(1, since / USE_DAY)))
		};
	};

	// --- by the scroll ----------------------------------------------------------------------------------------------------

	/** how far each room's light has come, 0–1, evenly in time */
	const lamps = new Map([...g.old, ...g.neu].map((q) => [q, 0]));
	/** the same of the readings; and of the new building's rooms once they have come on, whether or not they are lit after */
	const said = [0, 0];
	const learnt = new Map(g.neu.map((q) => [q, 0]));
	/** the lights go on toward where the story stands, for `dt` s; for good, if that has no end */
	const settle = (tell: number, dt: number) => {
		const past = ([a, b]: Pair, order: number) => tell > a + (b - a) * order;
		const day = (q: Room, isLate: boolean, { on, off }: { on: Pair; off: Pair }) => past(on, comesOn(q)) && (isLate || !past(off, goesOut(q)));
		const toward = (x: number, on: boolean, up: number, down: number) => (on ? Math.min(1, x + dt / up) : Math.max(0, x - dt / down));
		const go = (q: Room, on: boolean) => lamps.set(q, toward(lamps.get(q)!, on, SWITCH.on, SWITCH.off));
		for (const q of g.old) go(q, day(q, late.old.has(q), LEARNS) || day(q, late.old.has(q), USES));
		for (const q of g.neu) {
			go(q, day(q, late.neu.has(q), USES));
			learnt.set(q, toward(learnt.get(q)!, past(USES.on, comesOn(q)), SWITCH.on, SWITCH.off));
		}
		SAID.tell.forEach((at, i) => (said[i] = toward(said[i], tell > at, COMING[1], COMING[1])));
	};
	const stirs = new Map([...g.old, ...g.neu].map((q, i) => [q, { pace: 0.7 + 0.6 * draw01(i, 1.3), from: 6.3 * draw01(i, 4.1) }]));
	const lamp = (q: Room) => {
		const { pace, from } = stirs.get(q)!;
		return ease(lamps.get(q)!) * (1 - STIRS * (0.5 + 0.5 * Math.sin(air * pace + from)));
	};
	const byScroll = (tell: number): Moment => {
		const t = GATHER + ((tell - CROSS[0]) / (CROSS[1] - CROSS[0])) * (CARRY[1] + 0.4 - GATHER);
		return {
			old: lamp,
			neu: lamp,
			slab: (s) => slabUp(s, t, LEFT[s.keeps ? 0 : 1]) * (1 - CLOUD.takes * (0.5 + 0.5 * Math.sin(2 * Math.PI * (s.u * CLOUD.over - air / CLOUD.every)))),
			said: [ease(said[0]), ease(said[1])],
			learnt: share((q) => ease(learnt.get(q)!))
		};
	};

	// ----------------------------------------------------------------------------------------------------------------------

	// --- the readings -----------------------------------------------------------------------------------------------------

	/** where the two begin (x) and their feet (y) in this box, how large they are, and the lines of their names; nowhere, if it has
	 *  no room for them. `line`: a value stands after its name, on one line with it */
	type Words = { x: Pair; y: number; name: number; figure: number; line: boolean; names: readonly [readonly string[], readonly string[]] };
	let words: Words | undefined;
	let room = Infinity;
	const LEADING = 1.24;
	const measure = (font: string, text: string) => {
		ctx.font = font;
		return ctx.measureText(text).width;
	};
	const place = (v: View): Words | undefined => {
		const { name, figure: large, x, gap: most } = sizesIn(v.W);
		const [roof, side, corner] = [v.oy + g.roof * v.dh, v.ox + g.side * v.dw, v.ox + g.corner * v.dw];
		const whole = (s: Says) => [`${s.name[0][lang]} ${s.name[1][lang]}`];
		const halves = (s: Says) => s.name.map((half) => half[lang]);
		const narrow = (s: Says) => [(s.first ?? s.name[0])[lang], s.name[1][lang]];
		const brief = (s: Says) => (s.brief ? [s.brief[lang]] : whole(s));
		const short = (s: Says) => [s.short[lang]];
		/** `from`: the new building's stands no further to the left than this; `clear`: px kept over them */
		const set = (of: (s: Says) => string[], figure: number, line: boolean, from: number, clear = EDGE): Words | undefined => {
			const names = [of(OLD), of(NEW)] as const;
			const values = [measure(FIGURE(figure), YEARS) + figure * 0.2 + measure(NAME(name), OLD.unit[lang]), measure(FIGURE(figure), `${OFF[0]}%`)];
			const [a, b] = names.map((lines, i) => {
				const long = Math.max(...lines.map((l) => measure(NAME(name), l)));
				return line ? long + name * 0.5 + values[i] : Math.max(long, values[i]);
			});
			const at = Math.round(Math.min(corner, v.W - x - b));
			const tall = tallOf(figure, name, line) + (names[0].length - 1) * name * LEADING;
			const gap = Math.min(most, roof - tall - clear);
			if (gap < 2 || at < from || at < x + a + name * 1.2) return;
			room = roomFor(v.W, v.H, roof - gap - tall, x, at + b);
			return { x: [x, at], y: roof - gap, name, figure, line, names };
		};
		room = Infinity;
		ctx.save();
		const there =
			set(whole, large, false, side, most) ??
			set(halves, large, false, side, most) ??
			set(narrow, large, false, side, most) ??
			// (a letter's width out over the side of the new building, before a name is cut)
			set(narrow, large, false, side - name, most) ??
			set(whole, large, true, side) ??
			set(whole, LOW, true, side) ??
			set(whole, large, false, side) ??
			set(brief, large, false, side, most) ??
			set(brief, large, true, side) ??
			set(brief, LOW, true, side) ??
			set(brief, large, false, side) ??
			set(short, large, false, side) ??
			set(short, LOW, true, side) ??
			set(short, LOW, true, 0);
		ctx.restore();
		return there;
	};
	const speak = (now: Moment) => {
		if (!words) return;
		const { x, y, name, figure, line, names } = words;
		const say = (i: 0 | 1, value: string, unit: string) => {
			const a = now.said[i];
			if (a < 0.02) return;
			ctx.globalAlpha = a;
			ctx.font = NAME(name);
			const lines = names[i];
			lines.forEach((l, k) => ctx.fillText(l, x[i], y - (line ? 0 : under(figure)) - (lines.length - 1 - k) * name * LEADING));
			const after = x[i] + (line ? ctx.measureText(lines[0]).width + name * 0.5 : 0);
			const wide = measure(FIGURE(figure), value);
			ctx.fillText(value, after, y);
			ctx.font = NAME(name);
			if (unit) ctx.fillText(unit, after + wide + figure * 0.2, y);
		};
		ctx.save();
		ctx.textAlign = 'left';
		ctx.textBaseline = 'alphabetic';
		ctx.fillStyle = INK;
		say(0, YEARS, OLD.unit[lang]);
		say(1, `${Math.round(OFF[0] + (OFF[1] - OFF[0]) * now.learnt)}%`, NEW.unit[lang]);
		ctx.restore();
	};

	const draw = () => {
		if (!active()) return;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		const im = plate.img();
		if (!view || view.W < 2 || view.H < 2 || !im || !photo()) return;
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, 0, view.W, view.H);
		ctx.clip();
		const now = told === undefined ? byTime() : byScroll(told);
		windows(im, g.old, now.old);
		windows(im, g.neu, now.neu);
		paving(im, now.slab);
		speak(now);
		ctx.restore();
	};

	// words set before their faces have come in are set again in them (where they do not come, they stand as they are)
	if (typeof document !== 'undefined')
		for (const f of [NAME(15), FIGURE(22), FIGURE(30)])
			document.fonts?.load(f, `0123456789%${[OLD, NEW].flatMap((s) => [...s.name, s.short, s.unit]).map((x) => x.en + x.ko).join('')}`).then(
				() => {
					if (!active() || !view) return;
					words = place(view);
					draw();
				},
				() => {}
			);

	return {
		get room() {
			return room;
		},
		get waits() {
			return !plate.img() || !photo();
		},
		speak(l) {
			lang = l;
		},
		resize(v) {
			view = v;
			words = place(v);
			const x = (at: number) => cx + ((at - v.ox) / v.dw) * cw;
			shown = g.neu.filter((q) => q.r[0] < x(v.W));
			late = latesIn(g, x(0), cy - (v.oy / v.dh) * ch, x(v.W));
			plate.want(v, scaleOf(ctx.canvas, v));
			if (told !== undefined) settle(told, Infinity);
			draw();
		},
		frame(now, dt, tell) {
			if (!view) return;
			if (tell !== undefined) {
				settle(tell, told === undefined || now - asked > STALE ? Infinity : dt);
				told = tell;
				asked = now;
				air += dt;
				keep();
				draw();
				return;
			}
			told = undefined;
			// a round begins when the picture is seen, not behind another scene
			const at = eye.step(dt);
			if (at !== 'on') clock = 0;
			// (nor before its pictures are in: what they show would have begun without them)
			if (at !== 'away' && plate.img() && photo()) clock += dt;
			keep();
			draw();
		},
		still() {
			// the next such moment, never an earlier one
			const mark = Math.floor(clock / CYCLE) * CYCLE + STILL_T;
			clock = clock <= mark + 1e-6 ? mark : mark + CYCLE;
			told = undefined;
			keep();
			draw();
		},
		dispose() {
			leaveAI(ctx.canvas, me);
		}
	};
};
