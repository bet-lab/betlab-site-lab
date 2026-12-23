// The scenes of a version and where its page has them, for the 비교 tab's list.
import { flowOf } from '../board-v6/flow.js';
import { refLength } from '../board-v6/lengths.js';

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

/** One none of whose scenes is an element: how long its page scrolls and the place of each scene, in screens of a 1440×900 window. */
export const ownScenes: Record<string, { length: number; scenes: [title: string, at: number][] }> = {
	// Measured 2026-12-23 on the served page.
	'e1-drawn-v2': {
		length: 19.34,
		scenes: [
			['창에 붙인 트레이싱지', 0.2],
			['종이를 지나 창밖으로', 1.2],
			['빌딩피직스 — 다세대 주택', 3.2],
			['건축 열환경 — 작은도서관 열람실', 5.45],
			['건축설비 — 보건소 뒷면', 7.7],
			['재생에너지 시스템 — 경로당 옥상', 9.85],
			['도시환경 — 골목 아래의 지열', 12.05],
			['해 질 녘 동네가 고쳐진 동네로', 13.6],
			['같은 동네의 다음 모습', 14.4],
			['종이 위의 모토', 16],
			['교육과 활동', 17.3],
			['다섯 장면 다시 보기', 18.1],
			['종이색 바탕의 소식', 18.87],
			['사이트맵 발치', 19.34]
		]
	}
};

type Part = { id: string; title: string; at: number; start: number; end: number };
const of = <T>(list: Record<string, T>, slug: string): T | undefined => (Object.hasOwn(list, slug) ? list[slug] : undefined);

/** Its scenes on its page, in screens, in the order of the page. */
function partsOf(slug: string): Part[] {
	const listed = of(ownScenes, slug);
	if (listed) return listed.scenes.map(([title, at], i) => ({ id: `${slug}#${i}`, title, at, start: at, end: at }));
	const flow = flowOf(slug, false);
	const own = flow.cells.flatMap(({ el, start, end }) => (el ? [{ id: el.id, title: el.title, at: flow.at.get(el.id) ?? start, start, end }] : []));
	const other = of(scenesOfAnother, slug);
	if (!other) return own;
	const by = other.later ?? 0;
	const holds = (a: Part, b: Part) => a.start <= b.at && b.at < a.end;
	const rest = partsOf(other.of)
		.map((p) => ({ ...p, at: p.at + by, start: p.start + by, end: p.end + by }))
		.filter((p) => !own.some((o) => holds(o, p) || holds(p, o)));
	return [...own, ...rest].sort((a, b) => a.start - b.start);
}

/** A scene of a version: its place, and where on the page it takes over from the one before (shares of the scroll, 0–1). */
export type Scene = { id: string; title: string; at: number; from: number };
const lists = new Map<string, Scene[]>();
/** The scenes of a version of the project on screen; none when nothing says where they are. */
export function scenesOf(slug: string): Scene[] {
	let list = lists.get(slug);
	if (!list) {
		const parts = partsOf(slug);
		const length = of(ownScenes, slug)?.length ?? of(refLength, slug)?.desk ?? of(refLength, of(scenesOfAnother, slug)?.of ?? '')?.desk ?? 0;
		const share = (screens: number) => Math.min(1, screens / length);
		// Between two that leave room, or share some, the one after takes over halfway.
		const from = parts.map((p, i) => (i ? share((parts[i - 1].end + p.start) / 2) : 0));
		list = length ? parts.map(({ id, title, at }, i) => ({ id, title, from: from[i], at: Math.max(from[i], Math.min(share(at), (from[i + 1] ?? 2) - 2 * NEAR)) })) : [];
		lists.set(slug, list);
	}
	return list;
}
/** A frame of a recording: a place is no nearer than this. */
const NEAR = 0.001;
/** The scene of a version at a share of its scroll. */
export const sceneAt = (slug: string, share: number): Scene | undefined => scenesOf(slug).findLast((s) => s.from <= share + NEAR);
