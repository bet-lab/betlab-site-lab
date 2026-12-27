// ?ai=d (with ?by=scroll, on the landing): transfer learning, in a street of old buildings and one that is new. What a
// building draws is printed on a roll of paper, hour after hour. The new one has two weeks of it: they hang over the edge of its
// terrace, with blank paper under them. The old ones have a year each, and hold theirs out of their windows. The two that
// run otherwise are taken back in; the four most like it are thrown, and run together at the new building, under its own. Then
// its own roll runs out, and from the day its record ends the model writes on it, in blue: the summer and the holidays it has not
// lived yet. A day is as long on every strip, so what two weeks are of a year is seen.
//
// The street is one photograph. The paper is drawn over it in the canvas (ai-tape-paper.ts), where its ways through the
// street are (ai-tape-way.ts) and as far as the page's scroll has told the story (ai-tape-story.ts); only its sway goes with
// the time. What is printed on it is measured, and what is written in blue was told by networks trained on such records
// (notes/e2-film-v3.md).
import type { Text } from '#lib/site/topics.js';
import { ROOT, media, onLanding } from '../../context.js';
import { HEAD } from '../glsl.js';
import { noGL, type Lang, type Reading, type Run, type Scene } from '../types.js';
import { UPRIGHT } from '../upright.js';
import { paperOn } from './ai-tape-paper.js';
import { AT, sheetsAt } from './ai-tape-story.js';
import { FOCUS, FOCUS_LOW, LOW, SHAPE, focusOf, lowOf, stripsOf, viewOf } from './ai-tape-way.js';

let heard: string | null = null;
let asked = false;
let calm: MediaQueryList | null = null;
/** Whether the page asks for this version: it is told by the scroll, on the landing, and only where things may move. */
export const tapeAsked = () => {
	if (typeof location === 'undefined') return false;
	const now = location.pathname + location.search;
	if (now !== heard) {
		heard = now;
		const q = new URLSearchParams(location.search);
		asked = q.get('ai') === 'd' && q.get('by') === 'scroll' && onLanding();
	}
	return asked && !(calm ??= matchMedia('(prefers-reduced-motion: reduce)')).matches;
};

// ---------------------------------------------------------------- the words

/** Each sentence and the line under it, by its place in the story. `|`: where it breaks, if it has to. */
export const tapeSays: readonly { line: Text; under: Text }[] = [
	{ line: { en: 'This building opened two weeks ago', ko: '문을 연 지 2주 된 건물' }, under: { en: 'Two weeks of electricity records,|and no summer yet', ko: '전기 사용 기록은 2주 치뿐,|여름을 겪기 전이다' } },
	{ line: { en: 'The older buildings around it|have a year', ko: '주변의 오래된 건물에는|1년 치가 있다' }, under: { en: 'Learning from the wrong ones|makes the forecast worse', ko: '엉뚱한 건물에서 배우면|예측이 오히려 더 빗나간다' } },
	{ line: { en: 'The model finds the four|that run most like it', ko: '모델은 새 건물과 가장 닮은|네 채만 고른다' }, under: { en: 'By their records alone,|not by name, use or size', ko: '이름도 용도도 크기도 보지 않고,|기록만 본다' } },
	{ line: { en: 'It learns from their year|and writes the rest of its own', ko: '네 채의 1년 치에서 배워|남은 한 해를 예측한다' }, under: { en: 'Hour by hour, through a summer|it has yet to see', ko: '아직 겪지 않은 여름의 사용량도|한 시간 단위로 이어 그린다' } }
];
const SAYS = [0, AT.others, AT.alike, AT.later];
/** By the still, which holds the end of it. */
export const tapeStill: { line: Text; under: Text } = {
	line: { en: 'Two weeks of its own record,|and a year of the four most like it', ko: '새 건물 2주 치,|가장 닮은 네 채의 1년 치로' },
	under: { en: 'From these the model writes|the rest of its year', ko: '모델이 남은 한 해의|전기 사용량을 예측한다' }
};
export const tapeHeard: Text = {
	en: 'A building that opened two weeks ago has two weeks of electricity records, hour by hour, and none of a summer yet. The older buildings around it have a year of theirs, but learning from those that run to another rhythm makes the forecast worse. By their records alone, not by name, use or size, the model compares the rhythm of their days and weeks with the new building’s own, finds the four that run most like it and leaves the others. From the year of these four it writes the rest of the new building’s own, hour by hour, through to December.',
	ko: '문을 연 지 2주 된 건물에는 한 시간 단위 전기 사용 기록이 2주 치뿐이고, 여름은 아직 겪지 않았다. 주변의 오래된 건물에는 1년 치가 있지만, 전기 사용 리듬이 다른 건물에서 배우면 예측이 오히려 더 빗나간다. 모델은 이름도 용도도 크기도 보지 않고, 하루와 일주일의 리듬만 비교해 새 건물과 가장 닮은 네 채를 고른다. 나머지는 쓰지 않는다. 그 네 채의 1년 치에서 배워, 새 건물이 12월까지 쓸 전기를 한 시간 단위로 예측한다.'
};
export const tapeAlt: Text = {
	en: 'A narrow Korean street under a clouded sky: worn brick, tile and plaster buildings on the left, and at its end a new concrete building with an open terrace. A long scroll of paper hangs over the terrace’s edge, two weeks of hourly electricity use plotted at its top and nothing under them. Six scrolls with a year plotted on them are held out of the old buildings’ windows. Two are taken back in; the other four are thrown, unroll and run together at the terrace, under the new building’s own. Then that one runs out toward the viewer, and the plot goes on along it in blue ink, from March to December.',
	ko: '흐린 하늘 아래 좁은 골목. 왼쪽에는 벽돌, 타일, 미장 외벽이 낡은 건물들이 있고, 골목 끝에는 트인 테라스가 있는 새 콘크리트 건물이 있다. 테라스 턱에는 두루마리 종이가 길게 걸려 있다. 그 종이에는 한 시간 단위 전기 사용량이 2주 치만 그래프로 그려져 있고, 그 밑은 비어 있다. 오래된 건물들의 창에서 1년 치가 그려진 두루마리 여섯 개가 나온다. 둘은 다시 들어가고, 나머지 넷은 던져져 풀리면서 테라스에서 새 건물의 종이 밑으로 모인다. 그러자 새 건물의 두루마리가 앞으로 풀려 나오고, 그 위에 3월부터 12월까지의 전기 사용량 그래프가 푸른 잉크로 이어 그려진다.'
};
export const tapeStillAlt: Text = {
	en: 'A narrow Korean street under a clouded sky. Four long strips of paper with a year of hourly electricity use plotted on them run from the windows of the old buildings on the left and come together at the terrace of a new concrete building at its end. From on top of them the new building’s own strip runs out toward the viewer: two weeks in black ink, then what the model expects from March to December, in blue.',
	ko: '흐린 하늘 아래 좁은 골목. 왼쪽의 오래된 건물들 창에서 1년 치 전기 사용량 그래프가 그려진 긴 종이띠 네 개가 나와, 골목 끝에 있는 새 콘크리트 건물의 테라스에서 모인다. 그 위에서 새 건물의 종이띠가 앞으로 뻗어 나온다. 그 종이띠에는 2주 치 기록이 검은 잉크로 그려져 있고, 그 뒤로 모델이 예측한 3월부터 12월까지의 그래프가 푸른 잉크로 이어진다.'
};
export const tapePhotoAlt: Text = {
	en: 'A narrow Korean street under a clouded sky: worn brick, tile and plaster buildings on the left, and at its end a new concrete building with an open terrace.',
	ko: '흐린 하늘 아래 좁은 골목. 왼쪽에는 벽돌, 타일, 미장 외벽이 낡은 건물들이 있고, 골목 끝에는 트인 테라스가 있는 새 콘크리트 건물이 있다.'
};

// ---------------------------------------------------------------- the panel

/** `stage`: before the canvas draws nothing is written yet (`wait`), then what the frame shows (`live`), and by the still
 *  what it holds (`still`). */
export type Stage = 'wait' | 'live' | 'still';
/** How far a forecast of its load, hour by hour from the third week to the end of the year, is off (the root of the mean
 *  square, of the mean load, %; the mean of five trainings): from its own two weeks alone; learned from the year of the four
 *  least like it; from that of the four most like it. */
const OFF = [26, 30, 16] as const;
const TITLE: Text = { en: 'Forecast error, March to December', ko: '3월부터 12월까지의 예측 오차' };
const ROWS: Record<Lang, readonly [string, string, string]> = {
	en: ['Its own two weeks', 'Four least alike', 'Four most alike'],
	ko: ['새 건물 2주 치', '가장 다른 네 채', '가장 닮은 네 채']
};
/** From where on each of them is told: the last when the model has written its first weeks. */
const TOLD = [0, (AT.others + AT.alike) / 2, AT.later + 0.12];
const toldAt = (told: number) => TOLD.findLastIndex((a) => told >= a);
const reading = (lang: Lang, stage: Stage, told: number): Reading => ({
	title: TITLE[lang],
	rows: OFF.map((v, i) => [ROWS[lang][i], `${v}%`] as [string, string]),
	chart: { kind: 'errors', stage, off: OFF.map((v) => v / Math.max(...OFF)), now: stage === 'still' ? TOLD.length - 1 : toldAt(told) }
});

// ---------------------------------------------------------------- the frame

const frag = `${HEAD}
float haloGate(vec2 q) { return 0.0; }
void main() { o = vec4(grade(texture(uBase, photo()).rgb) + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0); }`;

/** Whether the window is a phone on its side. */
const lowNow = () => typeof innerHeight !== 'undefined' && lowOf(innerWidth, innerHeight);

/** Which sentence stands there now, and who follows it. */
let says = 0;
const watchers = new Set<(i: number) => void>();
export const watchTape = (see: (i: number) => void) => {
	watchers.add(see);
	see(says);
	return () => void watchers.delete(see);
};

const create = (gl: WebGL2RenderingContext): Run => {
	// (the still's own sentence is none of the story's: where the story goes on in a moment, none is written)
	const words = { blankWhenLost: true, stillReading: (lang: Lang, soon?: boolean) => reading(lang, soon ? 'wait' : 'still', 0) };
	if (gl === noGL) return { ...words, frame() {}, reading: (lang) => reading(lang, 'wait', 0) };
	const upright = matchMedia(UPRIGHT).matches;
	let strips = stripsOf(upright);
	const paper = paperOn(gl, strips.length);
	let crop: readonly number[] = [0, 0, 1, 1];
	let res: [number, number] = [1, 1];
	let [at, time] = [0, 0];
	/** Which of the panel's values was told last. */
	let given = -1;
	let sheets: ReturnType<typeof sheetsAt> = [];
	const lay = () => void (sheets = sheetsAt(strips, at, time, paper.points));
	return {
		...words,
		view(w, h) {
			res = [w, h];
			const v = viewOf(w, h, upright, lowNow());
			crop = v;
			// (a large window held upright shows as little of the street's width as a phone does, though its words stand on it. The
			// frame may be drawn again for its new size alone: then what lies on it goes with that)
			const now = stripsOf(upright || w < h);
			if (now !== strips) {
				strips = now;
				lay();
			}
			return v;
		},
		frame(t, _dt, _clip, _filmed, _read, told = 0) {
			[at, time] = [told, t];
			lay();
			const now = SAYS.findLastIndex((a) => told >= a);
			says = now;
			for (const see of watchers) see(now);
		},
		// (the names of the months are the page's own)
		over: () => paper.draw({ crop, res, hours: 2, letters: 3, ko: document.documentElement.lang === 'ko' }, sheets),
		// (a value comes and goes with the frame that tells it)
		due: () => toldAt(at) !== given,
		reading(lang) {
			given = toldAt(at);
			return reading(lang, 'live', at);
		},
		dispose() {
			paper.dispose();
			says = 0;
		}
	};
};

let version: Scene | null = null;
/** The frame's version, over the frame as it is (`now`: its colour stays the area's). */
export const aiTape = (now: Scene): Scene =>
	(version ??= {
		stem: 'own/ai-tape',
		base: '.webp',
		more: { uLetters: 'e.png' },
		silent: true,
		frag,
		focus: focusOf(16, 9, false),
		focusIn: (share) => focusOf(share * 16, 9, false, lowNow()),
		upright: [0, 0, 1, 1],
		uprightFocus: focusOf(SHAPE, 1, true),
		ink: now.ink,
		film: { box: [0, 0, 1, 1], matte: 0 },
		create
	});

/** The frame's pictures, named and described before the first paint where the address asks for this version. */
export const tapeEarly = (lang: Lang) =>
	`<script>(function(){var q=new URLSearchParams(location.search);if(q.get('ai')!=='d'||q.get('by')!=='scroll'||!/${ROOT.replaceAll('/', '\\/')}(ko\\/)?$/.test(location.pathname)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var f=${JSON.stringify(media('ai'))},t=${JSON.stringify(media('own/ai-tape'))},n=document.currentScript.parentNode,s=n.querySelectorAll('img'),p=matchMedia('${LOW}').matches?${JSON.stringify(FOCUS_LOW)}:${JSON.stringify(FOCUS)},a=matchMedia('${UPRIGHT}').matches?${JSON.stringify(focusOf(SHAPE, 1, true))}:[p.x,p.y+p.more*Math.pow(Math.min(1,Math.max(0,((n.clientWidth||innerWidth)/(n.clientHeight||innerHeight)-p.from)/p.over)),p.bend)];n.parentNode.setAttribute('data-tape','');n.style.setProperty('--fx',a[0]*100+'%');n.style.setProperty('--fy',a[1]*100+'%');for(var i=0;i<s.length;i++){var b=s[i].getAttribute('src');if(b&&b.indexOf(f)===0){s[i].setAttribute('src',t+b.slice(f.length));s[i].alt=${JSON.stringify(tapePhotoAlt[lang]).replaceAll('<', '\\u003c')}}}})()</script>`;
