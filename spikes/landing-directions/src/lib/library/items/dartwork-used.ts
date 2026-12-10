// Sites dartwork's studies and idea pages were built on (part of the hub's one list, index.ts):
// what each borrowed from the site, and what it left behind. The first four are the main reference
// or the one borrowed device the four first directions' notes name; the last four are the sites the
// first batch of landing ideas looked at. For those, which page looked at which site is on record,
// but what it borrowed was written down only in a line, so it is read again from the pages. Each has
// a scroll recording of the live site, kept out of git with the 참고 page's other media.
import type { RefMedia, SiteRef } from '../types.js';

/** A site's scroll recording (<slug>.mp4, 1280×800 like the page's stage) and its poster (<slug>.jpg). */
const clip = (slug: string): RefMedia => ({ dir: 'sites/dartwork/refs/media/used', clip: `${slug}.mp4`, poster: `${slug}.jpg` });

/** A site a study's notes name: as its main reference (`main`) or for one device (`borrow`). */
const noted = (section: 'main' | 'borrow', ...studies: string[]) => ({
	projects: ['dartwork'],
	set: 'used',
	section,
	usedIn: studies.map((s) => `dartwork/${s}`)
});

/** A site an idea page of the first batch looked at (the page by its slug). */
const looked = (...pages: string[]) => ({
	projects: ['dartwork'],
	set: 'used',
	section: 'ideas',
	usedIn: pages.map((p) => `dartwork/idea-${p}`)
});

export const items: SiteRef[] = [
	{
		kind: 'site',
		slug: 'linear',
		name: 'Linear',
		url: 'https://linear.app',
		source: 'dartwork-directions',
		tags: noted('main', 'quiet', 'quiet-v2'),
		media: clip('linear'),
		notes: {
			'볼 것': '왼쪽에 붙인 중간 굵기 제목과 곧은 왼쪽 여백선, 짙은 문장 뒤에 옅은 문장이 이어지는 큰 문단.',
			'빌린 것': '왼쪽 정렬의 중간 굵기 제목과 좁은 자간, 곧은 왼쪽 여백선, 상자 없이 여백과 1px 선으로 나눈 구역.',
			'두고 온 것': '어두운 바탕과 제품 화면 목업 구성.'
		},
		aside: 'dartwork 쪽은 밝은 바탕을 골라 Linear와 거리를 뒀습니다.'
	},
	{
		kind: 'site',
		slug: 'raycast',
		name: 'Raycast',
		url: 'https://www.raycast.com',
		source: 'dartwork-directions',
		tags: noted('main', 'object', 'object-v2'),
		media: clip('raycast'),
		notes: {
			'볼 것': '어두운 무대에서 붉은 빛줄기 하나가 첫 화면을 차지하고, 글은 짧은 제목과 한 문장뿐이다.',
			'빌린 것': '오브제 하나에 첫 화면을 다 주는 담대함과, 배경 없는 한 줄 머리줄.',
			'두고 온 것': '붉은 빛줄기와 키보드, 서체.'
		},
		aside: 'O1은 Resend와 함께 이 사이트의 첫 화면 문법을 주 참고로 삼았습니다.'
	},
	{
		kind: 'site',
		slug: 'resend',
		name: 'Resend',
		url: 'https://resend.com',
		source: 'dartwork-directions',
		tags: noted('main', 'object', 'object-v2'),
		media: clip('resend'),
		notes: {
			'볼 것': '검은 바탕 왼쪽에 세리프 제목, 오른쪽 여백에 큐브 오브제가 떠 있는 첫 화면.',
			'빌린 것': '오브제가 여백 속에 떠 있고 제목이 그 옆 빈 곳에 놓이는 구도.',
			'두고 온 것': '큐브와 봉투, 검은 바탕과 세리프 제목의 조합, 서체.'
		}
	},
	{
		kind: 'site',
		slug: 'stripe',
		name: 'Stripe',
		url: 'https://stripe.com',
		source: 'dartwork-directions',
		tags: noted('borrow', 'quiet', 'quiet-v2'),
		media: clip('stripe'),
		notes: {
			'볼 것': '짙은 문장 뒤에 옅은 문장이 같은 크기로 이어지는 큰 문단(첫 화면의 무지개 그라디언트는 따르지 않음).',
			'빌린 것': '짙은 문장과 옅은 문장을 큰 크기로 잇는 문단.',
			'두고 온 것': '무지개 그라디언트와 로고 줄.'
		}
	},
	// The first batch of landing ideas
	{
		kind: 'site',
		slug: 'newyorker',
		name: 'The New Yorker',
		url: 'https://www.newyorker.com',
		source: 'dartwork-ideas-1-refs',
		tags: looked('column'),
		media: clip('newyorker'),
		notes: {
			'볼 것': '개성 있는 제목 글자와 책 같은 세리프 본문, 작은 산세리프 조작부가 흰 종이와 검은 잉크 위에 놓이고, 붉은 표제와 파란 행동색이 조금씩 들어간다.',
			'빌린 것': '잡지 지면처럼 짠 두 단의 세리프 본문과, 작은 대문자 산세리프 라벨.',
			'두고 온 것': '붉은 표제색과 파란 행동색.'
		}
	},
	{
		kind: 'site',
		slug: 'artandcommerce',
		name: 'Art + Commerce',
		url: 'https://artandcommerce.com',
		source: 'dartwork-ideas-1-refs',
		tags: looked('column'),
		media: clip('artandcommerce'),
		notes: {
			'볼 것': '흰 벽 같은 지면에서 사진이 말을 맡고, 고운 세리프 제목과 아주 작은 굵은 그로테스크 라벨이 출판물의 크레딧처럼 놓인다.',
			'빌린 것': '색을 화면의 장치가 아니라 그림에 맡기는 흰 지면과, 세리프 글 곁의 아주 작은 그로테스크 라벨.'
		},
		aside: '비켜 흐르는 본문은 사진 대신 코드로 그린 무채색 물체를 지면에 세웠습니다.'
	},
	{
		kind: 'site',
		slug: 'miro',
		name: 'Miro',
		url: 'https://miro.com',
		source: 'dartwork-ideas-1-refs',
		tags: looked('board'),
		media: clip('miro'),
		notes: {
			'볼 것': '밝은 회색 작업 캔버스 위에 인터페이스 조각이 놓이고, 협업자를 나타내는 작은 파스텔 표시가 붙는다.',
			'빌린 것': '밝은 회색 작업 보드와, 이름표를 단 커서처럼 함께 일하는 사람을 보여 주는 표시.',
			'두고 온 것': '노란 메모지와 손글씨 같은 흔들림, 도구 막대와 아바타.'
		}
	},
	{
		kind: 'site',
		slug: 'tally',
		name: 'Tally',
		url: 'https://tally.so',
		source: 'dartwork-ideas-1-refs',
		tags: looked('brief'),
		media: clip('tally'),
		notes: {
			'볼 것': '흰 지면에서 종이에 쓰듯 쉬운 문서형 화면이 이어지고, 손으로 그린 캐릭터와 분홍 연필 표시가 곁들여진다.',
			'빌린 것': '입력 칸 없이 큰 글줄에 바로 써 나가는 입력과, 글 안에 끼어드는 낱말 토큰.',
			'두고 온 것': '손그림 캐릭터, 분홍 연필 표시, 파란 행동색.'
		},
		aside: '방문자의 문장은 토큰 자리에 그 분야의 작은 영상을 넣었습니다.'
	}
];
