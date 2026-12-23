// Elements of the gr-cnu study `section`: one drawn building that opens into its layers, and the
// table, the contact sheet and the closing block that follow in the same line.
// Positions were read from the served build (1440×900 and 390×844) on 2026-12-10.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	{
		study: 'section',
		n: 1,
		title: '스스로 반쯤 열리는 낡은 건물',
		what: '회백색 바탕에 먹선으로 그린 3층 벽돌 건물의 등각도가 오른쪽에 서고, 왼쪽에 제목과 행동 둘이 놓인다. 도착하면 새 외피의 층들이 정면·측면·지붕 쪽으로 2초 동안 반쯤 벌어진다. 저절로.',
		role: 'hero',
		device: ['lines', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 0.08],
		phoneAt: 0
	},
	{
		study: 'section',
		n: 2,
		title: '스크롤로 마저 벌어지는 분해도',
		what: '차양·외장 마감·투습방수층·창·노란 외단열·기밀층이 바깥 층부터 조금씩 늦게 떠나 정면 앞으로, 측면 옆으로, 지붕 위로 끝까지 벌어지고 카메라가 물러난다. 제목 글이 걷히고 과정 소개의 목록이 들어온다. 스크롤.',
		role: 'transition',
		device: ['lines'],
		topic: 'general',
		at: 0.7,
		span: [0.08, 1.3],
		phoneAt: 0.7
	},
	{
		study: 'section',
		n: 3,
		title: '과정의 지도 — 여섯 묶음과 층',
		what: '고정된 무대에서 진단·외피·창호·설비·재생에너지·검증 여섯 묶음이 차례로 지나간다. 묶음마다 카메라가 그 층으로 다가가고 그 층만 제 색으로 남으며 나머지는 종이색으로 물러나고, 층 곁에 이름이 붙는다. 목록의 묶음을 누르면 그 자리로 간다. 스크롤과 누름.',
		role: 'figure',
		device: ['lines', 'type', 'layout'],
		topic: 'course',
		at: 2.75,
		span: [1.7, 5.9],
		phoneAt: 2.75
	},
	{
		study: 'section',
		n: 4,
		title: '풀리는 창 하나',
		what: '가운데 층의 창 하나로 카메라가 바짝 다가가고, 그 창이 안쪽 틀·노란 열교 차단재·바깥 틀·유리 세 겹·단열 간봉 둘·바깥 차양의 아홉 부품으로 앞쪽으로 풀린다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'course',
		at: 3.45,
		span: [3.1, 3.8],
		phoneAt: 3.45
	},
	{
		study: 'section',
		n: 5,
		title: '들린 지붕 아래의 설비',
		what: '지붕 묶음이 한 덩어리로 높이 들리고, 열린 맨 위층에서 열회수 환기장치와 급기 덕트, 지붕 위의 히트펌프가 제 색으로 남는다. 다음 묶음에서는 지붕의 태양광 패널로 카메라가 올라간다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'course',
		at: 4.15,
		span: [3.8, 5.2],
		phoneAt: 4.15
	},
	{
		study: 'section',
		n: 6,
		title: '다시 맞춰진 고친 건물',
		what: '검증 묶음에서 벌어졌던 층이 모두 제자리로 돌아와 새 외장과 차양, 지붕의 태양광을 갖춘 고친 건물 한 채가 되고, 그대로 무대가 풀린다. 스크롤.',
		role: 'transition',
		device: ['lines'],
		topic: 'course',
		at: 5.55,
		span: [5.2, 6.3],
		phoneAt: 5.55
	},
	{
		study: 'section',
		n: 7,
		title: '공지 표와 출입구 상세',
		what: '굵은 위선 하나 아래 분류·제목·날짜 세 칸의 표가 가는 줄로 이어지고, 왼쪽에는 제목과 같은 건물의 출입구 부분 상세가 표를 따라 머문다. 휴대폰에서는 분류와 날짜가 한 줄, 제목이 그 아래로 접힌다. 움직임 없음.',
		role: 'list',
		device: ['type', 'lines', 'layout'],
		topic: 'notice',
		at: 7.3,
		span: [6.9, 7.7],
		phoneAt: 7.3,
		phoneSpan: [6.9, 7.9]
	},
	{
		study: 'section',
		n: 8,
		title: '소식 표와 사진 칸',
		what: '공지와 같은 표에 줄마다 사진 칸 하나와 발췌 한 줄이 붙는다. 왼쪽에는 고친 창의 부분 상세가 머문다. 움직임 없음.',
		role: 'list',
		device: ['type', 'photo', 'lines'],
		topic: 'feed',
		at: 8.1,
		span: [7.7, 9],
		phoneAt: 8.31,
		phoneSpan: [7.9, 10.1]
	},
	{
		study: 'section',
		n: 9,
		title: '활동 밀착 인화지',
		what: '먹색 띠 위에 사진 열 장이 세 줄로, 줄마다 같은 높이·제 비율로 빈틈없이 놓이고 사진 아래에 한 줄과 달이 붙는다. 머리 옆에 옥상 태양광의 부분 상세가 선다. 휴대폰에서는 두 장씩 줄을 채운다. 움직임 없음.',
		role: 'section',
		device: ['photo', 'layout'],
		topic: 'feed',
		at: 9.43,
		span: [9, 10.7],
		phoneAt: 10.49,
		phoneSpan: [10.1, 11.5]
	},
	{
		study: 'section',
		n: 10,
		title: '지원 안내와 땅 위의 고친 건물',
		what: '왼쪽에 맺는 문장과 행동 둘, 오른쪽에 고친 건물 전체가 땅 선 위에 서고, 그 아래 굵은 위선의 끝 줄이 쪽을 닫는다. 움직임 없음.',
		role: 'closing',
		device: ['type', 'lines'],
		topic: 'general',
		at: 11.21,
		span: [10.7, 11.21],
		phoneAt: 11.84,
		phoneSpan: [11.5, 11.84]
	}
];
