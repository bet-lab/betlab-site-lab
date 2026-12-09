// dartwork's reference sites in the view every project's 사이트 tab uses (RefsJudge.svelte): the
// first round, site styles gathered as candidates for the direction (candidates.ts, recordings and
// stills on Refero's CDN), and the second round, landings gathered for how one piece runs through
// the whole scroll (round2.ts, twelve scroll frames each). A mark goes on dartwork's board state
// under `ref-<slug>`.
import type { JudgeGroup, JudgeSection, JudgeSite } from '#lib/refs-audience/judge.js';
import { candidates, families } from './candidates.js';
import { round2, type Round2Section, type Round2Site } from './round2.js';

/** A first-round site's slug: the first label of its host (vercel.com → vercel). */
export const slugOf = (url: string) => new URL(url).host.replace(/^www\./, '').split('.')[0];

/** The second round's frames, from the page (/sites/dartwork/refs/). Kept out of git
 * (static/sites/dartwork/refs/media/): <slug>/00.webp … 11.webp, and t00.webp … for the strip. */
const media = 'media';
const FRAMES = 12;
const frame = (slug: string, i: number, small = false) => `${media}/${slug}/${small ? 't' : ''}${String(i).padStart(2, '0')}.webp`;

/** Up to six of a first-round site's stills, spread over all it has. */
function spread(n: number, most = 6) {
	if (n <= most) return Array.from({ length: n }, (_, i) => i);
	return Array.from({ length: most }, (_, i) => Math.round((i * (n - 1)) / (most - 1)));
}

const r1Sites = (group: string): JudgeSite[] =>
	families.flatMap((f) =>
		candidates
			.filter((c) => c.family === f.id)
			.map((c) => {
				const slug = slugOf(c.url);
				return {
					id: `ref-${slug}`,
					slug,
					group,
					section: c.family,
					name: c.site,
					url: c.url,
					clip: c.still ? undefined : `${c.media}/video.mp4`,
					poster: `${c.media}/keyframes/0.jpg`,
					stills: spread(c.keyframes).map((k) => ({ src: `${c.media}/keyframes/${k}.jpg` })),
					fields: [
						['모습', c.look],
						['dartwork라면', c.use]
					],
					fonts: c.fonts,
					palette: c.palette
				};
			})
	);

const r2Site = (s: Round2Site, group: string): JudgeSite => ({
	id: `ref-${s.slug}`,
	slug: s.slug,
	group,
	section: s.section,
	name: s.name,
	url: s.url,
	poster: frame(s.slug, 0, true),
	stills: Array.from({ length: FRAMES }, (_, i) => ({ src: frame(s.slug, i), thumb: frame(s.slug, i, true) })),
	fields: [
		['와우 순간', s.wow],
		['이음매', s.seam],
		['끝까지 가는가', s.end],
		['가져올 것', s.take],
		['두고 올 것', s.leave]
	]
});

const familySections: JudgeSection[] = families.map((f) => ({ id: f.id, name: f.title, note: f.note }));

/** The second round's sections: the five ways of carrying one piece through the scroll, the sites
 * where the device switches off midway, and the rest. */
const patterns: (JudgeSection & { id: Round2Section })[] = [
	{
		id: 'A',
		name: 'A · 한 오브젝트가 표현을 바꾼다',
		note: '같은 물건이 사진, 열화상, 선 도식, 사양표로 모습을 바꾸며 장면을 잇는다.'
	},
	{
		id: 'B',
		name: 'B · 한 공간 안에 증거',
		note: '사례가 따로 섹션으로 나오지 않고, 같은 공간이나 표면 위에 놓인다.'
	},
	{
		id: 'C',
		name: 'C · 실물과 도식을 오간다',
		note: '실사 위에 같은 대상의 선 도면이 그려지고, 첫 도면이 끝에 다시 나온다.'
	},
	{
		id: 'D',
		name: 'D · 같은 틀, 한 색',
		note: '틀과 조명, 색을 하나로 정해 두고 분야와 영상만 바꿔 끼운다.'
	},
	{
		id: 'E',
		name: 'E · 빛과 시간, 수미상관',
		note: '낮에서 밤으로 빛이 바뀌거나, 첫 장면이 끝에 돌아와 한 편으로 닫힌다.'
	},
	{
		id: 'anti',
		name: '반면교사',
		note: '앞에서 세운 장치가 중간에 꺼지고, 뒤는 목록이나 표로 끝난다.'
	},
	{
		id: 'more',
		name: '그 밖'
	}
];

const r1About: [string, string][] = [
	['볼 것', '색, 서체, 조형까지 사이트 전체의 스타일'],
	['모은 곳', '테크 회사·개발 도구·연구 조직'],
	['뺀 곳', '지금 사이트의 방향(어두운 무대와 밝은 종이, 흑백)과 betlab 시안이 주 참고로 쓴 사이트']
];
const r2About: [string, string][] = [
	['볼 것', '스크롤 전체가 한 편으로 이어지는가'],
	['이음매', '앞 장면의 무엇이 다음 장면으로 넘어가는가'],
	['화면', '첫 화면부터 끝까지, 같은 간격의 열두 장']
];

/** Two tabs, one per round; each list under its sections (the families, the patterns). */
export const groups: JudgeGroup[] = [
	{ id: 'r1', name: '1차 · 스타일', about: r1About, sections: familySections },
	{ id: 'r2', name: '2차 · 스크롤 흐름', about: r2About, sections: patterns }
];

/** Every reference site, once, in list order: the first round by family, the second by pattern. */
export const allSites: JudgeSite[] = [
	...r1Sites('r1'),
	...patterns.flatMap((p) => round2.filter((s) => s.section === p.id).map((s) => r2Site(s, 'r2')))
];
