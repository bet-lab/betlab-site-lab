// Elements of the gr-cnu study `magazine` (family 3, the field magazine): a building built of
// square pieces cut from the activity photographs, taken apart by the scroll and set down as the
// news and the records, and built again, mended, at the end.
// Positions were read from the served build (1440×900 and 390×844) on 2026-12-10, in screens of
// scroll. The phone page is longer (the course article stacks), so every element carries its own
// phone position.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	{
		study: 'magazine',
		n: 1,
		title: '기록 사진 조각으로 쌓은 건물',
		what: '기록 사진에서 자른 정사각 조각 54개가 땅줄 위에 3층 건물의 입면을 이룬다(휴대폰은 4층). 조각이 벽이고, 어두운 칸은 낡은 창과 출입구, 분홍 칸은 새로 바꾼 창과 옥상 패널이다. 열릴 때 벽이 층마다 올라오고 창이 위층부터 하나씩 분홍으로 바뀐다. 왼쪽에 명조 제목, 오른쪽에 한 줄과 버튼 둘. 조각에 포인터를 올리면 제 색이 돌아오고 땅줄 아래에 그 기록의 이름이 뜬다.',
		role: 'hero',
		device: ['photo', 'type', 'layout'],
		topic: 'general',
		at: 0,
		span: [0, 0.02],
		phoneAt: 0,
		phoneSpan: [0, 0.02]
	},
	{
		study: 'magazine',
		n: 2,
		title: '건물이 풀려 낱장으로 흩어지기',
		what: '스크롤하면 글과 땅줄이 걷히고 조각이 아래층부터 벽에서 풀려 페이지 폭의 성긴 장으로 퍼진다. 첫 장면이 붙들려 있는 동안 일어나고, 그 뒤로는 조각마다 다른 빠르기로 화면에 머물다 아래에서 올라오는 소식 면에 덮인다. 스크롤 위치에 묶여 있어 되감으면 건물로 돌아간다.',
		role: 'transition',
		device: ['photo'],
		topic: 'general',
		at: 0.45,
		span: [0.02, 1.4],
		phoneAt: 0.3,
		phoneSpan: [0.02, 1.2]
	},
	{
		study: 'magazine',
		n: 3,
		title: '조각이 제 기사 사진으로 내려앉기',
		what: '소식 사진에서 자른 조각 다섯은 흩어진 장에서 앞으로 나와 제 기사의 사진 틀로 날아간다. 틀은 가는 테두리로 먼저 보이고, 조각이 다가가며 커지고 회색에서 제 색으로 바뀌어 틀을 채우면 그 아래 기사 글이 드러난다. 휴대폰에서는 첫 기사 하나만 날아가고 나머지 사진은 제자리로 내려앉는다. 스크롤.',
		role: 'transition',
		device: ['photo', 'layout'],
		topic: 'notice',
		at: 1,
		span: [0.08, 1.4],
		phoneAt: 0.7,
		phoneSpan: [0.08, 0.8]
	},
	{
		study: 'magazine',
		n: 4,
		title: '흰 띠 머리줄과 휴대폰 메뉴',
		what: '화면 위에 고정된 흰 머리줄 — 왼쪽에 명조 글자 이름과 소속, 오른쪽에 과정 소개 · 공지 · 소식 · 활동과 분홍으로 채운 지원 안내. 스크롤하면 아래에 가는 선이 생긴다. 좁은 화면에서는 「메뉴」 글자 버튼이 화면 전체 목록을 열고, Esc · 다시 누르기 · 화면 넓히기로 닫힌다.',
		role: 'nav',
		device: ['type', 'layout'],
		topic: 'general',
		at: 1.6,
		phoneAt: 1.4
	},
	{
		study: 'magazine',
		n: 5,
		title: '큰 기사 하나와 작은 넷',
		what: '소식은 사진 기사다. 왼쪽 일곱 칸에 큰 기사 하나, 오른쪽에 작은 기사 넷이 두 줄로 서고, 그 아래 여섯째 기사는 글이 왼쪽 · 사진이 오른쪽으로 엇갈린다. 기사마다 분류 · 날짜 · 명조 제목 · 한두 문장. 여섯째 사진은 회색으로 내려앉아 제 색을 띤다.',
		role: 'list',
		device: ['photo', 'type', 'layout'],
		topic: 'notice',
		at: 1.55,
		span: [1.1, 2.9],
		phoneAt: 1.3,
		phoneSpan: [0.8, 2.8]
	},
	{
		study: 'magazine',
		n: 6,
		title: '한 줄에 선 활동 기록',
		what: '활동 기록 스무 장이 다섯 칸 줄로 놓인다(휴대폰 두 칸, 처음 열 장 뒤에 「기록 더 보기」). 사진은 제 비율 그대로이고 줄마다 아랫변이 한 선에 맞아 높이가 다른 건물이 늘어선 것처럼 보인다. 선 아래에는 늘 분류 · 날짜 · 한두 문장. 사진은 위에서 내려앉으며 회색에서 제 색으로 바뀌고, 누르면 그 기록이 크게 열린다. 첫 장면의 조각을 눌러 온 기록은 분홍 테두리로 표시된다.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'feed',
		at: 3.2,
		span: [2.6, 5.3],
		phoneAt: 3.05,
		phoneSpan: [2.5, 5.2]
	},
	{
		study: 'magazine',
		n: 7,
		title: '과정 소개 특집 기사와 건물 범례',
		what: '과정 소개는 잡지의 특집 기사다. 세 줄 명조 제목과 머리글, 고치는 중인 건물의 넓은 사진 뒤로 진단 · 외피 · 설비 · 재생에너지 · 검증 다섯 단락이 이어진다. 왼쪽에 붙어 따라오는 작은 건물 그림은 첫 장면과 같은 입면을 납작한 네모로 그린 것으로, 읽고 있는 단락이 다루는 자리가 분홍으로 바뀌고 이미 지나온 자리는 옅게 남는다. 좁은 화면에서는 단락마다 그 그림이 작게 붙는다.',
		role: 'section',
		device: ['type', 'photo', 'layout'],
		topic: 'course',
		at: 7,
		span: [5.1, 9.5],
		phoneAt: 6.4,
		phoneSpan: [4.9, 11.2]
	},
	{
		study: 'magazine',
		n: 8,
		title: '기사를 가르는 다섯 묶음 표',
		what: '셋째 단락 뒤에 굵은 먹선과 함께 표가 끼어든다 — 묶음 · 건물의 어디 · 손에 쥐는 것 · 남는 것. 줄 머리마다 그 묶음이 다루는 자리를 칠한 작은 건물 그림이 붙는다. 휴대폰에서는 줄마다 항목 이름이 붙은 짧은 목록으로 바뀐다.',
		role: 'figure',
		device: ['layout', 'type'],
		topic: 'course',
		at: 7.85,
		phoneAt: 8.6
	},
	{
		study: 'magazine',
		n: 9,
		title: '상태 표지가 앞에 선 공지 줄',
		what: '공지는 사진 없는 행정 안내다. 왼쪽에 제목과 한 줄, 오른쪽에 줄 목록 — 줄마다 상태 표지(접수 중은 분홍 채움, 예정 · 안내는 테두리, 마감은 회색), 분류, 명조 제목, 날짜, 펼침 표시. 줄을 누르면 본문이 펼쳐진다. 페이지의 「지원 안내」는 모두 첫 줄로 가고, 닿으면 그 줄이 열린다.',
		role: 'list',
		device: ['type', 'layout'],
		topic: 'notice',
		at: 9.55,
		span: [9.4, 9.7],
		phoneAt: 11.35,
		phoneSpan: [11.2, 11.9]
	},
	{
		study: 'magazine',
		n: 10,
		title: '다 고쳐진 건물과 끝 줄',
		what: '끝에서 같은 건물이 다시 선다. 이번에는 조각이 제 색이고 창 열 개가 모두 분홍, 옥상에 패널 둘이 올라가 있다. 화면에 들어오면 벽이 층마다 올라오고 창이 차례로 바뀐다. 왼쪽에 닫는 문장과 지원 안내 버튼, 건물이 선 굵은 먹선 아래에 이름 · 소속 · 메뉴가 한 줄.',
		role: 'closing',
		device: ['photo', 'type', 'layout'],
		topic: 'general',
		at: 9.94,
		span: [9.7, 9.94],
		phoneAt: 12.34,
		phoneSpan: [11.9, 12.34]
	}
];
