// Elements of the gr-cnu study `drawn-v2`, the revision of `drawn`: the same film and pictures, its words
// no longer split into design and engineering (each place: the problem, then one line on how it
// changes). The original's note follows.
// The original: a sheet of tracing paper taped to a studio window. The
// camera goes through the paper and walks the neighbourhood to five buildings; at each a sheet lays
// the problem's design answer and engineering answer in pencil over the photograph, and lifting it
// shows the same place after the work. The walk ends on the same view at dusk, which turns into the
// remodelled neighbourhood, and closes on the paper with the programme's line.
// Positions were read from the served build (1440×900 and 390×844) on 2026-12-11. The walk is pinned
// for the same 24.55 screens at both sizes, so its scenes share their positions; below it the phone
// stacks the about strip and the news, and those elements carry their phone positions.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	{
		study: 'drawn-v2',
		n: 1,
		title: '창에 붙인 트레이싱지',
		what: '새벽 남색 하늘의 설계실 창에 빈 트레이싱지 한 장이 테이프로 붙어 있고, 책상 위 주황 스탠드가 켜져 있다. 종이 위로 창밖 건물에 맞춘 연필선 다섯 묶음이 차례로 그어지고, 왼쪽 벽에 여는 제목이 선다.',
		role: 'hero',
		device: ['photo', 'lines', 'type'],
		topic: 'general',
		at: 0.3,
		span: [0, 1.5]
	},
	{
		study: 'drawn-v2',
		n: 2,
		title: '종이를 지나 창밖으로',
		what: '창이 커지며 트레이싱지가 화면을 채우고, 선이 그대로 따라온다. 종이와 유리가 걷히면 같은 자리의 맑은 창밖이 서고, 카메라가 동네 위를 날아 첫 건물 앞까지 간다.',
		role: 'transition',
		device: ['photo', 'video', 'lines'],
		topic: 'general',
		at: 1.8,
		span: [0.7, 3.3]
	},
	{
		study: 'drawn-v2',
		n: 3,
		title: '빌딩피직스 — 다세대 주택',
		what: '타일 벽의 다세대 앞에 멈춰 발코니 슬래브 끝의 얼룩을 짚는 문제 한 줄이 선다. 사진 위에 종이가 놓이고 단열 켜와 깊어진 창이 연필로 그어지며 바뀌는 모습 한 줄이 나온 뒤, 종이가 걷히면 외단열과 새 창의 같은 집이 선다.',
		role: 'figure',
		device: ['photo', 'lines', 'type'],
		topic: 'problem',
		at: 4.65,
		span: [3.3, 5.3]
	},
	{
		study: 'drawn-v2',
		n: 4,
		title: '건물 사이를 걷는 걸음',
		what: '고친 집에서 골목을 따라 옆 건물로 가 문과 계단을 올라 열람실에 닿는다. 다섯 건물 사이를 끊김 없이 잇는 걸음은 모두 같은 방식이다.',
		role: 'transition',
		device: ['video'],
		topic: 'general',
		at: 5.95,
		span: [5.3, 6.6]
	},
	{
		study: 'drawn-v2',
		n: 5,
		title: '건축 열환경 — 작은도서관 열람실',
		what: '낮은 겨울 볕이 커튼 사이로 책상에 눈부시게 드는 열람실. 종이 위에 볕의 각도와 바깥 루버, 창가 자리가 그어지고, 종이가 걷히면 세로 루버와 창가의 앉음 자리가 선다.',
		role: 'figure',
		device: ['photo', 'lines', 'type'],
		topic: 'problem',
		at: 7.95,
		span: [6.6, 8.6]
	},
	{
		study: 'drawn-v2',
		n: 6,
		title: '건축설비 — 보건소 뒷면',
		what: '실외기와 배관이 덮은 보건소 뒷벽. 종이 위에 환기의 길과 한데 모은 설비가 그어지고, 종이가 걷히면 창 옆 한 쌍의 환기 그릴과 바닥 가림막 뒤로 모은 설비가 선다.',
		role: 'figure',
		device: ['photo', 'lines', 'type'],
		topic: 'problem',
		at: 11.25,
		span: [9.9, 11.9]
	},
	{
		study: 'drawn-v2',
		n: 7,
		title: '재생에너지 시스템 — 경로당 옥상',
		what: '방수층이 벗겨진 빈 옥상과 파란 물탱크. 종이 위에 해의 길과 패널의 기울기, 녹화 자리가 그어지고, 종이가 걷히면 태양광 패널을 인 그늘막과 옥상 정원이 선다.',
		role: 'figure',
		device: ['photo', 'lines', 'type'],
		topic: 'problem',
		at: 14.35,
		span: [13.0, 15.0]
	},
	{
		study: 'drawn-v2',
		n: 8,
		title: '도시환경 — 은행나무 골목',
		what: '빗물이 고인 시멘트 골목과 볕을 그대로 받는 빈 담. 종이 위에 바람길과 빗물의 길, 녹색 벽이 그어지고, 종이가 걷히면 줄눈 포장과 담쟁이 벽, 나무 아래 둘러앉는 벤치가 선다.',
		role: 'figure',
		device: ['photo', 'lines', 'type'],
		topic: 'problem',
		at: 17.65,
		span: [16.3, 18.3]
	},
	{
		study: 'drawn-v2',
		n: 9,
		title: '해 질 녘 동네가 고쳐진 동네로',
		what: '은행나무 우듬지를 지나 높이 올라 물러나면 처음 창밖과 같은 구도의 해 질 녘 동네가 선다. 그 위에 여는 장면의 연필선이 밝은 회색으로 다시 그어지고, 화면이 왼쪽에서 오른쪽으로 부드럽게 쓸리며 같은 동네가 고친 뒤의 모습으로 바뀐다.',
		role: 'transition',
		device: ['photo', 'video', 'lines'],
		topic: 'general',
		at: 20.6,
		span: [19.6, 21.05]
	},
	{
		study: 'drawn-v2',
		n: 10,
		title: '같은 동네의 다음 모습',
		what: '같은 자리 · 같은 빛의 고친 뒤 동네. 밝은 외단열 마감과 새 창의 가운데 집, 지붕의 태양광과 옥상 녹화, 포장과 화단 · 어린나무가 들어선 계단길이 보이고, 왼쪽 위에 제목 세 줄과 무엇이 바뀌었는지의 두 줄이 선다.',
		role: 'figure',
		device: ['photo', 'type'],
		topic: 'general',
		at: 21.6,
		span: [21.05, 22.05]
	},
	{
		study: 'drawn-v2',
		n: 11,
		title: '종이 위의 모토',
		what: '같은 창의 트레이싱지가 다시 앞에 서고, 창 전체로 물러나면 해 질 녘 설계실이다. 종이 너머로 고쳐진 동네의 창마다 불이 켜졌고, 종이 위에 사람을 기른다는 한 줄과 모토 세 줄, 워드마크와 소속 줄이 놓인다.',
		role: 'closing',
		device: ['photo', 'lines', 'type'],
		topic: 'general',
		at: 24.1,
		span: [22.05, 24.55]
	},
	{
		study: 'drawn-v2',
		n: 12,
		title: '사업단 소개와 다섯 건물',
		what: '같은 남색 바탕에 짧은 소개 한 문단과 교육과정으로 가는 문 하나. 그 아래 걸음이 멈췄던 다섯 건물이 작은 세로 사진으로 나란하고, 하나를 누르면 그 장면으로 돌아간다. 휴대폰에서는 사진 띠가 옆으로 넘어간다.',
		role: 'section',
		device: ['photo', 'layout'],
		topic: 'course',
		at: 25.55,
		span: [24.55, 26.53],
		phoneAt: 25.55,
		phoneSpan: [24.55, 26.44]
	},
	{
		study: 'drawn-v2',
		n: 13,
		title: '종이색 바탕의 소식',
		what: '바탕이 트레이싱지의 종이색으로 바뀌고, 왼쪽에 사진 있는 이야기 두 편, 오른쪽에 공지 세 건이 갈래 · 제목 · 날짜의 줄로 놓인다. 줄 사이는 연필 회색 머리카락선이다.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'notice',
		at: 26.53,
		span: [26.53, 26.95],
		phoneAt: 26.44,
		phoneSpan: [26.44, 27.29]
	},
	{
		study: 'drawn-v2',
		n: 14,
		title: '사이트맵 발치',
		what: '종이 바탕 위 가는 줄 아래에 사업단 이름과 전남대학교 건축학부, 갈래별 사이트맵이 놓인다.',
		role: 'nav',
		device: ['layout'],
		topic: 'general',
		at: 26.95,
		span: [26.92, 26.95],
		phoneAt: 27.29,
		phoneSpan: [27.21, 27.29]
	}
];
