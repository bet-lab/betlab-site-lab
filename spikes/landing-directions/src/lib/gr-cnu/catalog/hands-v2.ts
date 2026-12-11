// Elements of the gr-cnu study `hands-v2`, the revision of `hands`: the same film and pictures, its words
// no longer split into design and engineering (each place: the problem, then one line on how it
// changes). The original's note follows.
// The original: a film of hard cuts pinned under the scroll. After an old
// neighbourhood seen from a roof, five places — a health centre's wall, a library's reading room, a
// senior centre's room, a community centre's roof, a side street — each come three times: as they
// are, as design answers them, as engineering answers them. The cut falls where the two pictures share
// a shape in the same place of the screen. The end comes in three beats: after the problems, the
// changed future (the health centre renovated at dusk, then the neighbourhood of the first roof seen
// again from that roof, renewed), then the people (the camera rises into the sky where the programme's
// name and its motto stand).
// Positions were read from the served build (1440×900 and 390×844) on 2026-12-11. The film is pinned
// for the same 21.4 screens at both sizes, so its elements share their positions; each place's `at`
// stands in its engineering cut, where the record shows all three rows. Below the film the phone
// stacks longer, and those elements carry their phone positions. On a screen held upright (aspect
// 1:1 or narrower, also on a desktop window) the picture is a box and the words stand under it.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	{
		study: 'hands-v2',
		n: 1,
		title: '옥상에서 내려다본 오래된 동네',
		what: '흐린 날 옥상에서 내려다본 낮은 동네(도장 콘크리트·타일·벽돌이 섞인 지붕들)가 화면을 채우고, 왼쪽 아래에 여는 문장 두 줄과 짧은 설명이 선다. 스크롤하면 카메라가 동네 위를 천천히 지나며 글이 걷힌다.',
		role: 'hero',
		device: ['video', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 1.35]
	},
	{
		study: 'hands-v2',
		n: 2,
		title: '보건소의 외벽 — 단열과 기밀한 창',
		what: '얼룩진 콘크리트 외벽의 낡은 창이, 같은 자리의 두꺼운 단열 벽과 깊은 창틀로, 다시 단열층 안으로 내어 다는 창의 기밀 테이프 작업으로 같은 창 자리에서 끊겨 이어진다. 왼쪽 아래 종이 판에 문제 한 줄이 서고, 둘째 컷부터 바뀌는 모습 한 줄이 더해지며 앞 줄은 흐려진다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 3.65,
		phoneAt: 3.65,
		span: [1.35, 4.55]
	},
	{
		study: 'hands-v2',
		n: 3,
		title: '도서관 열람실 — 서향 볕과 루버, 흑구온도계',
		what: '서향 볕에 달궈진 빈 창가 책상이, 창밖 세로 루버로 볕이 빗살로 나뉘어 드는 열람실로, 다시 앉은 높이에 흑구온도계와 온습도·기류 감지기를 단 삼각대로 이어진다. 세 컷은 같은 창과 책상 자리에서 끊긴다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 6.85,
		phoneAt: 6.85,
		span: [4.55, 7.75]
	},
	{
		study: 'hands-v2',
		n: 4,
		title: '경로당 온돌방 — 나무 살 천장 속의 덕트',
		what: '김 서린 창과 얼룩진 천장의 온돌방이, 나무 살 천장에 디퓨저를 한 줄로 숨긴 방으로, 다시 그 나무 살 사이로 올려다본 단열 덕트로 이어진다. 창 자리와 살의 사선이 컷을 잇는다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 10.05,
		phoneAt: 10.05,
		span: [7.75, 10.95]
	},
	{
		study: 'hands-v2',
		n: 5,
		title: '복지관 옥상 — 풀 마당과 태양광 퍼걸러',
		what: '바로 위에서 내려다본 방수 칠이 벗겨진 빈 옥상이, 같은 높이의 풀 마당과 태양광 퍼걸러로, 다시 퍼걸러 아래에서 올려다본 모듈 뒷면과 가대·배선으로 이어진다. 옥상 윤곽과 모듈 격자가 컷을 잇는다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 13.25,
		phoneAt: 13.25,
		span: [10.95, 14.15]
	},
	{
		study: 'hands-v2',
		n: 6,
		title: '오래된 골목 — 가로수와 빗물정원',
		what: '그늘 없는 아스팔트 골목이, 같은 자리에서 가로수와 빗물정원을 들인 블록 포장 골목으로, 다시 비 오는 날 낮은 눈높이의 빗물정원과 연석으로 이어진다. 길의 소실점과 연석 선이 컷을 잇는다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 16.45,
		phoneAt: 16.45,
		span: [14.15, 17.35]
	},
	{
		study: 'hands-v2',
		n: 7,
		title: '고친 동네 — 보건소에서 처음의 옥상까지',
		what: '해 질 녘 고친 2층 보건소를 길 건너 정면에서 보다 카메라가 물러나면 태양광 퍼걸러와 어린 나무, 이웃 건물이 들어온다. 이어서 처음 장면과 같은 옥상에서 본 같은 동네가 풀 덮인 지붕·태양광·나무가 선 골목·불 켜진 창으로 바뀌어 있고, 하늘 쪽에 바뀐 동네를 말하는 두 줄과 짧은 설명이 선다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'general',
		at: 19.2,
		phoneAt: 19.2,
		span: [17.35, 20.4]
	},
	{
		study: 'hands-v2',
		n: 8,
		title: '하늘로 오르는 카메라와 사업단 이름',
		what: '카메라가 그 옥상에서 천천히 들려 지붕들이 아래로 물러나고, 넓어진 해 질 녘 하늘 가운데에 이 내일을 만들 사람을 기른다는 두 줄, 모토, 사업단 이름과 전남대학교 건축학부가 놓인다. 휴대폰에서는 사진 아래 바닥에 같은 글이 선다.',
		role: 'closing',
		device: ['video', 'type'],
		topic: 'general',
		at: 20.9,
		phoneAt: 20.9,
		span: [20.4, 21.4]
	},
	{
		study: 'hands-v2',
		n: 9,
		title: '사업단 소개와 다섯 자리의 고친 컷',
		what: '같은 짙은 바탕에 짧은 소개 한 문단과 교육과정으로 가는 문 하나. 그 아래 다섯 자리의 고친 컷이 작은 세로 사진으로 나란하고, 하나를 누르면 그 자리의 첫 컷으로 돌아간다. 휴대폰에서는 사진 띠가 옆으로 넘어간다.',
		role: 'section',
		device: ['photo', 'layout'],
		topic: 'course',
		at: 22.4,
		span: [21.4, 23.37],
		phoneAt: 22.4,
		phoneSpan: [21.4, 23.27]
	},
	{
		study: 'hands-v2',
		n: 10,
		title: '한 칼럼의 소식과 사이트맵 발치',
		what: '밝은 종이 바탕에 한 칼럼으로, 사진 있는 이야기 두 편이 사진·제목·요약·날짜의 줄로 놓이고, 그 아래 공지 세 건이 갈래·제목·날짜의 줄로 이어진다. 끝에 뉴스와 공지 전체 보기, 그 아래 머리줄과 같은 폭의 사이트맵 발치.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'notice',
		at: 23.37,
		span: [23.37, 23.85],
		phoneAt: 23.27,
		phoneSpan: [23.27, 24.43]
	}
];
