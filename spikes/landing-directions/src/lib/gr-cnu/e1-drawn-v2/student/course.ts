import { BOARD } from '../content.js';
import { NOTICES } from '../../e1-drawn/content.js';

const midtermNotice = NOTICES.find(notice => notice.id === '2026-11-03-review')!;
export const midterm = {
	id: 'midterm-review-order',
	kind: '안내',
	title: midtermNotice.title,
	date: midtermNotice.date,
	body: ['조별로 건물의 현재 상태와 개선 방향을 소개합니다. 아래 순서에 맞춰 준비한 도면을 펼쳐 주세요.']
};

export const review = {
	id: 'final-review-order',
	due: '2026.12.28',
	presentation: '2026.12.30',
	order: [
		['1조', '다세대 주택', '왼쪽 도면대'],
		['2조', '작은도서관', '가운데 도면대'],
		['3조', '보건소', '오른쪽 도면대']
	]
};

export const activities = [
	{ id: 'drawing', title: '단면도 함께 읽기', date: '2026.12.23' },
	{ id: 'model', title: '모형 제작 워크숍', date: '2026.12.26' },
	{ id: 'walk', title: '겨울 골목 답사', date: '2027.01.09' }
];

/** Date of this semester snapshot. Keep the same activities open when the study is revisited. */
export const courseDate = '2026.12.20';

const comments: Record<string, string[]> = {
	[midterm.id]: ['도면을 붙일 때 쓸 집게는 저희 조가 가져갈게요.'],
	[review.id]: [
		'기존 단면과 고친 단면은 어떻게 배치하실 건가요?',
		'저희 조는 창턱 높이를 맞춰서 좌우로 나란히 놓았어요.',
		'저희는 바뀐 부분에만 색을 넣고, 두 도면에 같은 번호를 달았어요.',
		'번호를 맞춰 두면 멀리서도 알아보기 좋겠네요. 감사합니다!'
	],
	'thermal-camera-tip': [
		'촬영 위치는 어떻게 표시하세요?',
		'평면도에 점을 찍고 바라본 방향도 그려 뒀어요.',
		'같은 자리에서 일반 사진을 한 장 더 찍으면 나중에 위치를 찾기 쉽더라고요.',
		'열화상과 일반 사진을 같은 번호로 묶어 두면 되겠네요.',
		'창 유리에 맞은편 건물도 비치던데 다들 어떻게 하셨어요?',
		'저희는 옆으로 한 걸음 옮겨 다시 찍고, 위치에 따라 달라진 부분을 따로 표시했어요.',
		'오늘은 촬영 시각이랑 날씨도 같이 적어 볼게요.'
	],
	'model-materials': [
		'저는 얇은 미색 종이를 여러 겹 붙였어요.',
		'골판지 단면을 보이게 자르면 다른 재료와 구별하기 편해요.',
		'남은 골판지로 작은 견본부터 만들어 볼게요. 감사합니다!'
	],
	'energy-model-help': [
		'지금 바꾸려는 값은 유리만의 값인가요, 창틀을 포함한 값인가요?',
		'창틀까지 포함한 값이에요. 기존 창과 교체할 창을 비교하려고요.',
		'저는 창의 속성에서 연결된 창호 유형을 먼저 확인했어요.',
		'같은 유형을 쓰는 다른 창도 바뀔 수 있으니 복사본에서 비교해 보세요.',
		'유형을 따로 만들어 연결하니 원하는 창만 바뀌네요. 고맙습니다!'
	],
	'site-visit-photos': [
		'도면에서 보던 단열판 고정 위치가 두 번째 사진에서 잘 보이네요.',
		'창틀이 단열층과 만나는 부분을 그릴 때 참고할게요.'
	]
};

export const posts = [...BOARD, midterm].map(({ id, kind, date, title, body }) => ({
	id, kind, date, title,
	body: id === review.id
		? [body[0], '단면도와 입면도의 축척을 맞춘 뒤, 발표 자료를 한 파일로 정리해 주세요.']
		: id === 'site-visit-photos'
			? ['창틀과 단열층이 만나는 자리, 외벽에 단열판을 고정하는 모습을 함께 모았습니다.']
			: body,
	comments: comments[id] ?? []
})).sort((a, b) => b.date.localeCompare(a.date));
