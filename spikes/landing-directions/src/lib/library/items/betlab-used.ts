// Sites betlab's studies were built on (part of the hub's one list, index.ts): what each study
// borrowed from the site, and what it left behind. Round 7's five concepts were chosen with these
// recordings beside them. The recordings are kept out of git with the 사이트 tab's other media.
import type { RefMedia, SiteRef } from '../types.js';

/** A site's scroll recording (<slug>.mp4) and its poster (<slug>.jpg). */
const clip = (slug: string): RefMedia => ({ dir: 'sites/betlab/refs-audience/media', clip: `${slug}.mp4`, poster: `${slug}.jpg` });

const r7 = (...studies: string[]) => ({
	projects: ['betlab'],
	set: 'used',
	section: 'r7',
	usedIn: studies.flatMap((s) => [`betlab/${s}`, `betlab/${s}-v2`])
});

export const items: SiteRef[] = [
	{
		kind: 'site',
		slug: 'blueyard',
		name: 'BlueYard',
		url: 'https://blueyard.com',
		source: 'betlab-concepts-7',
		tags: r7('m1-material'),
		media: clip('blueyard'),
		notes: {
			'볼 것': '구 하나가 끝까지 남고 장마다 재질과 배경의 빛이 바뀐다.',
			'빌린 것': '물체 하나가 페이지 끝까지 남아 장마다 재질만 바뀌는 구조와, 은은히 빛나는 배경.',
			'두고 온 것': '구 모양, 사탕색 팔레트, 미러볼.'
		}
	},
	{
		kind: 'site',
		slug: 'montfort',
		name: 'Montfort',
		url: 'https://mont-fort.com',
		source: 'betlab-concepts-7',
		tags: r7('h1-haze'),
		media: clip('montfort'),
		notes: {
			'볼 것': '구름 속을 끊김 없이 지나가고, 글이 빈 곳에 작게 놓인다.',
			'빌린 것': '구름 속 하나의 세계를 카메라가 지나가고, 글이 빈 곳에 작은 섬처럼 놓이는 구성.',
			'두고 온 것': '대문자 서체, 강철빛 파랑 일색, 번호 마름모.'
		}
	},
	{
		kind: 'site',
		slug: 'analogue',
		name: 'Analogue',
		url: 'https://www.analogue.co',
		source: 'betlab-concepts-7',
		tags: r7('o1-objects'),
		media: clip('analogue'),
		notes: {
			'볼 것': '물체가 떠 있는 첫 화면과, 회색 무대의 렌더가 글보다 먼저 나오는 구성.',
			'빌린 것': '글보다 물체가 먼저 나오고, 회색 무대 위의 스튜디오 렌더가 화면을 채우는 구성.',
			'두고 온 것': '제품 판매 구성(가격, 리뷰).'
		}
	},
	{
		kind: 'site',
		slug: 'onenergy',
		name: 'ON.energy',
		url: 'https://on.energy',
		source: 'betlab-concepts-7',
		tags: r7('o1-objects'),
		media: clip('onenergy'),
		notes: {
			'볼 것': '단색 렌더 위로 카메라가 물러나며 장비 하나가 장비의 들판이 된다.',
			'빌린 것': '단색 렌더 위로 카메라가 물러나며 전체가 드러나는 움직임만.'
		}
	},
	{
		kind: 'site',
		slug: 'societies',
		name: 'Artificial Societies',
		url: 'https://societies.ai',
		source: 'betlab-concepts-7',
		tags: r7('w1-weave'),
		media: clip('societies'),
		notes: {
			'볼 것': '건축 사진 위의 작은 사각 표지와, 액자에 든 직물 같은 그림.',
			'빌린 것': '꿀빛 건축 사진 위의 작은 사각 표지, 액자에 든 직물 같은 그림, 넓은 여백과 차분한 세리프.'
		},
		aside: '사진과 직물을 실로 잇는 것은 betlab 쪽에서 더한 것입니다.'
	},
	{
		kind: 'site',
		slug: 'the1',
		name: 'THE1',
		url: 'https://the1.amsterdam',
		source: 'betlab-concepts-7',
		tags: r7('p1-print'),
		media: clip('the1'),
		notes: {
			'볼 것': '고정된 색면이 한 장씩 밀려 들어와 겹친다(큰 글자는 따르지 않음).',
			'빌린 것': '고정된 색면이 서로 밀며 겹치는 움직임과, 작은 창이 전면으로 커지는 전환.',
			'두고 온 것': '포스터 크기 글자.'
		}
	},
	{
		kind: 'site',
		slug: 'inferact',
		name: 'Inferact',
		url: 'https://inferact.ai',
		source: 'betlab-concepts-7',
		tags: r7('p1-print'),
		media: clip('inferact'),
		notes: {
			'볼 것': '거친 단색으로 찍은 사진의 질감(도해는 따르지 않음).',
			'빌린 것': '거친 단색 사진 인쇄.',
			'두고 온 것': '청사진 도해.'
		}
	}
];
