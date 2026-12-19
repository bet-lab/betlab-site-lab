// The opening frame as the office of ?open=j2 read through PMV, one person at a time (`?open=j4`). The
// light is ?open=j3's: each person outside the comfort range takes the colour of their predicted mean
// vote on the seven-point scale (open-j3.ts). Here the picture explains it. In turn, a person is
// circled, everyone else's light dims, and a note stands beside them: their PMV, where it falls on the
// scale, and what it is made of — the PMV of a usual seat in this room, then the six inputs with each
// one's share, those that set the person apart written brighter. One in the sun by the windows (their
// mean radiant temperature, and they stand), one under the ceiling slot (the air there cooler and
// faster), one walking the aisle (their activity), one in a padded vest (their clothing), and one within
// the range — those of them the frame shows whole, with room for the note. The panel is the scale, the person circled marked on it, and the share of the room within
// the range.
//
// The usual seat: every input the room's own (air and surfaces 23 °C, still air, 30 %, seated office
// work, the clothing of those seated, the median). A share: the input's Shapley value, what setting that
// one input from the usual seat's to the person's adds to the PMV, averaged over every order of setting
// the six; the usual seat's PMV and the six shares add up to the person's.
//
// Files (own/open-j4…, MEDIA.md): as for ?open=j3. Where the people pointed at are: open-j4-marks.ts.
import type { Lang } from '#lib/site/topics.js';
import { pmv } from '../physics.js';
import { U, clamp, type Reading, type Run } from '../types.js';
import { canvasSize, canvasTexture, real } from './open-own.js';
import { PEOPLE } from './open-j2-people.js';
import {
	COMFORT,
	L,
	OPEN_J3_INK,
	PMV,
	PRESENT,
	RAMP,
	ROOM,
	frameAt,
	inputsOf,
	pmvFrag,
	scaleChart,
	signed,
	toAxis,
	within,
	css,
	type Inputs
} from './open-j3.js';
import { MARKS, STRIDE } from './open-j4-marks.js';
import { RAMP_B, cssB, dotB, pair, pmvFragB, scaleChartB } from './open-j3b.js';
import { UPRIGHT } from '../upright.js';

/** The ring's radii, of the person's height. */
const RING = [0.24, 0.42] as const;
/** Seconds each person is pointed at, and the fade at either end. */
const SLOT = 3.2;
const FADE = 0.3;
/** How long the panel's reading may lag the frame (FilmScene asks for it every 140 ms). */
const LAG = 0.16;

/** The room's own inputs, against which a person's are set: its air, surfaces and humidity, seated
 *  office work, and the clothing of those seated (the median, the chair's 0.1 clo with it). */
const seatedClo = PEOPLE.filter((r) => r[4])
	.map((r) => r[3] + 0.1)
	.sort((a, b) => a - b);
// its air speed relative to the body as for anyone (open-j3.ts inputsOf): still air, and seated work's own movement
const REF: Inputs = { ta: ROOM.ta, tr: ROOM.tr, v: ROOM.v + 0.3 * (1.1 - 1), rh: ROOM.rh, met: 1.1, clo: seatedClo[seatedClo.length >> 1] };
const KEYS = ['ta', 'tr', 'v', 'rh', 'met', 'clo'] as const;
const pmvOf = (x: Inputs) => pmv(x.ta, x.tr, x.v, x.rh, x.met, x.clo);
type Key = (typeof KEYS)[number];
/** The PMV of a usual seat in this room: every input the room's own. */
const USUAL = pmvOf(REF);
const FACT = [1, 1, 2, 6, 24, 120, 720];
/** Each input's share of how far a person's PMV lies from the usual seat's (its Shapley value: what
 *  setting that input to theirs adds, averaged over every order of setting the six). The shares add up:
 *  USUAL plus the six is their PMV. */
const shares = new Map<number, Record<Key, number>>();
const shareOf = (i: number) => {
	const had = shares.get(i);
	if (had) return had;
	const x = inputsOf(i);
	const out = {} as Record<Key, number>;
	for (const k of KEYS) {
		const others = KEYS.filter((j) => j !== k);
		let sum = 0;
		for (let m = 0; m < 1 << others.length; m++) {
			const mix: Inputs = { ...REF };
			let n = 0;
			others.forEach((j, b) => {
				if ((m >> b) & 1) {
					mix[j] = x[j];
					n++;
				}
			});
			sum += ((FACT[n] * FACT[others.length - n]) / FACT[KEYS.length]) * (pmvOf({ ...mix, [k]: x[k] }) - pmvOf(mix));
		}
		out[k] = sum;
	}
	shares.set(i, out);
	return out;
};
/** The shares as the note writes them (two decimals), the rounding's remainder given to the largest, so
 *  that the written numbers add up to the written PMV. */
const written = (i: number) => {
	const sh = shareOf(i);
	const r2 = (v: number) => Math.round(v * 100) / 100;
	const out = Object.fromEntries(KEYS.map((k) => [k, r2(sh[k])])) as Record<Key, number>;
	const left = r2(r2(PMV[i]) - r2(USUAL) - KEYS.reduce((a, k) => a + out[k], 0));
	const big = KEYS.reduce((a, k) => (Math.abs(sh[k]) > Math.abs(sh[a]) ? k : a), KEYS[0]);
	out[big] = r2(out[big] + left);
	return out;
};
/** An input counts as setting a person apart when its share is this large. */
const APART = 0.1;

const name = {
	en: { ta: 'Air temperature', tr: 'Mean radiant temp.', v: 'Air speed', rh: 'Humidity', met: 'Activity', clo: 'Clothing' },
	ko: { ta: '기온', tr: '평균 복사 온도', v: '풍속', rh: '습도', met: '대사량', clo: '착의량' }
} as const;
/** Shorter words for a narrow note, where the longer ones would run into the numbers. */
const short: Record<string, string> = { 'Mean radiant temp.': 'Radiant temp.', 'In the comfort range': 'In the range' };
/** The text as it fits in `room` at the font set: its shorter word if it must. */
const fit = (c: CanvasRenderingContext2D, t: string, room: number) => (c.measureText(t).width <= room || !short[t] ? t : short[t]);
const usualWord = { en: 'A usual seat in this room', ko: '이 방의 보통 자리' } as const;
const value = (k: (typeof KEYS)[number], x: Inputs) =>
	k === 'ta' || k === 'tr'
		? `${x[k].toFixed(1)} °C`
		: k === 'v'
			? `${x.v.toFixed(2)} m/s`
			: k === 'rh'
				? `${Math.round(x.rh)} %`
				: k === 'met'
					? `${x.met.toFixed(1)} met`
					: `${x.clo.toFixed(2)} clo`;
/** The scale's words, −3 … +3 (ASHRAE 55). */
const SEVEN = {
	en: ['Cold', 'Cool', 'Slightly cool', 'Neutral', 'Slightly warm', 'Warm', 'Hot'],
	ko: ['춥다', '서늘하다', '약간 서늘하다', '중립', '약간 따뜻하다', '따뜻하다', '덥다']
} as const;
const inRange = { en: 'In the comfort range', ko: '쾌적 범위 안' } as const;
const wordOf = (p: number, lang: Lang) => (within(p) ? inRange[lang] : SEVEN[lang][Math.round(clamp(p, -3, 3)) + 3]);

/** The note beside the person pointed at, painted at the canvas's pixel ratio. */
function note(c: CanvasRenderingContext2D, i: number, lang: Lang, r: number, w: number, sans: string, mono: string) {
	const x = inputsOf(i);
	const p = PMV[i];
	const push = written(i);
	const pad = 12 * r;
	const H = c.canvas.height;
	c.fillStyle = 'rgb(13 18 22 / 0.84)';
	c.fillRect(0, 0, w, H);
	c.strokeStyle = 'rgb(255 255 255 / 0.18)';
	c.lineWidth = r;
	c.strokeRect(r / 2, r / 2, w - r, H - r);
	// its PMV and the scale's word for it
	c.textBaseline = 'alphabetic';
	c.textAlign = 'left';
	c.fillStyle = 'rgb(255 255 255 / 0.72)';
	c.font = `400 ${11 * r}px ${sans}`;
	c.fillText('PMV', pad, pad + 16 * r);
	c.fillStyle = within(p) ? '#fff' : css(p);
	c.font = `500 ${19 * r}px ${mono}`;
	c.fillText(signed(p), pad + 32 * r, pad + 17 * r);
	const end = pad + 32 * r + c.measureText(signed(p)).width;
	c.textAlign = 'right';
	c.fillStyle = 'rgb(255 255 255 / 0.86)';
	c.font = `400 ${12 * r}px ${sans}`;
	c.fillText(fit(c, wordOf(p, lang), w - pad - end - 8 * r), w - pad, pad + 16 * r);
	// where it falls on the scale
	const y0 = pad + 28 * r;
	const sw = w - 2 * pad;
	const seg = sw / (RAMP.length - 1);
	// the range in grey, each colour centred on its own value and cut at the range's edges
	const lo = pad + toAxis(-COMFORT) * sw;
	const hi = pad + toAxis(COMFORT) * sw;
	c.fillStyle = 'rgb(255 255 255 / 0.2)';
	c.fillRect(lo, y0, hi - lo, 5 * r);
	RAMP.forEach((ink, k) => {
		if (!ink) return;
		const right = k / (RAMP.length - 1) > 0.5;
		const x0 = right && !RAMP[k - 1] ? hi : Math.max(right ? hi : pad, pad + (k - 0.5) * seg - 0.4);
		const x1 = !right && !RAMP[k + 1] ? lo : Math.min(right ? pad + sw : lo, pad + (k + 0.5) * seg + 0.4);
		if (x1 <= x0) return;
		c.fillStyle = ink;
		c.fillRect(x0, y0, x1 - x0, 5 * r);
	});
	const mx = pad + toAxis(p) * sw;
	c.fillStyle = '#fff';
	c.beginPath();
	c.moveTo(mx - 4 * r, y0 - 6 * r);
	c.lineTo(mx + 4 * r, y0 - 6 * r);
	c.lineTo(mx, y0 - 1 * r);
	c.closePath();
	c.fill();
	c.fillStyle = 'rgb(255 255 255 / 0.6)';
	c.font = `400 ${9.5 * r}px ${mono}`;
	c.textAlign = 'left';
	c.fillText('−3', pad, y0 + 16 * r);
	c.textAlign = 'center';
	c.fillText('0', pad + sw / 2, y0 + 16 * r);
	c.textAlign = 'right';
	c.fillText('+3', pad + sw, y0 + 16 * r);
	// the usual seat's PMV, then the six inputs with each one's share: together they make the PMV above;
	// those that set the person apart are brighter
	let y = y0 + 36 * r;
	c.textAlign = 'left';
	c.fillStyle = 'rgb(255 255 255 / 0.72)';
	c.font = `400 ${11.5 * r}px ${sans}`;
	c.fillText(usualWord[lang], pad, y);
	c.textAlign = 'right';
	c.font = `400 ${11.5 * r}px ${mono}`;
	c.fillText(signed(Math.round(USUAL * 100) / 100), w - pad, y);
	c.fillStyle = 'rgb(255 255 255 / 0.16)';
	c.fillRect(pad, y + 5 * r, w - 2 * pad, Math.max(1, 0.75 * r));
	y += 18 * r;
	for (const k of KEYS) {
		const apart = Math.abs(push[k]) >= APART;
		c.textAlign = 'left';
		c.fillStyle = apart ? '#fff' : 'rgb(255 255 255 / 0.5)';
		c.font = `${apart ? 500 : 400} ${11.5 * r}px ${mono}`;
		const room = w - pad - 46 * r - c.measureText(value(k, x)).width - 6 * r - pad;
		c.font = `${apart ? 500 : 400} ${11.5 * r}px ${sans}`;
		c.fillText(fit(c, name[lang][k], room), pad, y);
		c.textAlign = 'right';
		c.font = `${apart ? 500 : 400} ${11.5 * r}px ${mono}`;
		c.fillText(value(k, x), w - pad - 46 * r, y);
		if (apart) c.fillStyle = css(push[k] > 0 ? COMFORT + 1 : -COMFORT - 1);
		c.fillText(signed(push[k]), w - pad, y);
		y += 16 * r;
	}
}
/** Shorter words for ?open=j4b's narrow note, where its columns leave the names less room. */
const SHORT_B: Record<string, string> = { ...short, 'Air temperature': 'Air temp.' };
const fitB = (c: CanvasRenderingContext2D, t: string, room: number) => (c.measureText(t).width <= room || !SHORT_B[t] ? t : SHORT_B[t]);
/** An input's value as ?open=j4b's note sets it: the number, cut at its decimal point, and its unit. */
const cut = (k: (typeof KEYS)[number], x: Inputs) => {
	const [num, unit] = value(k, x).split(' ');
	const dot = num.indexOf('.');
	return { whole: dot < 0 ? num : num.slice(0, dot), frac: dot < 0 ? '' : num.slice(dot), unit };
};
/** ?open=j4b's note: as note(), the scale now the diverging one with the range marked by its two edges, and
 *  the numbers in columns — each input's value with its decimal point under the others' and its unit after
 *  it, then its share; the shares and the usual seat's PMV right-aligned, their points one under another. */
function noteB(c: CanvasRenderingContext2D, i: number, lang: Lang, r: number, w: number, sans: string, mono: string) {
	const x = inputsOf(i);
	const p = PMV[i];
	const push = written(i);
	const pad = 12 * r;
	const H = c.canvas.height;
	c.fillStyle = 'rgb(13 18 22 / 0.84)';
	c.fillRect(0, 0, w, H);
	c.strokeStyle = 'rgb(255 255 255 / 0.18)';
	c.lineWidth = r;
	c.strokeRect(r / 2, r / 2, w - r, H - r);
	// its PMV and the scale's word for it
	c.textBaseline = 'alphabetic';
	c.textAlign = 'left';
	c.fillStyle = 'rgb(255 255 255 / 0.72)';
	c.font = `400 ${11 * r}px ${sans}`;
	c.fillText('PMV', pad, pad + 16 * r);
	c.fillStyle = dotB(p);
	c.font = `500 ${19 * r}px ${mono}`;
	c.fillText(signed(p), pad + 32 * r, pad + 17 * r);
	const end = pad + 32 * r + c.measureText(signed(p)).width;
	c.textAlign = 'right';
	c.fillStyle = 'rgb(255 255 255 / 0.86)';
	c.font = `400 ${12 * r}px ${sans}`;
	c.fillText(fitB(c, wordOf(p, lang), w - pad - end - 8 * r), w - pad, pad + 16 * r);
	// where it falls on the scale: the colours end to end, white at the middle, and the range's two edges
	const y0 = pad + 28 * r;
	const sw = w - 2 * pad;
	const ramp = c.createLinearGradient(pad, 0, pad + sw, 0);
	RAMP_B.forEach((ink, k) => ramp.addColorStop(k / (RAMP_B.length - 1), ink));
	c.fillStyle = ramp;
	c.fillRect(pad, y0, sw, 5 * r);
	c.fillStyle = 'rgb(255 255 255 / 0.7)';
	for (const e of [-COMFORT, COMFORT]) c.fillRect(Math.round(pad + toAxis(e) * sw - r / 2), y0 - 3 * r, Math.max(1, r), 11 * r);
	const mx = pad + toAxis(p) * sw;
	c.fillStyle = '#fff';
	c.beginPath();
	c.moveTo(mx - 4 * r, y0 - 6 * r);
	c.lineTo(mx + 4 * r, y0 - 6 * r);
	c.lineTo(mx, y0 - 1 * r);
	c.closePath();
	c.fill();
	c.fillStyle = 'rgb(255 255 255 / 0.6)';
	c.font = `400 ${9.5 * r}px ${mono}`;
	c.textAlign = 'left';
	c.fillText('−3', pad, y0 + 16 * r);
	c.textAlign = 'center';
	c.fillText('0', pad + sw / 2, y0 + 16 * r);
	c.textAlign = 'right';
	c.fillText('+3', pad + sw, y0 + 16 * r);
	// the columns, from the right: the shares, then each value's unit, its decimal point, its whole part
	c.font = `500 ${11.5 * r}px ${mono}`;
	const parts = KEYS.map((k) => cut(k, x));
	const shareW = Math.max(...KEYS.map((k) => c.measureText(signed(push[k])).width), c.measureText(signed(USUAL)).width);
	const unitW = Math.max(...parts.map((q) => c.measureText(q.unit).width));
	const fracW = Math.max(...parts.map((q) => c.measureText(q.frac).width));
	const wholeW = Math.max(...parts.map((q) => c.measureText(q.whole).width));
	const right = w - pad;
	const unitX = right - shareW - 10 * r - unitW;
	const dotX = unitX - 4 * r - fracW;
	// the usual seat's PMV, then the six inputs with each one's share: together they make the PMV above;
	// those that set the person apart are brighter
	let y = y0 + 36 * r;
	c.textAlign = 'left';
	c.fillStyle = 'rgb(255 255 255 / 0.72)';
	c.font = `400 ${11.5 * r}px ${sans}`;
	c.fillText(usualWord[lang], pad, y);
	c.textAlign = 'right';
	c.font = `400 ${11.5 * r}px ${mono}`;
	c.fillText(signed(Math.round(USUAL * 100) / 100), right, y);
	c.fillStyle = 'rgb(255 255 255 / 0.16)';
	c.fillRect(pad, y + 5 * r, w - 2 * pad, Math.max(1, 0.75 * r));
	y += 18 * r;
	KEYS.forEach((k, j) => {
		const apart = Math.abs(push[k]) >= APART;
		const q = parts[j];
		const weight = apart ? 500 : 400;
		c.fillStyle = apart ? '#fff' : 'rgb(255 255 255 / 0.5)';
		c.textAlign = 'left';
		c.font = `${weight} ${11.5 * r}px ${sans}`;
		c.fillText(fitB(c, name[lang][k], dotX - wholeW - 8 * r - pad), pad, y);
		c.font = `${weight} ${11.5 * r}px ${mono}`;
		c.textAlign = 'right';
		c.fillText(q.whole, dotX, y);
		c.textAlign = 'left';
		c.fillText(q.frac, dotX, y);
		c.fillText(q.unit, unitX, y);
		c.textAlign = 'right';
		// the share in the scale's colour, by how far it pushes: from the colour just past the range's edge, warmer or cooler as it grows
		if (apart) c.fillStyle = cssB(Math.sign(push[k]) * (COMFORT + Math.abs(push[k])));
		c.fillText(signed(push[k]), right, y);
		y += 16 * r;
	});
}
const NOTE_H = (r: number) => (12 + 28 + 36 + 18 + 16 * 5 + 10) * r;
/** The note's width and the margin it keeps from the frame's edge (CSS px): a phone's frame is small. */
const NOTE_W = { wide: 244, phone: 186 };
const EDGE = { wide: 16, phone: 8 };
/** The picture's zoom as the page scrolls past its first frame, at most, and the point it grows from
 *  (pages/Landing.svelte: .pic, its scale and transform-origin). ?open=j4b keeps the ring and the note
 *  inside what is seen at every zoom. */
const ZOOM = 1.035;
const ORIGIN = [0.5, 0.62] as const;
/** ?open=j4b leaves out a person while more than this share of their ring lies under the page's panel or headline. */
const COVER = 0.25;

const DECL = `uniform sampler2D uHud;
uniform vec4 uAt;    // the person pointed at: middle of their body (wide x, y), their height (of the wide photograph's)
uniform vec2 uHudPx; // the note's size, device pixels
uniform float uMark; // how much of the ring and note shows
uniform float uDpr;
uniform vec2 uNote;  // where the note stands (device pixels, its top left; placed by the page, place())
uniform vec4 uLead;  // the hairline from the ring to the note (device pixels, from xy to zw)
float seg(vec2 f, vec2 a, vec2 b) { vec2 ab = b - a; float d = dot(ab, ab); return d < 1e-6 ? length(f - a) : length(f - a - ab * clamp(dot(f - a, ab) / d, 0.0, 1.0)); }
// The ring round the person pointed at: its middle and radii (device pixels, y down).
void ring(out vec2 a, out vec2 rr) {
	vec2 pp = (uAt.xy - uMap.xy) / uMap.zw;
	a = (pp - uCrop.xy) / uCrop.zw * uRes;
	float hp = uAt.z / uMap.w / uCrop.w * uRes.y;
	rr = max(vec2(${RING[0].toFixed(2)}, ${RING[1].toFixed(2)}) * hp, vec2(12.0 * uDpr));
}
// While someone is pointed at, everyone else's light is dimmed.
float focusW() {
	if (uMark < 0.001) return 1.0;
	vec2 a, rr;
	ring(a, rr);
	vec2 f = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
	return mix(1.0, mix(0.45, 1.0, 1.0 - smoothstep(0.95, 1.1, length((f - a) / rr))), uMark);
}`;
const EXTRA = `if (uMark > 0.001) {
		vec2 f = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
		vec2 a, rr;
		ring(a, rr);
		// the ring round the person
		float e = abs(length((f - a) / rr) - 1.0) * min(rr.x, rr.y);
		c = mix(c, vec3(1.0), 0.9 * uMark * (1.0 - smoothstep(0.55 * uDpr, 1.35 * uDpr, e)));
		// the hairline to the note, and the note
		float l = seg(f, uLead.xy, uLead.zw);
		c = mix(c, vec3(1.0), 0.7 * uMark * (1.0 - smoothstep(0.4 * uDpr, 1.1 * uDpr, l)));
		vec2 q = (f - uNote) / uHudPx;
		if (all(greaterThanEqual(q, vec2(0.0))) && all(lessThanEqual(q, vec2(1.0)))) {
			vec4 h = texture(uHud, q) * uMark;
			c = c * (1.0 - h.a) + h.rgb;
		}
	}`;
const frag = pmvFrag(DECL, EXTRA, 'focusW()');
let fragB = '';

/** The frame as the note is placed in it (device pixels): its size and pixel ratio, the note's size,
 *  the margin it keeps from the edges and the line it keeps below (the page's head), and the boxes it keeps
 *  out of (x0 y0 x1 y1, or null): on a wide screen the page's panel and the headline with its line beneath. */
type Room = {
	w: number;
	h: number;
	ratio: number;
	nw: number;
	nh: number;
	m: number;
	top: number;
	avoid: number[] | null;
	copy: number[] | null;
	/** ?open=j4b: the margin it keeps from the bottom edge, the part of the frame seen at every zoom (x0 y0 x1 y1),
	 *  and the page's panel and headline as they stand over the canvas, without the note's margin round them. */
	mb?: number;
	vis?: number[];
	hide?: number[][];
};
type Ring = { ax: number; ay: number; rx: number; ry: number };
const hits = (b: number[] | null, x0: number, y0: number, sw: number, sh: number) => !!b && x0 + sw > b[0] && x0 < b[2] && y0 + sh > b[1] && y0 < b[3];
const within_ = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
/** Where the note stands beside a ring, and the hairline to it: the first of these that is clear — beside
 *  it on the wider side, beside it on the other, below it, above it — where clear is inside the frame by its
 *  margin (which the picture's slight zoom as the page scrolls does not eat) and below the page's head,
 *  covering neither the ring nor the page's words; or, if none is, the first. The shader
 *  draws it where this says (uNote, uLead). */
function place(o: Room, r: Ring) {
	const { w, h, ratio, nw, nh, m, top } = o;
	const own = [r.ax - r.rx - 6 * ratio, r.ay - r.ry - 6 * ratio, r.ax + r.rx + 6 * ratio, r.ay + r.ry + 6 * ratio];
	const beside = (right: boolean) => {
		const x0 = within_(right ? r.ax + r.rx + 22 * ratio : r.ax - r.rx - 22 * ratio - nw, m, w - nw - m);
		let y0 = within_(r.ay - 0.45 * nh, top, h - nh - (o.mb ?? m));
		if (hits(o.avoid, x0, y0, nw, nh) && o.avoid) y0 = within_(o.avoid[3] + m, top, h - nh - (o.mb ?? m));
		const lead = [r.ax + (right ? r.rx : -r.rx), r.ay, right ? x0 : x0 + nw, within_(r.ay, y0 + 8 * ratio, y0 + nh - 8 * ratio)];
		return { x0, y0, lead };
	};
	const across = (under: boolean) => {
		const x0 = within_(r.ax - 0.5 * nw, m, w - nw - m);
		const y0 = under ? r.ay + r.ry + 14 * ratio : r.ay - r.ry - 14 * ratio - nh;
		const lead = [r.ax, under ? r.ay + r.ry : r.ay - r.ry, within_(r.ax, x0 + 8 * ratio, x0 + nw - 8 * ratio), under ? y0 : y0 + nh];
		return { x0, y0, lead };
	};
	const wide = r.ax < 0.5 * w;
	const ways = [beside(wide), beside(!wide), across(true), across(false)];
	const ok = (c: { x0: number; y0: number }) =>
		c.x0 >= m - 0.5 &&
		c.x0 + nw <= w - m + 0.5 &&
		c.y0 >= top - 0.5 &&
		c.y0 + nh <= h - (o.mb ?? m) + 0.5 &&
		!hits(own, c.x0, c.y0, nw, nh) &&
		!hits(o.copy, c.x0, c.y0, nw, nh) &&
		!hits(o.avoid, c.x0, c.y0, nw, nh);
	const at = ways.find(ok);
	return { ...(at ?? ways[0]), clear: !!at };
}

const say = {
	title: { en: 'Predicted mean vote (PMV), the seven-point scale of thermal sensation', ko: '예측 온열감(PMV), 7점 온열감 척도' },
	marked: { en: 'The person circled', ko: '동그라미 친 사람' },
	room: { en: 'The office, in the range', ko: '사무실 전체, 쾌적 범위 안' },
	people: { en: '', ko: '명' }
};

const BEAT = 0.4;
const COME = 1.8;

/** Who is pointed at, in turn (rows of PEOPLE). The one under the ceiling slot differs: on a wide
 *  screen the page's panel stands over the slot's nearer desks, so it is whichever of those sitting
 *  under it the panel and the frame's edge cut least at this size (SLOTTED, -1 in the list); the upright
 *  cut does not reach so far right, and there the panel is below the picture. */
const at = (who: number) => MARKS.findIndex((m) => m.who === who);
const SLOTTED = [20, 22, 18];
const TURNS = { wide: [5, -1, 14, 10, 12].map((w) => (w < 0 ? -1 : at(w))), upright: [5, 18, 14, 10, 12].map(at) };

/** Where the person pointed at is at a step of the loop: their body's middle and height (wide). */
const markAt = (m: (typeof MARKS)[number], s: number) => {
	const x = frameAt(s) / STRIDE;
	const k = Math.min(Math.floor(x), m.at.length / 3 - 1);
	const k1 = Math.min(k + 1, m.at.length / 3 - 1);
	const w = clamp(x - k);
	return [0, 1, 2].map((j) => m.at[3 * k + j] + (m.at[3 * k1 + j] - m.at[3 * k + j]) * w);
};

/** ?open=j4, and with `b` ?open=j4b: the diverging scale and white light (open-j3b.ts), the note's numbers in
 *  columns, a ring the page's panel or headline would cover left out, the ring and note kept inside what the
 *  picture's zoom leaves seen, and a panel that names no one while the canvas's context is lost. */
export const makeJ4 = (b: boolean, stem: string) => ({
	get frag() {
		return b ? (fragB ||= pmvFragB(DECL, EXTRA, 'focusW()')) : frag;
	},
	more: { uKeep: 'k.png' } as Record<string, string>,
	own: {
		stem,
		focus: [0.5, 0.6] as [number, number],
		upright: [0.38, 0, 0.5, 1] as [number, number, number, number],
		ink: OPEN_J3_INK,
		film: { box: [0, 400 / 1080, 1, 680 / 1080], matte: 0 }
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean, again?: () => void): Run {
		const u = U(gl, prog);
		const drawn = real(gl);
		const hud = drawn ? canvasTexture(gl, prog, 9, 'uHud') : null;
		let lang: Lang = typeof document !== 'undefined' && document.documentElement.lang.startsWith('ko') ? 'ko' : 'en';
		let fontsIn = false;
		if (drawn)
			void document.fonts?.ready.then(() => {
				fontsIn = true;
				again?.();
			});
		let painted = '';
		let t0 = -1;
		let step = 0;
		let turn = 0;
		const held = typeof matchMedia === 'undefined' ? null : matchMedia(UPRIGHT);
		let sized = '';
		// the turns at this size: the person under the slot chosen, and anyone the frame does not show left out
		let turns: number[] = TURNS.wide.filter((k) => k >= 0);
		let circled = false;
		let space: Room | null = null;
		let still = false;
		// The ring is drawn only round the one the panel names, once it has named them: the panel is asked
		// for its reading less often than the frame is drawn (FilmScene), and the two should not disagree.
		let told = -1;
		let last = -1;
		let toldAt = 0;
		let now = 0;
		/** Where a person's ring stands on the canvas (device pixels), at a step of the loop. */
		const ringOf = (k: number, w: number, h: number, ratio: number, map: Float32Array, crop: Float32Array, s = 0) => {
			const [x, y, hh] = markAt(MARKS[k], s);
			const hp = (hh / map[3] / crop[3]) * h;
			return {
				ax: (((x - map[0]) / map[2] - crop[0]) / crop[2]) * w,
				ay: (((y - map[1]) / map[3] - crop[1]) / crop[3]) * h,
				rx: Math.max(RING[0] * hp, 12 * ratio),
				ry: Math.max(RING[1] * hp, 12 * ratio)
			};
		};
		/** The frame as the note is placed in it, at this size (see Room). */
		const roomOf = (w: number, h: number, ratio: number, cssW: number, cssH: number, phone: boolean, upright: boolean, panel?: DOMRect): Room => {
			const cv = gl.canvas as HTMLCanvasElement;
			const box = cv.getBoundingClientRect();
			// the headline and its line beneath, where they lie over the canvas (on a phone they sit below the picture)
			const head = document.querySelector('h1.t-page');
			const rs = [head, head?.nextElementSibling].flatMap((el) => (el ? [el.getBoundingClientRect()] : []));
			const pad = 12;
			if (b) return roomB(w, h, ratio, cssW, cssH, phone, upright, panel, rs);
			return {
				w,
				h,
				ratio,
				nw: (phone ? NOTE_W.phone : NOTE_W.wide) * ratio,
				nh: NOTE_H(ratio * (phone ? 0.84 : 1)),
				m: (phone ? EDGE.phone : EDGE.wide) * ratio,
				top: (phone ? 70 : 100) * ratio,
				// the page's panel stands at the top right of a wide frame, under its head (pages/Landing.svelte)
				// the page's panel and its words stand over the frame unless it stands upright (pages/Landing.svelte)
				avoid: upright
					? null
					: panel
						? [(panel.left - box.left - pad) * ratio, 0, w, (panel.bottom - box.top + pad) * ratio]
						: [(cssW - 460) * ratio, 0, cssW * ratio, Math.max(420, 0.48 * cssH) * ratio],
				copy:
					upright || !rs.length
						? null
						: [
								(Math.min(...rs.map((b) => b.left)) - box.left - pad) * ratio,
								(Math.min(...rs.map((b) => b.top)) - box.top - pad) * ratio,
								(Math.max(...rs.map((b) => b.right)) - box.left + pad) * ratio,
								(Math.max(...rs.map((b) => b.bottom)) - box.top + pad) * ratio
							]
			};
		};
		/** The canvas's box as laid out, before the picture's zoom (CSS px, page coordinates). */
		const laid = (cssW: number, cssH: number) => {
			const box = (gl.canvas as HTMLCanvasElement).getBoundingClientRect();
			return { left: box.left + (box.width - cssW) * ORIGIN[0], top: box.top + (box.height - cssH) * ORIGIN[1] };
		};
		/** ?open=j4b's room: as roomOf's, but in the canvas's own pixels whatever the picture's zoom now, and
		 *  kept inside what is seen at every zoom — its margins, and the page's boxes as they stand over the
		 *  canvas at any zoom. */
		const roomB = (
			w: number,
			h: number,
			ratio: number,
			cssW: number,
			cssH: number,
			phone: boolean,
			upright: boolean,
			panel: DOMRect | undefined,
			rs: DOMRect[]
		): Room => {
			const at = laid(cssW, cssH);
			const ox = ORIGIN[0] * w;
			const oy = ORIGIN[1] * h;
			// where a point of the page lies on the canvas at the most zoom
			const inX = (x: number) => ox + (x - ox) / ZOOM;
			const inY = (y: number) => oy + (y - oy) / ZOOM;
			// a box of the page (CSS px) on the canvas at any zoom: the box it covers at none and at the most, together
			const over = (x0: number, y0: number, x1: number, y1: number) => {
				const q = [(x0 - at.left) * ratio, (y0 - at.top) * ratio, (x1 - at.left) * ratio, (y1 - at.top) * ratio];
				return [Math.min(q[0], inX(q[0])), Math.min(q[1], inY(q[1])), Math.max(q[2], inX(q[2])), Math.max(q[3], inY(q[3]))];
			};
			const pad = 12;
			const m = (phone ? EDGE.phone : EDGE.wide) * ratio;
			const words = rs.length
				? over(Math.min(...rs.map((r) => r.left)), Math.min(...rs.map((r) => r.top)), Math.max(...rs.map((r) => r.right)), Math.max(...rs.map((r) => r.bottom)))
				: null;
			return {
				w,
				h,
				ratio,
				nw: (phone ? NOTE_W.phone : NOTE_W.wide) * ratio,
				nh: NOTE_H(ratio * (phone ? 0.84 : 1)),
				m: inX(m),
				mb: h - inY(h - m),
				top: inY((phone ? 70 : 100) * ratio),
				vis: [inX(0), inY(0), inX(w), inY(h)],
				hide: upright ? [] : [...(panel ? [over(panel.left, panel.top, panel.right, panel.bottom)] : []), ...(words ? [words] : [])],
				avoid: upright
					? null
					: panel
						? over(panel.left - pad, at.top - 1, at.left + cssW + 1, panel.bottom + pad)
						: over(at.left + cssW - 460, at.top - 1, at.left + cssW + 1, at.top + Math.max(420, 0.48 * cssH)),
				copy:
					upright || !rs.length
						? null
						: over(
								Math.min(...rs.map((r) => r.left)) - pad,
								Math.min(...rs.map((r) => r.top)) - pad,
								Math.max(...rs.map((r) => r.right)) + pad,
								Math.max(...rs.map((r) => r.bottom)) + pad
							)
			};
		};
		/** How much of a ring lies under the page's panel and headline: the share of its length (0 … 1). */
		const covered = (o: Room, r: Ring) => {
			let under = 0;
			let all = 0;
			for (let k = 0; k < 96; k++) {
				const a = ((k + 0.5) / 96) * 2 * Math.PI;
				const x = r.ax + r.rx * Math.cos(a);
				const y = r.ay + r.ry * Math.sin(a);
				// each step of angle by the length of the ellipse it spans
				const ds = Math.hypot(r.rx * Math.sin(a), r.ry * Math.cos(a));
				all += ds;
				if ((o.hide ?? []).some((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3])) under += ds;
			}
			return under / all;
		};
		const where = new Map<string, WebGLUniformLocation | null>();
		const get = (n: string) => {
			if (!where.has(n)) where.set(n, gl.getUniformLocation(prog, n));
			return gl.getUniform(prog, where.get(n)!) as Float32Array;
		};
		const turnsAt = (o: Room, upright: boolean, panel: DOMRect | undefined) => {
			const { w, h, ratio } = o;
			const map = get('uMap');
			const crop = get('uCrop');
			// one whose ring the frame shows whole (its line too) at every step they are in the room, with the
			// note placed clear of the ring and of the page's words
			const line = 2 * ratio;
			const seen = (k: number) =>
				PRESENT.every((room, s) => {
					if (!room.includes(MARKS[k].who)) return true;
					const r = ringOf(k, w, h, ratio, map, crop, s);
					const v = o.vis ?? [0, 0, w, h];
					if (r.ax - r.rx - line < v[0] || r.ax + r.rx + line > v[2] || r.ay - r.ry - line < v[1] || r.ay + r.ry + line > v[3]) return false;
					// (?open=j4b) nor one the page's panel or headline would hide
					if (b && covered(o, r) > COVER) return false;
					return place(o, r).clear;
				});
			let order = upright ? TURNS.upright : TURNS.wide;
			if (!upright) {
				// of those under the slot the frame shows, the one whose ring the panel and the frame's edge cut least
				const box = b ? laid(w / ratio, h / ratio) : (gl.canvas as HTMLCanvasElement).getBoundingClientRect();
				const px0 = panel ? (panel.left - box.left) * ratio : w - 460 * ratio;
				const py1 = panel ? (panel.bottom - box.top) * ratio : Math.max(420 * ratio, 0.48 * h);
				let best = -1;
				let least = Infinity;
				for (const k of SLOTTED.map(at).filter(seen)) {
					const r = ringOf(k, w, h, ratio, map, crop);
					const cut = Math.max(0, r.ax + r.rx - w) + Math.max(0, r.rx - r.ax) + (r.ax + r.rx > px0 ? Math.max(0, py1 - (r.ay - r.ry)) : 0);
					if (cut < least) {
						least = cut;
						best = k;
					}
				}
				order = order.map((k) => (k < 0 ? best : k));
			}
			// a frame that shows none of them circles no one
			return order.filter((k) => k >= 0 && seen(k));
		};
		return {
			frame(t, dt, clip, filmed) {
				// (?open=j4b) a frame drawn after the context went and before the page hears of it reads nothing back
				if (b && gl.isContextLost()) {
					circled = false;
					return;
				}
				if (t0 < 0) t0 = t;
				step = filmed ? Math.floor(clamp(clip, 0, 0.99999) * L) : 0;
				still = dt === 0;
				const since = t - t0 - BEAT - COME;
				if (drawn) {
					const { w, h, ratio, cssW, cssH } = canvasSize(gl);
					const upright = !!held?.matches;
					const panel = upright ? undefined : document.querySelector('.readout')?.getBoundingClientRect();
					const head = upright ? null : document.querySelector('h1.t-page');
					// where the panel and the headline with its line beneath stand on the canvas: the note keeps off them
					const box = b ? laid(cssW, cssH) : (gl.canvas as HTMLCanvasElement).getBoundingClientRect();
					const rel = (q?: DOMRect) => (q ? [q.left - box.left, q.top - box.top, q.right - box.left, q.bottom - box.top].map(Math.round).join(',') : '-');
					const words = [head, head?.nextElementSibling].map((el) => rel(el?.getBoundingClientRect())).join(';');
					const k = `${w}x${h}@${ratio}:${cssW}x${cssH}:${upright}:${rel(panel)}:${words}`;
					if (k !== sized) {
						sized = k;
						space = roomOf(w, h, ratio, cssW, cssH, cssW <= 900, upright, panel);
						turns = turnsAt(space, upright, panel);
					}
				}
				now = t;
				turn = turns.length ? turns[still || since < 0 ? 0 : Math.floor(since / SLOT) % turns.length] : -1;
				const m = turn >= 0 ? MARKS[turn] : null;
				// the people pointed at are in the room throughout the film; one who was not would not be circled
				const here = !!m && PRESENT[step].includes(m.who);
				const inSlot = since < 0 ? 0 : since - Math.floor(since / SLOT) * SLOT;
				// the panel names them until just before the ring has faded out at their slot's end (by as much as
				// the panel's reading may lag the frame, so that it changes as the ring goes)
				circled = drawn && here && (still || (since >= 0 && inSlot < SLOT - LAG));
				if (!drawn || !hud) return;
				const on = still || shown ? 1 : clamp((t - t0 - BEAT) / COME);
				gl.uniform1f(u('uOn'), on);
				// a still frame is drawn again until the panel names whom the frame does (or no one)
				if (still && told !== (circled ? turn : -1)) again?.();
				if (!m) {
					gl.uniform1f(u('uMark'), 0);
					return;
				}
				// named now, or named until a moment ago and fading out at the end of their slot
				const named = told === turn || (last === turn && inSlot >= SLOT - LAG);
				const fade = still ? (circled && told === turn ? 1 : 0) : since < 0 || !named ? 0 : Math.min(clamp((t - toldAt) / FADE), clamp((SLOT - inSlot) / FADE));
				gl.uniform1f(u('uMark'), here ? fade * on : 0);
				const [x, y, h] = markAt(m, step);
				gl.uniform4f(u('uAt'), x, y, h, 0);
				const { w, h: ch, ratio, cssW } = canvasSize(gl);
				const phone = cssW <= 900;
				const nw = (phone ? NOTE_W.phone : NOTE_W.wide) * ratio;
				if (space) {
					const at = place(space, ringOf(turn, w, ch, ratio, get('uMap'), get('uCrop'), step));
					gl.uniform2f(u('uNote'), at.x0, at.y0);
					gl.uniform4f(u('uLead'), at.lead[0], at.lead[1], at.lead[2], at.lead[3]);
				}
				const key = `${m.who}:${lang}:${w}x${ch}@${ratio}:${cssW}:${fontsIn}`;
				if (key !== painted) {
					painted = key;
					const cv = gl.canvas as HTMLCanvasElement;
					const cs = getComputedStyle(cv);
					const mono = cs.getPropertyValue('--mono').trim() || 'ui-monospace, monospace';
					const sans = cs.fontFamily || 'system-ui, sans-serif';
					const r = ratio * (phone ? 0.84 : 1);
					hud.paint(nw, NOTE_H(r), (c) => (b ? noteB : note)(c, m.who, lang, r, nw, sans, mono));
					gl.uniform2f(u('uHudPx'), nw, NOTE_H(r));
					gl.uniform1f(u('uDpr'), ratio);
				}
			},
			reading(l: Lang): Reading {
				if (l !== lang) {
					lang = l;
					again?.();
				}
				const room = PRESENT[step];
				const ok = room.filter((i) => within(PMV[i])).length;
				const named = circled ? turn : -1;
				if (named !== told) {
					told = named;
					if (named >= 0) {
						last = named;
						toldAt = now;
					}
					if (still) again?.();
				}
				const p = turn >= 0 ? PMV[MARKS[turn].who] : 0;
				const n = say.people[l];
				// until the ring is drawn round them, the panel names no one
				return {
					title: say.title[l],
					rows: [
						[say.marked[l], circled ? signed(p) : '—'],
						[
							say.room[l],
							b
								? pair(`${ok}/${room.length}`, n, `${Math.round((ok / Math.max(room.length, 1)) * 100)}`, '%')
								: `${ok}/${room.length}${n} · ${Math.round((ok / Math.max(room.length, 1)) * 100)}%`
						]
					],
					chart: (b ? scaleChartB : scaleChart)(l, {
						...(circled ? { mark: { x: toAxis(p), c: within(p) ? '' : (b ? cssB : css)(p) } } : {}),
						quiet: true,
						...(b ? { keyRow: 1 } : {}),
						dots: room.map((i) => ({ x: toAxis(PMV[i]), c: within(PMV[i]) ? '' : (b ? cssB : css)(PMV[i]) }))
					})
				};
			},
			dispose() {
				hud?.dispose();
			},
			...(b ? { blankWhenLost: true } : {})
		};
	}
});
export const openJ4 = makeJ4(false, 'own/open-j4');

/** What the frame shows, for those who cannot see it. */
export const openJ4Alt = {
	en: 'An open-plan office on a winter morning, seen from high in one corner: rows of white desks with monitors, people at work in shirts, knitwear and padded vests, a few walking the aisle. Low sun lies across the desks by the windows on the left; a long slot in the ceiling runs above the desks on the right. Each person outside the comfort range carries a light on and round them in the colour of their predicted mean vote, amber on the warm side and blue on the cool. Where the frame has room, people are circled one at a time and everyone else’s light dims, with a note beside the one circled: their PMV and where it falls on the seven-point scale from −3 cold to +3 hot, the PMV of a usual seat in this room, and their six inputs (air temperature, mean radiant temperature, air speed, humidity, activity and clothing) each with its share, so that the usual seat and the six shares add up to their PMV, those that set them apart brighter. Up to five are circled, as many as the frame shows whole: one whose radiant temperature the sun by the window raises, one the slot’s air cools, one whose activity walking raises, one whose clothing a padded vest raises, and one within the range. A panel gives the PMV of the person circled, while someone is, and the share of the office within the comfort range, from −0.5 to +0.5; where the screen has room it also shows the scale with the range, everyone in the office as faint dots on it and the person circled marked above them.',
	ko: '겨울 아침의 개방형 사무실을 한쪽 구석 높은 곳에서 내려다본다. 흰 책상이 모니터와 함께 줄지어 있고, 셔츠나 니트, 패딩 조끼 차림의 사람들이 일하며, 몇 사람은 통로를 걷는다. 왼쪽 창가 책상에는 낮은 햇빛이 들고, 오른쪽 책상들 위 천장에는 긴 취출구가 지난다. 쾌적 범위를 벗어난 사람은 예측 온열감(PMV)의 색으로 몸과 둘레에 빛을 띠는데, 따뜻한 쪽은 호박색, 서늘한 쪽은 푸른색이다. 화면에 자리가 있으면 한 사람씩 차례로 동그라미가 둘러지고 다른 사람들의 빛은 옅어지며, 곁에 주석이 선다. 주석에는 그 사람의 PMV와 −3 춥다에서 +3 덥다까지의 7점 척도 위 자리, 이 방의 보통 자리의 PMV, 그리고 여섯 입력(기온, 평균 복사 온도, 풍속, 습도, 대사량, 착의량)이 저마다의 몫과 함께 나온다. 보통 자리의 PMV와 여섯 몫을 더하면 그 사람의 PMV가 되고, 그 사람을 남과 다르게 만드는 입력은 밝게 쓰인다. 동그라미는 화면에 온전히 보이는 사람에게만, 많게는 다섯 사람에게 차례로 둘러진다. 창가 햇빛으로 복사 온도가 오른 사람, 취출구 바람에 식는 사람, 걸어서 대사량이 높은 사람, 패딩 조끼로 착의량이 높은 사람, 그리고 쾌적 범위 안의 사람이다. 패널에는 동그라미 친 사람이 있는 동안 그 사람의 PMV와, 사무실 전체에서 −0.5에서 +0.5까지의 쾌적 범위 안에 있는 사람의 비율이 나온다. 화면에 자리가 있으면 쾌적 범위가 표시된 척도 위에 사무실 사람 모두가 옅은 점으로 놓이고, 그 위에 동그라미 친 사람의 자리가 표시된다.'
};

/** What the frame's still shows (the light, without the ring and note the canvas draws), for those who cannot see it. */
export const openJ4StillAlt = {
	en: 'An open-plan office on a winter morning, seen from high in one corner: rows of white desks with monitors, people at work in shirts, knitwear and padded vests, a few walking the aisle. Low sun lies across the desks by the windows on the left; a long slot in the ceiling runs above the desks on the right. Each person outside the comfort range carries a light on and round them in the colour of their predicted mean vote, amber on the warm side and blue on the cool. A panel gives the share of the office within the comfort range, from −0.5 to +0.5; where the screen has room it also shows the seven-point scale of thermal sensation from −3 cold to +3 hot with the range, and everyone in the office as faint dots on it.',
	ko: '겨울 아침의 개방형 사무실을 한쪽 구석 높은 곳에서 내려다본다. 흰 책상이 모니터와 함께 줄지어 있고, 셔츠나 니트, 패딩 조끼 차림의 사람들이 일하며, 몇 사람은 통로를 걷는다. 왼쪽 창가 책상에는 낮은 햇빛이 들고, 오른쪽 책상들 위 천장에는 긴 취출구가 지난다. 쾌적 범위를 벗어난 사람은 예측 온열감(PMV)의 색으로 몸과 둘레에 빛을 띠는데, 따뜻한 쪽은 호박색, 서늘한 쪽은 푸른색이다. 패널에는 사무실 전체에서 −0.5에서 +0.5까지의 쾌적 범위 안에 있는 사람의 비율이 나온다. 화면에 자리가 있으면 −3 춥다에서 +3 덥다까지의 7점 온열감 척도에 쾌적 범위가 표시되고, 사무실 사람 모두가 옅은 점으로 놓인다.'
};
