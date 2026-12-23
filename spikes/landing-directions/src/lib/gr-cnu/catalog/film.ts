// Elements of the gr-cnu study `film`: one locked shot of a building being repaired, scrolled as
// the page's time, and the site's sections told in the order of that repair.
// Positions were read from the served build (1440×900 and 390×844) on 2026-12-10. The film runs
// over the first five screens at both sizes; below it the phone layout stacks what the desktop sets
// side by side and does not pin the activities, so every later element carries its phone position.
// The repair and its sentences run together over the whole film; the board gives each its own
// stretch — the sentences where the first one fills, the repair from there on — so that each
// element's own stop falls inside its own cell.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	{
		study: 'film',
		n: 1,
		title: '낡은 건물과 여는 문장',
		what: '해 질 무렵의 낡은 4층 건물이 화면 오른쪽 3분의 2를 채우고, 왼쪽 하늘에 여는 문장이 선다. 머리줄은 띠 없이 그림 위에 놓이고, 아래 가장자리에는 과정의 다섯 분야가 한 줄로 서 있다. 움직임은 없다 — 스크롤을 기다린다.',
		role: 'hero',
		device: ['video', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 0.25],
		phoneAt: 0,
		phoneSpan: [0, 0.25]
	},
	{
		study: 'film',
		n: 2,
		title: '스크롤로 고쳐지는 건물',
		what: '같은 구도로 고정된 건물이 스크롤을 따라 고쳐진다 — 창이 칸칸이 바뀌고, 비계가 서고 외벽이 외단열로 덮이고, 옥상의 물탱크가 내려가고 태양광과 히트펌프가 놓이고, 저녁이 되어 창마다 불이 켜진다. 스크롤을 멈추면 그 순간에 멈추고, 거꾸로 올리면 되돌아간다.',
		role: 'figure',
		device: ['video'],
		topic: 'course',
		at: 2.05,
		span: [1.4, 4.75]
	},
	{
		study: 'film',
		n: 3,
		title: '하늘에 낱말씩 채워지는 문장',
		what: '공정마다 한 문장이 건물 옆 하늘에 흐리게 놓였다가, 그 공정이 진행되는 만큼 낱말씩 밝아진다. 아래 가장자리의 가는 선도 같은 속도로 채워지고, 지금 공정의 분야 이름이 불빛 색이 된다. 스크롤.',
		role: 'section',
		device: ['type', 'lines'],
		topic: 'course',
		at: 0.85,
		span: [0.25, 1.4]
	},
	{
		study: 'film',
		n: 4,
		title: '영상의 아래 띠에서 이어지는 분야 카드',
		what: '영상이 끝나 위로 밀려 올라가면, 아래 가장자리에 서 있던 다섯 분야 이름 밑으로 같은 다섯 칸의 사진 카드가 따라 올라온다 — 띠의 이름이 그대로 카드의 머리가 된다. 이름을 누르면 영상이 그 공정의 처음으로 돌아간다. 휴대폰에서는 사진과 글이 나란한 다섯 줄이다.',
		role: 'transition',
		device: ['photo', 'layout'],
		topic: 'course',
		at: 5.85,
		span: [5, 6.3],
		phoneAt: 6.45,
		phoneSpan: [6.1, 7.2]
	},
	{
		study: 'film',
		n: 5,
		title: '한 채를 고치는 순서의 세로선',
		what: '어두운 바탕 왼쪽에 과정의 제목과 소개, 오른쪽에 곧은 세로선 하나와 네 단계. 화면이 내려가는 만큼 선이 불빛 색으로 채워지고, 지나간 단계의 이름이 밝아진다. 스크롤.',
		role: 'section',
		device: ['lines', 'type'],
		topic: 'course',
		at: 6.45,
		span: [6.2, 6.9],
		phoneAt: 7.15,
		phoneSpan: [6.9, 7.6]
	},
	{
		study: 'film',
		n: 6,
		title: '불이 켜지는 사진 띠',
		what: '어두운 구획과 밝은 종이 사이에 영상 속 건물의 두 층을 가까이 자른 사진 띠가 화면 폭으로 놓인다. 띠가 화면 가운데로 올라오는 동안 해 질 녘의 창에 불이 켜진다. 스크롤.',
		role: 'transition',
		device: ['photo'],
		topic: 'general',
		at: 6.95,
		span: [6.5, 7.6],
		phoneAt: 7.7,
		phoneSpan: [7.3, 8.2]
	},
	{
		study: 'film',
		n: 7,
		title: '종이 위의 공지 줄 목록',
		what: '건물의 새 외벽 색인 밝은 종이 위에, 왼쪽에 제목과 한 줄, 오른쪽에 굵은 윗줄 아래 다섯 줄 — 분류 색 배지, 제목, 날짜. 배지 색 넷은 영상에서 뽑았다(불빛·하늘·지평선·벽). 머리줄이 여기서 종이 색으로 바뀐다.',
		role: 'list',
		device: ['layout', 'type'],
		topic: 'notice',
		at: 7.6,
		span: [7.5, 8.2],
		phoneAt: 8.3,
		phoneSpan: [8.2, 9]
	},
	{
		study: 'film',
		n: 8,
		title: '큰 기사 하나와 작은 줄 둘',
		what: '소식은 일곱 칸 너비의 사진 기사 하나와, 그 옆에 썸네일이 붙은 작은 기사 두 줄로 놓인다. 줄 전체가 누름 자리이고, 화살표 없이 제목의 밑줄로 링크임을 알린다.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'notice',
		at: 8.45,
		span: [8.2, 9.3],
		phoneAt: 9.3,
		phoneSpan: [9, 10.2]
	},
	{
		study: 'film',
		n: 9,
		title: '날짜를 따라 넘어가는 활동 사진',
		what: '화면이 고정되고, 스크롤이 일곱 활동을 날짜 순으로 넘긴다 — 왼쪽 세로선의 눈금이 불빛 색으로 차오르고, 오른쪽의 넓은 사진과 한 줄이 그 활동의 것으로 바뀐다. 줄을 누르면 그 활동으로 간다. 휴대폰에서는 고정하지 않고, 누른 줄 아래에 사진이 펼쳐진다.',
		role: 'list',
		device: ['photo', 'lines'],
		topic: 'feed',
		at: 10.4,
		span: [9.46, 11.14],
		phoneAt: 10.45,
		phoneSpan: [10.2, 10.9]
	},
	{
		study: 'film',
		n: 10,
		title: '불 켜진 건물의 엔드 카드',
		what: '영상의 마지막 장면 — 고친 건물에 불이 켜진 저녁 — 이 화면을 채우고, 왼쪽 하늘에 맺는 문장과 지원·문의 두 줄, 공지로 가는 버튼과 처음으로 돌아가는 링크가 선다. 그 아래 이름·소속·메뉴의 끝 줄.',
		role: 'closing',
		device: ['photo', 'type'],
		topic: 'general',
		at: 12.14,
		span: [11.6, 12.14],
		phoneAt: 11.4,
		phoneSpan: [10.9, 11.6]
	}
];
