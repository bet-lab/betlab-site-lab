// gr-cnu's references picked from Refero styles (part of the hub's one list, index.ts), one list for
// each part of the site: the first scene, the programme pages, notices and news, the activity feed.
// Their media are not stored: the folder is on Refero's own CDN, so the page streams the recording
// Refero made of the live site and its stills. Each says what to take from it and what to leave:
// only how it is built, how it paces and how it moves, never its marks, drawings or words.
// gr-cnu.ts gives the items their numbers.
import type { RefMedia, SiteRef } from '../types.js';

const cdn = 'https://images.refero.design/videos/';

/** Up to six of a site's stills, spread over all `n` it has. */
function spread(n: number, most = 6) {
	if (n <= most) return Array.from({ length: n }, (_, i) => i);
	return Array.from({ length: most }, (_, i) => Math.round((i * (n - 1)) / (most - 1)));
}

/** A Refero folder (under its CDN) holding keyframes/0.jpg … and, unless `still`, video.mp4. */
const refero = (folder: string, keyframes: number, still = false): RefMedia => ({
	dir: cdn + folder,
	clip: still ? undefined : 'video.mp4',
	poster: 'keyframes/0.jpg',
	stills: spread(keyframes).map((k) => ({ file: `keyframes/${k}.jpg` }))
});

type Picked = Omit<SiteRef, 'kind' | 'source' | 'tags' | 'media'> & { section?: string; folder: string; id: string; keyframes: number; still?: boolean };

const site = (set: string, p: Picked): SiteRef => {
	const { section, folder, id, keyframes, still, ...rest } = p;
	return {
		kind: 'site',
		source: 'gr-cnu-refero',
		tags: { projects: ['gr-cnu'], set, section },
		media: refero(folder, keyframes, still),
		refero: { id, keyframes },
		...rest
	};
};

/** The picked sites of one part, checked against the shape as they are written. */
const picked = (list: Picked[]) => list;

export const hero: SiteRef[] = picked([
	{
		slug: 'montfort',
		name: 'Montfort',
		url: 'https://mont-fort.com',
		section: 'film',
		folder: 'mont-fort.com/f09e4b99-ebea-47ab-a98d-2b5f8dd9421a',
		id: 'd419cb47-8ef7-44e7-8e18-0dfc60370380',
		keyframes: 10,
		notes: {
			'모습': '깊은 남색 무대에 렌더한 산이 서 있고, 스크롤하면 같은 세계 안에서 선으로 그린 저장 탱크와 점 격자 지형으로 카메라가 옮겨 갑니다.',
			'가져올 것': '장면이 끊기지 않는 한 편의 스크롤. 건물 외관에서 벽 단면, 설비로 카메라가 들어가는 흐름으로 옮길 수 있습니다.',
			'두고 올 것': '자간을 넓게 벌린 대문자와 작은 본문. 럭셔리 브랜드의 말투라 학생이 읽을 안내와 맞지 않습니다.'
		},
		palette: ['#ffffff', '#2d628c', '#81a0bb', '#a9bfd2']
	},
	{
		slug: 'societies',
		name: 'Artificial Societies',
		url: 'https://societies.ai',
		section: 'film',
		folder: 'societies.ai/47d8e3b1-ee0f-4b26-a89f-90bccd311196',
		id: '364f4e68-d5d9-417f-ba50-7ef1c916f243',
		keyframes: 5,
		notes: {
			'모습': '벽돌 건물의 입면 사진이 화면을 채우고, 그 위에 작은 흰 표식과 가는 선이 놓입니다. 아래로는 오래된 건물의 아케이드 영상이 이어집니다.',
			'가져올 것': '건물 사진 위에 얹는 작은 표식. 창, 외벽, 옥상처럼 고칠 자리를 짚는 주석으로 바꾸면 그림만으로 일이 읽힙니다.',
			'두고 올 것': '세리프 문장과 추상 그림 카드. 한글에서는 인상이 달라지고, 그림 카드는 일과 관계없는 장식이 됩니다.'
		},
		fonts: ['Martina Plantijn', 'Grotesk'],
		palette: ['#ffffff', '#1c1a16']
	},
	{
		slug: 'enode',
		name: 'Enode',
		url: 'https://enode.com',
		section: 'film',
		folder: 'enode.com/1c86ee82-cabe-4cde-9751-b7fa1ae0dd4b',
		id: '9a1ee6dd-c64d-4429-ae14-720577407c1b',
		keyframes: 3,
		notes: {
			'모습': '옅은 연두 바탕에 태양광 지붕을 얹은 집의 사진이 둥근 창으로 놓이고, 아래에는 충전량, 집의 분해도, 수요 곡선 카드가 이어집니다.',
			'가져올 것': '실제 집 사진 바로 아래에 그 집을 잰 값을 카드로 붙이는 순서. 사진이 감정을, 카드가 근거를 맡습니다.',
			'두고 올 것': '연두 브랜드 색과 가입 버튼, 고객 로고 띠 같은 제품 사이트의 문법.'
		},
		fonts: ['Enode Sans', 'Enode Mono'],
		palette: ['#f0fde8', '#252322', '#99e467', '#b0f87c']
	},
	{
		slug: 'alethia',
		name: 'Alethia',
		url: 'https://alethia.earth',
		section: 'film',
		folder: 'alethia.earth/ca311502-b411-4a64-a4c1-1e4329871b19',
		id: '6eba8495-98cb-42fa-a2ca-e0eb3e1b33c5',
		keyframes: 10,
		notes: {
			'모습': '어두운 숲빛 무대에 이끼 낀 바위가 떠 있고, 계측 틀이 그 위에 걸립니다. 스크롤하면 검은 무대에 기상 관측 장비가 선으로 드러납니다.',
			'가져올 것': '실물 한 조각을 떼어 무대에 띄우고 계측 틀을 씌우는 장면. 낡은 벽체나 창호 한 조각으로 바꿀 수 있습니다.',
			'두고 올 것': '어두운 초록에 형광 연두. 기후 스타트업이 두루 쓰는 색이라 사업단의 얼굴이 되지 못합니다.'
		},
		palette: ['#0f1f10', '#c6f19d', '#d5eebc']
	},
	{
		slug: 'co2-is',
		name: 'Aðgerðaáætlun í loftslagsmálum',
		url: 'https://co2.is',
		section: 'drawn',
		folder: 'co2.is/17e85bd4-6262-4086-b7b7-b72194f4d40f',
		id: 'ff036de5-4f3f-4509-86ab-21b6d73218cf',
		keyframes: 11,
		notes: {
			'모습': '흰 종이에 세리프 제목이 놓이고, 위성 지도를 한 가지 파랑의 점으로 바꾼 그림이 화면 폭을 채웁니다. 아래는 계획을 분류와 개수로 접은 색인입니다.',
			'가져올 것': '공공 프로그램이 그림 한 장을 한 색의 점으로 바꿔 기관의 얼굴을 만드는 법, 그리고 많은 항목을 분류와 개수로 접어 보이는 색인.',
			'두고 올 것': '지도라는 소재와 하늘색. 건물을 고치는 일은 지도가 아니라 건물로 보여야 합니다.'
		},
		fonts: ['GT Alpina', 'Abacaxi'],
		palette: ['#ffffff', '#181b22', '#4098ff', '#dff9ff', '#dbffe7']
	},
	{
		slug: 'zaro',
		name: 'Zaro',
		url: 'https://zaro.ai',
		section: 'drawn',
		folder: 'zaro.ai/fc163271-009e-49eb-91bd-c4794b52d597',
		id: 'b387f959-1e5a-47e8-b1d5-4459ba2dd9ee',
		keyframes: 8,
		notes: {
			'모습': '제도 종이 같은 바탕에 층층이 쌓인 판의 등각 분해도가 서 있고, 옆에는 치수 눈금이 붙습니다. 표식은 고정폭 글자입니다.',
			'가져올 것': '층이 벌어지는 등각 분해도. 건물 외피의 단열, 창호, 설비 층으로 그대로 옮겨지고, 스크롤로 한 층씩 벌릴 수 있습니다.',
			'두고 올 것': '보라 강조색과 제품 비교 카드.'
		},
		fonts: ['Saans', 'JetBrains Mono', 'Doto'],
		palette: ['#fafaf8', '#130d0b', '#201613', '#bdb4f8', '#a3d7de']
	},
	{
		slug: 'baseten',
		name: 'Baseten',
		url: 'https://baseten.co',
		section: 'drawn',
		folder: 'baseten.co/4fd9653a-3753-4df5-ba57-822432b3a71e',
		id: '6a3c0a8c-faf3-4366-8e96-5b16ffef09a4',
		keyframes: 9,
		notes: {
			'모습': '흰 바탕의 가는 격자선 위에 초록 한 색의 등각 도해가 놓이고, 구역마다 같은 격자선이 칸을 나눕니다.',
			'가져올 것': '가는 격자선으로 페이지 전체의 칸을 나누는 틀, 그리고 도해에만 쓰는 색 신호 하나.',
			'두고 올 것': '형광 초록과 분홍, 고객 로고의 벽.'
		},
		palette: ['#ffffff', '#000000', '#19e76e', '#ffa9fd']
	},
	{
		slug: 'follow-art',
		name: 'Follow.art',
		url: 'https://follow.art',
		section: 'type',
		folder: 'follow.art/a9637469-689a-493d-8845-d5993d9bc084',
		id: 'c6a2a67d-0b05-4124-8be2-b5fe5a40e88d',
		keyframes: 8,
		notes: {
			'모습': '주황 바탕을 꽉 채운 좁고 굵은 대문자가 첫 화면이고, 스크롤하면 구역마다 바탕색이 바뀌며 글자 사이로 사물이 지나갑니다.',
			'가져올 것': '사진 없이 활자와 색 면만으로 서는 첫 장면, 구역마다 바탕색이 바뀌는 리듬.',
			'두고 올 것': '좁은 영문 대문자. 한글에는 같은 꼴이 없어 굵은 한글 제목으로 다시 지어야 합니다.'
		},
		palette: ['#f4793a', '#000000', '#c5939d', '#8498ac', '#8e9487']
	},
	{
		slug: 'titan',
		name: 'Titan',
		url: 'https://titan.com',
		section: 'baseline',
		folder: 'titan.com/b4e1058b-2359-49c1-be6b-b2fb6298bc56',
		id: '8bcd5419-043c-41e6-8cc5-1ff8ffb98d9b',
		keyframes: 9,
		still: true,
		notes: {
			'모습': '사람이 일하는 장면의 사진이 첫 화면을 열고, 아래는 상아빛 종이에 먹색 글, 둥근 판과 알약 버튼이 이어집니다.',
			'기준선인 까닭': '지금 사이트의 색과 모양이 여기서 나왔습니다. 따뜻한 종이와 먹, 색은 사진에서만, 작은 알약.',
			'견줄 것': '새 후보가 이보다 첫 화면에서 더 많은 것을 말하는가, 건물을 고치는 일이 더 바로 읽히는가.'
		}
	}
]).map((p) => site('gr-hero', p));

export const course: SiteRef[] = picked([
	{
		slug: 'brilliant',
		name: 'Brilliant',
		url: 'https://brilliant.org',
		folder: 'brilliant.org/fd44ea04-581c-45ab-8120-5f423426e670',
		id: 'b36dc35b-59df-4a85-8927-9a46308575e0',
		keyframes: 8,
		notes: {
			'모습': '따뜻한 종이에 세리프 제목이 놓이고, 옆의 둥근 카드 안에서 도형 문제 하나가 움직입니다. 아래는 옅은 색 칸의 과정 카드와 단계 띠입니다.',
			'가져올 것': '과정을 목록이 아니라 해 보는 한 조각으로 먼저 보이는 것, 그리고 처음부터 끝까지의 단계를 한 줄의 띠로 놓는 것.',
			'두고 올 것': '앱 내려받기 배지와 평점. 소비자 앱의 문법입니다.'
		},
		palette: ['#ffffff', '#000000', '#29cc57', '#ffede0', '#e7eee2', '#f0f8fa']
	},
	{
		slug: 'ilovecreatives',
		name: 'ilovecreatives',
		url: 'https://ilovecreatives.com',
		folder: 'ilovecreatives.com/e8fd55d6-5cb4-4824-9c4d-02cf058c20b3',
		id: 'fe72e9d8-354c-47c4-aef7-52871eb32b26',
		keyframes: 9,
		notes: {
			'모습': '사진 위에 큰 세리프 이름이 걸리고, 아래로 사람, 공고, 강좌, 글이 가로로 넘기는 줄마다 하나씩 놓입니다.',
			'가져올 것': '과정과 사람과 소식이 한 페이지에서 가로 줄로 섞이는 구성. 과정 소개에서 활동 기록으로 자연스럽게 넘어갑니다.',
			'두고 올 것': '손글씨 장식과 이모지, 빽빽한 푸터.'
		}
	}
]).map((p) => site('gr-course', p));

export const news: SiteRef[] = picked([
	{
		slug: 'dezeen',
		name: 'Dezeen',
		url: 'https://dezeen.com',
		folder: 'dezeen.com/aebeb0ca-0612-458f-88ba-a382881d50f3',
		id: 'eecfeb5c-7e10-4fc1-9bc4-728d21c71334',
		keyframes: 14,
		notes: {
			'모습': '건축 사진이 주인공인 기사 격자입니다. 사진 밑에 작은 분류 꼬리표와 굵은 제목이 붙고, 큰 칸과 작은 칸이 섞입니다.',
			'가져올 것': '건물 사진이 이끄는 소식 격자와, 분류 꼬리표·제목만 두는 짧은 카드.',
			'두고 올 것': '광고 띠와 촘촘한 옆 열. 매체의 밀도라 사업단 소식의 양과 맞지 않습니다.'
		}
	},
	{
		slug: 'monocle',
		name: 'Monocle',
		url: 'https://monocle.com',
		folder: 'monocle.com/47c1791d-3815-4e74-a454-2e2d01329f09',
		id: '22fb269a-dcb5-4598-934a-d03775297171',
		keyframes: 12,
		notes: {
			'모습': '가는 규칙선과 작은 분류 표기로 짠 신문의 얼굴입니다. 분류 메뉴가 한 줄로 서고, 제목 목록이 선 사이에 놓입니다.',
			'가져올 것': '규칙선과 작은 분류 표기만으로 짠 목록의 밀도. 사진이 없는 행정 공지 목록에 그대로 쓸 수 있습니다.',
			'두고 올 것': '세리프 제호와 삽화 같은 신문 흉내.'
		}
	},
	{
		slug: 'v-a-c',
		name: 'V–A–C',
		url: 'https://v-a-c.org',
		folder: 'v-a-c.org/258a363e-327b-448b-a9b0-bd00ae44b4e5',
		id: 'f8a0de9f-438a-442f-b7d4-5e48e977be96',
		keyframes: 5,
		notes: {
			'모습': '문화 재단의 프로그램 색인입니다. 사진 칸마다 종류와 날짜 꼬리표가 위에 붙고, 같은 크기의 칸이 석 줄씩 쌓입니다.',
			'가져올 것': '행사와 소식을 종류·날짜 꼬리표가 붙은 사진 격자 하나로 놓고, 아래에서 더 불러오는 목록.',
			'두고 올 것': '화면 위를 가로지르는 선과 글자의 장치. 그 재단의 정체성입니다.'
		}
	}
]).map((p) => site('gr-news', p));

export const feed: SiteRef[] = picked([
	{
		slug: 'index-space',
		name: 'Index Space',
		url: 'https://index-space.org',
		folder: 'index-space.org/f1c9fd1e-88f2-4bad-9b7f-ce6e221ec3f7',
		id: 'e3d55ed8-ceb3-454f-a828-a40511512a30',
		keyframes: 7,
		notes: {
			'모습': '작업실에서 사람들이 일하는 사진이 열고, 아래로 행사 줄 목록, 노란 공지 띠, 이용자의 말이 한 페이지에 놓입니다.',
			'가져올 것': '꾸미지 않은 현장 사진과 행사 줄 목록, 한 색의 공지 띠가 함께 사는 온도. 운영자가 올리는 기록의 톤으로 맞습니다.',
			'두고 올 것': '가는 테두리 상자뿐인 작은 버튼. 휴대폰에서 누르기 어렵습니다.'
		},
		palette: ['#ffffff', '#000000', '#ffffa5', '#9ee6c4']
	}
]).map((p) => site('gr-feed', p));
