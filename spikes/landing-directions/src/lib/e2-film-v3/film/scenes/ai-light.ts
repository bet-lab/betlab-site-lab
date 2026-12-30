// ?ai=e (with ?by=scroll, on the landing): transfer learning, told by the daylight on a street of old buildings and one that is
// new. Under a clouded sky the sun comes through, aslant, over every ledge of the old fronts: a ray to a day, as long as the
// electricity used on it, so a week is a patch of light, a weekend the gap after it, and a building's year runs down its front from
// the roof. The new building has two such patches, its first two weeks. The light leaves the two that run otherwise and stays on
// the four most like it; and from their year the model goes on: its light, blue, comes down the new front day after day to the
// end of the year, while the same month of the four's records, which it was trained on, is blue as well.
//
// Nothing is laid over the photograph: the light is the wall's own, multiplied by what the wall is (ai-light-shader.ts). It goes
// as far as the page's scroll has told the story; only the thin cloud before the sun goes with the time. The days in white
// were measured, those in blue told by networks trained on such records (notes/e2-film-v3.md).
import type { Text } from '#lib/site/topics.js';
import { ROOT, media, onLanding } from '../../context.js';
import { U, clamp, noGL, type Lang, type Mark, type Reading, type Run, type Scene } from '../types.js';
import { UPRIGHT } from '../upright.js';
import { SHAPE, TOLD_FROM, frag } from './ai-light-shader.js';

let heard: string | null = null;
let asked = false;
let calm: MediaQueryList | null = null;
/** Whether the page asks for this version: it is told by the scroll, on the landing, and only where things may move. */
export const lightAsked = () => {
	if (typeof location === 'undefined') return false;
	const now = location.pathname + location.search;
	if (now !== heard) {
		heard = now;
		const q = new URLSearchParams(location.search);
		asked = q.get('ai') === 'e' && q.get('by') === 'scroll' && onLanding();
	}
	return asked && !(calm ??= matchMedia('(prefers-reduced-motion: reduce)')).matches;
};

// ---------------------------------------------------------------- the story, by the share of it that is told

const seg = (u: number, a: number, b: number) => clamp((u - a) / (b - a));
const ease = (x: number) => x * x * (3 - 2 * x);
/** Where each part begins: the light on the old fronts, on the new one, its leaving the two that run otherwise, and the
 *  model's own; and where that is at the end of the year. */
const AT = { old: 0, own: 0.15, leave: 0.29, write: 0.44, end: 0.95 } as const;
/** From where on the model's light has come far enough down the wall to be named, and what it learns from with it. */
const NAMED = AT.write + 0.02;
/** The day the year ends on, and how many a ray takes to come down (the shader's). */
const [YEAR, COMES] = [365, 9];
const lightAt = (u: number) => ({
	old: seg(u, AT.old, AT.own + 0.04),
	own: seg(u, AT.own, AT.own + 0.12),
	others: 1 - ease(seg(u, AT.leave, AT.leave + 0.1)),
	now: TOLD_FROM + (YEAR + COMES - TOLD_FROM) * seg(u, AT.write, AT.end),
	// (the month of the four's records is blue while the words that name it stand, and no longer)
	wave: ease(seg(u, NAMED, NAMED + 0.03)) * (1 - ease(seg(u, AT.end - 0.03, AT.end)))
});
/** The first day of each month from March on, and the one after the year's last; and the month the light is being written in. */
const MONTHS = [59, 90, 120, 151, 181, 212, 243, 273, 304, 334, YEAR];
const monthAt = (u: number) => {
	const day = lightAt(u).now - COMES / 2;
	return clamp(MONTHS.findLastIndex((d) => day >= d), 0, MONTHS.length - 2);
};

// ---------------------------------------------------------------- the words

const WORDS = {
	en: {
		records: 'Electricity records',
		short: 'Records',
		year: '1 year',
		weeks: '2 weeks',
		alike: 'Most alike',
		four: '4 buildings',
		learnt: 'Training data',
		ahead: 'Forecast',
		months: ['March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
		all: ['March–December', 'Mar–Dec']
	},
	ko: {
		records: '전기 사용량',
		short: '전기 사용량',
		year: '1년 치',
		weeks: '2주 치',
		alike: '가장 닮은',
		four: '네 채',
		learnt: '학습 데이터',
		ahead: '사용량 예측',
		months: ['3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
		all: ['3~12월', '3~12월']
	}
} as const;
export const lightAlt: Text = {
	en: 'A narrow Korean street under a clouded sky: worn brick, tile and plaster buildings on the left, and at its end a new concrete building. Sunlight comes over the ledges of the old fronts and falls aslant down their walls: a ray to a day, as long as the electricity used on it, so that every week is a patch of light, every weekend a gap, and each building has a year of them from its roof down. The new building has two such patches, its first two weeks. The light leaves the two old buildings that run otherwise and stays on the four most like the new one. Then blue light, the model’s forecast, comes down the new front week after week, from March to December, and the same month of the four’s records, which the model was trained on, is blue as well.',
	ko: '흐린 하늘 아래 좁은 골목. 왼쪽에는 벽돌, 타일, 미장 외벽이 낡은 건물들이 있고, 골목 끝에는 새 콘크리트 건물이 있다. 햇빛이 오래된 건물들의 벽에 비스듬히 들어 옥상에서부터 층층이 내려온다. 빛 한 줄기가 하루이고, 그날 전기를 많이 쓸수록 길다. 그래서 한 주는 볕 한 덩어리로, 주말은 그 사이의 그늘로 보이고, 건물마다 1년 치가 있다. 새 건물에는 처음 2주 치인 볕 두 덩어리뿐이다. 전기 사용 리듬이 다른 두 채에서는 볕이 걷히고, 새 건물과 가장 닮은 네 채에만 남는다. 이어서 모델의 예측이 푸른빛으로 새 건물 벽에 3월부터 12월까지 한 주씩 내려온다. 그동안 네 채의 벽에서는 모델이 학습한 기록 가운데 같은 달의 볕이 함께 푸르게 물든다.'
};
export const lightStillAlt: Text = {
	en: 'A narrow Korean street under a clouded sky. Sunlight falls aslant, in patches, down the walls of four of the old buildings on the left: a year of their electricity use, a patch to a week. On the new concrete building at the street’s end the first two patches are sunlight, its own two weeks; from there on they are blue, what the model expects to the end of the year.',
	ko: '흐린 하늘 아래 좁은 골목. 왼쪽 오래된 건물 네 채의 벽에 햇빛이 비스듬히 덩어리져 든다. 1년 치 전기 사용량이며, 볕 한 덩어리가 한 주다. 골목 끝에 있는 새 콘크리트 건물은 처음 두 덩어리만 햇빛이고, 이 건물의 2주 치 기록이다. 그 뒤로는 푸른빛이고, 모델이 예측한 연말까지의 사용량이다.'
};
export const lightPhotoAlt: Text = {
	en: 'A narrow Korean street under a clouded sky: worn brick, tile and plaster buildings on the left, and at its end a new concrete building.',
	ko: '흐린 하늘 아래 좁은 골목. 왼쪽에는 벽돌, 타일, 미장 외벽이 낡은 건물들이 있고, 골목 끝에는 새 콘크리트 건물이 있다.'
};

// ---------------------------------------------------------------- the panel

/** How far a forecast of its load, hour by hour from the third week to the end of the year, is off (the root of the mean
 *  square, of the mean load, %; the mean of five trainings): from its own two weeks alone; learned from the year of the four
 *  least like it; from that of the four most like it. */
const OFF = [26, 30, 16] as const;
const TITLE: Text = { en: 'Forecast error by training data', ko: '학습 데이터별 예측 오차' };
const ROWS: Record<Lang, readonly [string, string, string]> = {
	en: ['Its own two weeks', 'Four least alike', 'Four most alike'],
	ko: ['새 건물 2주 치', '가장 다른 네 채', '가장 닮은 네 채']
};
/** From where on each of them is told: with the building's own two weeks; before the light leaves those that run otherwise;
 *  and once the forecast that is made from the four stands there to the end of the year. That one's name stands out from where
 *  the light stays on the four. */
const TOLD = [AT.own + 0.02, AT.leave - 0.04, AT.end];
const CHOSEN = AT.leave + 0.055;
const toldAt = (u: number) => TOLD.findLastIndex((a) => u >= a);
const reading = (lang: Lang, u: number): Reading => ({
	title: TITLE[lang],
	rows: OFF.map((v, i) => [ROWS[lang][i], `${v}%`] as [string, string]),
	chart: { kind: 'errors', stage: 'live', off: OFF.map((v) => v / Math.max(...OFF)), now: toldAt(u), next: u >= CHOSEN && toldAt(u) < 2, alone: true }
});

// ---------------------------------------------------------------- the frame

/** The new building's roof (how far down the photograph) and its left edge; where the words over it stand; where those of the
 *  old ones do, in the sky beside their roofs; and the new front's fourth row of windows, where the model's month does. */
const [ROOF, EDGE, OVER, BESIDE, FOURTH] = [0.2139, 0.4487, 0.0288, 0.283, 0.6573];
/** How wide the two over the new roof are, long and short (em; the widest of the faces they may stand in): the building's own
 *  records, a month of the model's (the longest name) and all of its months. And, short, one of them and the widest that may
 *  stand at the foot with it. */
const WIDE = {
	en: { own: [13.5, 8.7], month: [11.7, 8.1], all: [15, 10.6], two: 21.7 },
	ko: { own: [8, 8], month: [8.9, 8.9], all: [10.2, 10.2], two: 17.8 }
} as const;
/** From so far down on (px) a roof has room for words between it and the head line. */
const CLEAR = 110;
/** The point of the photograph kept in view in a frame of `w` × `h` px (of the page): its roofs stand clear of the head line, with
 *  a line of words over them. */
const HIGH = { share: 0.23, least: 118, small: 96, narrow: 900 } as const;
const ACROSS = 0.55;
const TALL: [number, number] = [0.5, 0.18];
const cut = (w: number, h: number) => (w / h > SHAPE ? [1, (SHAPE * h) / w] : [w / h / SHAPE, 1]);
const focusOf = (w: number, h: number): [number, number] => {
	const zh = cut(w, h)[1];
	const top = Math.max(HIGH.share, (w > HIGH.narrow ? HIGH.least : HIGH.small) / h);
	return [ACROSS, zh < 1 ? clamp((ROOF - top * zh) / (1 - zh)) : 0];
};

const create = (gl: WebGL2RenderingContext, prog: WebGLProgram): Run => {
	let at = 1;
	// (its still is how the story ends, and stands in for it from there on: story.ts)
	const words = { blankWhenLost: true, stillReading: (lang: Lang) => reading(lang, 1) };
	if (gl === noGL) return { ...words, frame: (_t, _dt, _clip, _filmed, _read, told = 1) => void (at = told), reading: (lang) => reading(lang, at) };
	const upright = matchMedia(UPRIGHT).matches;
	const u = U(gl, prog);
	/** What the frame shows of the photograph, and how wide and high it is (px of the page). */
	let crop: [number, number, number, number] = [0, 0, 1, 1];
	let [wide, high] = [1440, 900];
	/** What was written last. */
	let given = '';
	/** The days of the four's records that are blue: a month of them, and on to the next one in a moment of its own. */
	let blue: [number, number] | undefined;
	/** Which of the words are there, and the month the model has come to. */
	const says = () => {
		const [ahead, done] = [at >= NAMED, at >= AT.end];
		return { done, old: at > 0.02 && at < AT.leave + 0.05, own: at >= AT.own + 0.02, alike: at >= CHOSEN && (!ahead || done), learnt: ahead && !done, ahead, month: monthAt(at) };
	};
	const signOf = () => JSON.stringify([toldAt(at), says(), wide, high]);
	return {
		...words,
		view(w, h) {
			const ratio = Math.min(devicePixelRatio || 1, 2);
			// (whole px, as the page measures its frame: at a breakpoint a hair's breadth is another picture)
			[wide, high] = [Math.round(w / ratio), Math.round(h / ratio)];
			const [zw, zh] = cut(w, h);
			const [fx, fy] = upright ? TALL : focusOf(wide, high);
			return (crop = [(1 - zw) * fx, (1 - zh) * fy, zw, zh]);
		},
		afresh() {
			blue = undefined;
		},
		frame(_t, dt, _clip, _filmed, _read, told = 1) {
			at = told;
			const l = lightAt(told);
			const m = monthAt(told);
			const [from, to] = [MONTHS[m], MONTHS[m + 1]];
			const go = 1 - Math.exp(-dt / 0.09);
			blue = blue && Math.abs(from - blue[0]) > 0.05 ? [blue[0] + (from - blue[0]) * go, blue[1] + (to - blue[1]) * go] : [from, to];
			gl.uniform1f(u('uNow'), l.now);
			gl.uniform1f(u('uOld'), l.old);
			gl.uniform1f(u('uOwn'), l.own);
			gl.uniform1f(u('uOthers'), l.others);
			gl.uniform2f(u('uMonth'), blue[0], blue[1]);
			gl.uniform1f(u('uWave'), l.wave);
		},
		// (a word and a value come and go with the frame that tells them)
		due: () => signOf() !== given,
		marks(lang): Mark[] {
			const [w, size, on] = [WORDS[lang], WIDE[lang], says()];
			const y = ROOF - OVER;
			const foot: [number, number] = [0, crop[1] + crop[3] * (1 - Math.max(26, 0.055 * high) / high)];
			// What is said of the old ones stands in the sky beside their roofs. Where that is narrow it is said shorter, and ends
			// where the new building begins; on a phone held upright it stands at the foot of the street.
			const room = ((EDGE - BESIDE) / crop[2]) * wide;
			const short = room < 190 ? 1 : 0;
			const beside: Pick<Mark, 'at' | 'tall' | 'end' | 'row'> = upright ? { at: foot, tall: foot, row: 0 } : room < 142 ? { at: [EDGE - (10 / wide) * crop[2], y], tall: [0, 0], end: true, row: 0 } : { at: [BESIDE, y], tall: [0, 0], row: 0 };
			// The two over the new roof stand side by side, said shorter where that takes it; where there is no room for both, the
			// second takes the first one's turn. (In the size FilmScene writes them, and as far to the right as the landing lets
			// them go.)
			const em = clamp(innerWidth * 0.0112, 13, 17);
			const [x0, x1] = [EDGE, FOURTH].map((x) => ((x - crop[0]) / crop[2]) * wide);
			const fit = (own: number, ahead: number) => x0 + own * em + 14 <= Math.min(x1, wide / 2 + (wide / 2 - 20) / 1.035 - ahead * em);
			const least = Math.max(size.month[short], size.all[1]);
			// On a phone held upright that roof is too close to the head line: there they stand at the foot as well, at the right,
			// as the new building does; and a line up, if the two there have no room side by side.
			const under = upright && ((ROOF - crop[1]) / crop[3]) * high < CLEAR;
			const right: [number, number] = [crop[0] + crop[2], foot[1] - (size.two * em + 54 > wide ? ((1.5 * em) / high) * crop[3] : 0)];
			const over = (x: number): Pick<Mark, 'at' | 'tall' | 'row'> => (under ? { at: right, tall: right, row: 0 } : { at: [x, y], tall: [x, y], row: 0 });
			const own = short || under || !fit(size.own[0], least) ? 1 : 0;
			const both = !under && fit(size.own[own], least);
			const all = short || under || (both && !fit(size.own[own], size.all[0])) ? 1 : 0;
			const month = short && lang === 'en' ? w.months[on.month].slice(0, 3) : w.months[on.month];
			return [
				{ id: 'old', name: short && !upright ? w.short : w.records, value: w.year, ...beside, on: on.old },
				{ id: 'alike', name: w.alike, value: w.four, ...beside, on: on.alike },
				{ id: 'learnt', name: w.learnt, value: month, ...beside, on: on.learnt, key: true },
				{ id: 'own', name: own ? w.short : w.records, value: w.weeks, ...over(EDGE), on: on.own && (both || !on.ahead) },
				{ id: 'ahead', name: w.ahead, value: on.done ? w.all[all] : month, ...over(FOURTH), on: on.ahead, key: true }
			];
		},
		reading(lang) {
			given = signOf();
			return reading(lang, at);
		}
	};
};

let version: Scene | null = null;
/** The frame's version, over the frame as it is (`now`: its colour stays the area's). */
export const aiLight = (now: Scene): Scene =>
	(version ??= {
		stem: 'own/ai-light',
		base: '.webp',
		more: { uDays: 'e.png' },
		silent: true,
		roams: true,
		frag,
		focus: focusOf(1440, 810),
		// (its width in whole px again; where the frame has no size yet, the window's)
		focusIn: (share, high) => (high ? focusOf(Math.round((share * 16 * high) / 9), high) : focusOf(innerWidth, innerHeight)),
		upright: [0, 0, 1, 1],
		uprightFocus: TALL,
		over: true,
		ink: now.ink,
		film: { box: [0, 0, 1, 1], matte: 0 },
		create
	});

/** The frame's pictures, named and described before the first paint where the address asks for this version. */
export const lightEarly = (lang: Lang) =>
	`<script>(function(){var q=new URLSearchParams(location.search);if(q.get('ai')!=='e'||q.get('by')!=='scroll'||!/${ROOT.replaceAll('/', '\\/')}(ko\\/)?$/.test(location.pathname)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var f=${JSON.stringify(media('ai'))},t=${JSON.stringify(media('own/ai-light'))},n=document.currentScript.parentNode,s=n.querySelectorAll('img'),m=n.clientWidth&&n.clientHeight,w=m?n.clientWidth:innerWidth,h=m?n.clientHeight:innerHeight,z=Math.min(1,${SHAPE}*h/w),y=Math.max(${HIGH.share},(w>${HIGH.narrow}?${HIGH.least}:${HIGH.small})/h),a=matchMedia('${UPRIGHT}').matches?${JSON.stringify(TALL)}:[${ACROSS},z<1?Math.min(1,Math.max(0,(${ROOF}-y*z)/(1-z))):0];n.style.setProperty('--fx',a[0]*100+'%');n.style.setProperty('--fy',a[1]*100+'%');for(var i=0;i<s.length;i++){var b=s[i].getAttribute('src');if(b&&b.indexOf(f)===0){s[i].setAttribute('src',t+b.slice(f.length));s[i].alt=${JSON.stringify(lightPhotoAlt[lang]).replaceAll('<', '\\u003c')}}}})()</script>`;
