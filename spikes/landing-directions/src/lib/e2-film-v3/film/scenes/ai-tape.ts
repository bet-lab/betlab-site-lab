// ?ai=d (with ?by=scroll, on the landing): transfer learning, in a street of old buildings and one that is new. What a
// building draws is printed on paper, an hour after an hour. The new one has two weeks of it, hung over the edge of its
// terrace; the old ones have a year each, and theirs fly out of their windows to it. The records of two that run otherwise
// fall back; those of the four most like it go in. Then its own paper is taken up, and from the day its record ends the model
// writes on, on blue paper: what it has not lived yet.
//
// The street is one photograph. The paper is drawn over it in the canvas (ai-tape-paper.ts), where its ways through the
// street are (ai-tape-way.ts) and as far as the page's scroll has told the story (ai-tape-story.ts); only its sway goes with
// the time. What is printed on it is measured, and what the model writes is worked out from it (notes/e2-film-v3.md).
import type { Text } from '#lib/site/topics.js';
import { ROOT, media, onLanding } from '../../context.js';
import { HEAD } from '../glsl.js';
import { noGL, type Lang, type Reading, type Run, type Scene } from '../types.js';
import { UPRIGHT } from '../upright.js';
import { paperOn } from './ai-tape-paper.js';
import { AT, sheetsAt } from './ai-tape-story.js';
import { SHAPE, focusOf, stripsOf, viewOf } from './ai-tape-way.js';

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
	{ line: { en: 'This building opened two weeks ago', ko: '문을 연 지 2주 된 건물' }, under: { en: 'Two weeks of records are all it has', ko: '전기 사용 기록도 2주 치뿐이다' } },
	{ line: { en: 'The older buildings around it|have a year', ko: '주변의 오래된 건물에는|1년 치가 있다' }, under: { en: 'Learning from all of them barely helps', ko: '모든 건물에서 배워도|예측은 거의 나아지지 않는다' } },
	{ line: { en: 'The model finds the four|that run most like it', ko: '모델은 가장 닮은|네 채를 찾아낸다' }, under: { en: 'By the rhythm of their hours, days and weeks', ko: '하루와 한 주의 사용 리듬을 비교한다' } },
	{ line: { en: 'It learns from them|and writes what comes next', ko: '네 채에서 배워|그다음을 이어 그린다' }, under: { en: 'Hour by hour, through to December', ko: '12월까지, 한 시간 단위로' } }
];
const SAYS = [0, AT.others, AT.alike, AT.later];
/** By the still, which holds the end of it. */
export const tapeStill: { line: Text; under: Text } = {
	line: { en: 'Two weeks of its own record,|and a year of the four most like it', ko: '새 건물 2주 치와|가장 닮은 네 채의 1년 치로' },
	under: { en: 'From these the model writes what comes next', ko: '모델이 앞으로의 전기 사용량을 예측한다' }
};
export const tapeHeard: Text = {
	en: 'A building that opened two weeks ago has two weeks of records of what it draws, hour by hour. The older buildings around it have a year of theirs, and learning from all of them barely helps. The model compares the rhythm of their hours, days and weeks with the new building’s own, finds the four that run most like it and leaves the others. From these four it writes what the new building will draw, hour by hour, through to December.',
	ko: '문을 연 지 2주 된 건물에는 한 시간마다 쓴 전기 기록이 2주 치뿐이다. 주변의 오래된 건물에는 1년 치가 있지만, 모든 건물에서 배워도 예측은 거의 나아지지 않는다. 모델은 하루와 한 주의 사용 리듬을 비교해 가장 닮은 네 채를 찾아내고 나머지는 쓰지 않는다. 그 네 채에서 배워 새 건물의 전기 사용량을 12월까지 한 시간 단위로 예측한다.'
};
export const tapeAlt: Text = {
	en: 'A narrow Korean street under a clouded sky: worn brick, tile and plaster buildings on the left, and at its end a new concrete building with an open terrace. A strip of paper printed with two weeks of its hourly load hangs over the terrace’s edge. Longer strips fly out of the old buildings’ windows toward it. Two of them fall back and hang from their windows; four go into the terrace. Then the new building’s own strip is lifted and goes on, in blue, with what the model writes.',
	ko: '흐린 하늘 아래 좁은 골목. 왼쪽에는 벽돌과 타일과 미장이 낡은 건물들이, 끝에는 트인 테라스가 있는 새 콘크리트 건물이 있다. 테라스 턱에는 한 시간마다 쓴 전기가 2주 치 그려진 종이띠가 걸려 있다. 오래된 건물의 창에서 더 긴 종이띠들이 날아온다. 둘은 떨어져 창에 걸리고, 넷은 테라스로 들어간다. 그러자 새 건물의 종이띠가 들려 올라가고, 모델이 예측한 사용량이 그 끝에 푸른 종이로 이어진다.'
};
export const tapeStillAlt: Text = {
	en: 'A narrow Korean street under a clouded sky. Four long strips of paper printed with hourly load run from the windows of the old buildings on the left into the terrace of a new concrete building at its end. Two others hang from their windows. Out of the terrace comes the new building’s own strip: two weeks on white paper, then what the model writes, on blue.',
	ko: '흐린 하늘 아래 좁은 골목. 왼쪽 오래된 건물들의 창에서 한 시간마다 쓴 전기가 그려진 긴 종이띠 넷이 끝에 있는 새 콘크리트 건물의 테라스로 들어간다. 다른 둘은 창에 걸려 있다. 테라스에서는 새 건물의 종이띠가 나온다. 흰 종이에 2주 치가 있고, 이어서 모델이 예측한 사용량이 푸른 종이에 있다.'
};
export const tapePhotoAlt: Text = {
	en: 'A narrow Korean street under a clouded sky: worn brick, tile and plaster buildings on the left, and at its end a new concrete building with an open terrace.',
	ko: '흐린 하늘 아래 좁은 골목. 왼쪽에는 벽돌과 타일과 미장이 낡은 건물들이, 끝에는 트인 테라스가 있는 새 콘크리트 건물이 있다.'
};

// ---------------------------------------------------------------- the panel

/** `stage`: before the canvas draws nothing is written yet (`wait`), then what the frame shows (`live`), and by the still
 *  what it holds (`still`). */
export type Stage = 'wait' | 'live' | 'still';
/** How far a forecast of its load, hour by hour from the third week to the end of the year, is off (the root of the mean
 *  square, of the mean load, %): from its own two weeks alone; learned from the year of all sixty others; from that of the four
 *  most like it. */
const OFF = [25, 24, 16] as const;
const TITLE: Text = { en: 'Forecast error, March to December', ko: '3월부터 12월까지의 예측 오차' };
const ROWS: Record<Lang, readonly [string, string, string]> = {
	en: ['Its own two weeks', 'All 60 others', 'The 4 most alike'],
	ko: ['새 건물 2주 치', '다른 60채 모두', '가장 닮은 4채']
};
/** From where on each of them is told. */
const TOLD = [0, (AT.others + AT.alike) / 2, AT.later];
const reading = (lang: Lang, stage: Stage, told: number): Reading => ({
	title: TITLE[lang],
	rows: OFF.map((v, i) => [ROWS[lang][i], `${v}%`] as [string, string]),
	chart: { kind: 'errors', stage, off: OFF.map((v) => v / OFF[0]), now: stage === 'still' ? TOLD.length - 1 : TOLD.findLastIndex((a) => told >= a) }
});

// ---------------------------------------------------------------- the frame

const frag = `${HEAD}
float haloGate(vec2 q) { return 0.0; }
void main() { o = vec4(grade(texture(uBase, photo()).rgb) + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0); }`;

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
	let sheets: ReturnType<typeof sheetsAt> = [];
	let at = 0;
	let ko = false;
	return {
		...words,
		view(w, h) {
			res = [w, h];
			const v = viewOf(w, h, upright);
			crop = v;
			// (a large window held upright shows as little of the street's width as a phone does, though its words stand on it)
			strips = stripsOf(upright || w < h);
			return v;
		},
		frame(t, _dt, _clip, _filmed, _read, told = 0) {
			at = told;
			sheets = sheetsAt(strips, told, t, paper.points);
			const now = SAYS.findLastIndex((a) => told >= a);
			says = now;
			for (const see of watchers) see(now);
		},
		over: () => paper.draw({ crop, res, hours: 2, letters: 3, ko }, sheets),
		reading(lang) {
			// (the letters of the days are the page's own)
			ko = lang === 'ko';
			return reading(lang, 'live', at);
		},
		dispose: () => paper.dispose()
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
		focusIn: (share) => focusOf(share * 16, 9, false),
		upright: [0, 0, 1, 1],
		uprightFocus: focusOf(SHAPE, 1, true),
		ink: now.ink,
		film: { box: [0, 0, 1, 1], matte: 0 },
		create
	});

/** The frame's pictures, named and described before the first paint where the address asks for this version. */
export const tapeEarly = (lang: Lang) =>
	`<script>(function(){var q=new URLSearchParams(location.search);if(q.get('ai')!=='d'||q.get('by')!=='scroll'||!/${ROOT.replaceAll('/', '\\/')}(ko\\/)?$/.test(location.pathname)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var f=${JSON.stringify(media('ai'))},t=${JSON.stringify(media('own/ai-tape'))},n=document.currentScript.parentNode,s=n.querySelectorAll('img'),a=matchMedia('${UPRIGHT}').matches?${JSON.stringify(focusOf(SHAPE, 1, true))}:${JSON.stringify(focusOf(16, 9, false))};n.parentNode.setAttribute('data-tape','');n.style.setProperty('--fx',a[0]*100+'%');n.style.setProperty('--fy',a[1]*100+'%');for(var i=0;i<s.length;i++){var b=s[i].getAttribute('src');if(b&&b.indexOf(f)===0){s[i].setAttribute('src',t+b.slice(f.length));s[i].alt=${JSON.stringify(tapePhotoAlt[lang]).replaceAll('<', '\\u003c')}}}})()</script>`;
