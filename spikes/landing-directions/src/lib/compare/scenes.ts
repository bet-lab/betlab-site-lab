// The scenes of a version and where its page has them, for the 비교 tab's list.
import { flowOf } from '../board/flow.js';
import { refLength } from '../board/lengths.js';

/**
 * A version whose page goes through another's scenes (the version before it, as a rule). Its own elements, when it has
 * any, are what it changed: each stands for the scene it took the place of, and the rest are the other's, `later` screens
 * further down when something new came first.
 */
export const scenesOfAnother: Record<string, { of: string; later?: number }> = {
	's1-reality-v2': { of: 's1-reality', later: 0.9 },
	's1-reality-v3': { of: 's1-reality', later: 0.3 },
	's1-reality-v4': { of: 's1-reality' },
	's2-swarm-v2': { of: 's2-swarm', later: 0.8 },
	'm1-material-v2': { of: 'm1-material' },
	'h1-haze-v2': { of: 'h1-haze' },
	'o1-objects-v2': { of: 'o1-objects' },
	'w1-weave-v2': { of: 'w1-weave' },
	'p1-print-v2': { of: 'p1-print' },
	'b3-cinematic-v8': { of: 'b3-cinematic' },
	'b3-cinematic-v9': { of: 'b3-cinematic-v2' },
	'e2-film-v3': { of: 'e2-film-v2' },
	'e3-strata-v2': { of: 'e3-strata' },
	'grain-v2': { of: 'grain' },
	'drawn-v3': { of: 'drawn-v2' }
};

/**
 * Scenes that are no element of the board, and the place of each in screens of a 1440×900 window: what stands in a long
 * stretch between a page's elements, or in place of a scene of the version it goes through. A page none of whose scenes is
 * an element gives all of them here. (Measured 2026-12-23 on the served pages.)
 */
export const ownScenes: Record<string, { scenes: [title: string, at: number][] }> = {
	'c2-editorial': {
		scenes: [
			['소개 글 옆의 하루 예측 곡선', 0.9],
			['주제 넷을 읽어 내려가는 글', 1.6],
			['색인을 펼친 발치', 2.24]
		]
	},
	'k5-data-v2': {
		scenes: [
			['한 줄로 잔잔해지는 점 무리', 5.4],
			['겹쳐 뜬 도구 카드 넷', 6.4],
			['제자리로 펼쳐진 도구 카드', 7.3]
		]
	},
	'o1-objects-v2': { scenes: [['어두운 방의 문 하나와 도시 블록 표본', 5]] },
	'e2-film-v3': {
		scenes: [
			['한 해 동안 환기구를 여닫는 이중외피 타워', 0],
			['해가 져도 땅이 이어서 내는 학교의 하루', 4.85],
			['사람마다 다르게 느끼는 사무실', 6]
		]
	},
	'e3-strata-v2': {
		scenes: [
			['마당에서 골라 도서관으로 날아가 붙는 것들', 2.35],
			['물에 비친 건물의 열과 그대로 켜지는 창', 3.45],
			['쓸모만큼 붉어지는 부엌의 전선과 배관', 4.55],
			['앞이 걷히며 열리는 건물과 땅속의 관', 5.65],
			['바람이 길을 따라 돌아서며 식는 길과 방', 6.75]
		]
	},
	'ember-v2': {
		scenes: [
			['불꽃에서 연기로 풀리는 열', 2.2],
			['한 줄로 모이는 빛줄 다발', 3.3]
		]
	},
	'solver-v2': { scenes: [['물줄기 옆의 세 걸음과 도구', 5.9]] },
	'liquid-v2': {
		scenes: [
			['어두운 수면 위의 세 걸음', 5.95],
			['잔잔해진 수면과 도구 둘', 6.75],
			['수면 위의 연락처 끝 화면', 7.64]
		]
	},
	'e1-drawn-v2': {
		scenes: [
			['창에 붙인 트레이싱지', 0.2],
			['종이를 지나 창밖으로', 1.2],
			['빌딩피직스 — 다세대 주택', 2.97],
			['건축 열환경 — 작은도서관 열람실', 5.41],
			['건축설비 — 보건소 뒷면', 7.85],
			['재생에너지 시스템 — 경로당 옥상', 10.21],
			['도시환경 — 골목 아래의 지열', 12.65],
			['해 질 녘 동네가 고쳐진 동네로', 14.8],
			['같은 동네의 다음 모습', 15.65],
			['해 질 녘 창가의 모토', 16.95],
			['교육과 활동', 18.3],
			['다섯 장면 다시 보기', 19.1],
			['종이색 바탕의 소식', 19.87],
			['사이트맵 발치', 20.34]
		]
	}
};

type Part = { id: string; title: string; at: number; start: number; end: number };
const of = <T>(list: Record<string, T>, slug: string): T | undefined => (Object.hasOwn(list, slug) ? list[slug] : undefined);

/** Its scenes on its page, in screens. */
function partsOf(slug: string): Part[] {
	const flow = flowOf(slug, false);
	const own: Part[] = [
		...flow.cells.flatMap(({ el, start, end }) => (el ? [{ id: el.id, title: el.title, at: flow.at.get(el.id) ?? start, start, end }] : [])),
		...(of(ownScenes, slug)?.scenes ?? []).map(([title, at], i) => ({ id: `${slug}#${i}`, title, at, start: at, end: at }))
	];
	const other = of(scenesOfAnother, slug);
	if (!other) return own;
	const by = other.later ?? 0;
	const holds = (a: Part, b: Part) => a.start <= b.at && b.at < a.end;
	const rest = partsOf(other.of)
		.map((p) => ({ ...p, at: p.at + by, start: p.start + by, end: p.end + by }))
		.filter((p) => !own.some((o) => holds(o, p) || holds(p, o)));
	return [...own, ...rest];
}

/** How far its page scrolls, in screens: as far as that of the version it goes through until it is measured; 0 when nothing says. */
export function lengthOf(slug: string): number {
	const other = of(scenesOfAnother, slug);
	return of(refLength, slug)?.desk ?? (other ? lengthOf(other.of) : 0);
}

/**
 * The stretches of its page, over `room` screens long, that no scene of its list stands for. None for a page all of whose
 * scenes are given above: those have a place and no extent.
 */
export function gapsOf(slug: string, room: number): [from: number, to: number][] {
	const length = lengthOf(slug);
	const parts = partsOf(slug).sort((a, b) => a.start - b.start);
	if (!parts.some((p) => p.end > p.start)) return [];
	let reached = 0;
	return [...parts, { start: length, end: length }].flatMap(({ start, end }) => {
		const from = reached;
		reached = Math.max(reached, end);
		return start - from > room ? [[from, start] as [number, number]] : [];
	});
}

/** A scene of a version: its place, and where on the page it takes over from the one before (shares of the scroll, 0–1). */
export type Scene = { id: string; title: string; at: number; from: number };
const lists = new Map<string, Scene[]>();
/** The scenes of a version of the project on screen, from the top of its page; none when nothing says where they are. */
export function scenesOf(slug: string): Scene[] {
	let list = lists.get(slug);
	if (!list) {
		const parts = partsOf(slug).sort((a, b) => a.at - b.at);
		const length = lengthOf(slug);
		const share = (screens: number) => Math.min(1, screens / length);
		const at = parts.map((p) => share(p.at));
		// Between two that leave room, or share some, the one after takes over halfway; at its own place each is the one there.
		const from = parts.map((p, i) => (i ? Math.min(at[i], Math.max(at[i - 1] + 2 * NEAR, share((parts[i - 1].end + p.start) / 2))) : 0));
		list = length ? parts.map(({ id, title }, i) => ({ id, title, from: from[i], at: at[i] })) : [];
		lists.set(slug, list);
	}
	return list;
}
/** A frame of a recording: a place is no nearer than this. */
const NEAR = 0.001;
/** The scene of a version at a share of its scroll. */
export const sceneAt = (slug: string, share: number): Scene | undefined => scenesOf(slug).findLast((s) => s.from <= share + NEAR);
/** The first place, as an address writes one (in screens, to two decimals), at which a scene of a version is the one there. */
export function beginsAt(slug: string, s: Scene): number {
	const length = lengthOf(slug);
	let hundredths = 0;
	while (s.from > hundredths / 100 / length + NEAR) hundredths++;
	return hundredths / 100;
}
