// The family candidates of the GR talent programme's public site: directions for the whole site,
// each built on one leading reference and a few supporting ones (slugs of the hub's reference list,
// src/lib/library/items/gr-cnu-*.ts). They are listed in the order they are recommended, and that
// order is their number: the owner picks by it. A family says how each of the four parts of the site
// would look in it, why it fits, what may go wrong, and which medium its first scene stands on — a
// scene drawn in code (SVG · WebGL · type) needs no photograph, a generated one does.
// The record of how they were chosen: docs/gr-cnu/2026-12-10-gr-cnu-site-design.md.

export type Medium = 'code' | 'generated' | 'both';

export const mediumKo: Record<Medium, string> = {
	code: '코드 장면',
	generated: '생성 매체',
	both: '생성 매체 + 코드'
};

export type Family = {
	/** Its number: the order it is recommended in. */
	n: number;
	id: string;
	name: string;
	/** One line: what the site is like in this family. */
	line: string;
	medium: Medium;
	/** What the first scene is made of. */
	mediumNote: string;
	/** The leading reference and the supporting ones, by slug. */
	lead: string;
	support: string[];
	/** How each part of the site looks: 첫 장면 · 과정 소개 · 공지·뉴스 · 활동. */
	site: [string, string][];
	fits: string;
	risk: string;
};

export const families: Family[] = [
	{
		n: 1,
		id: 'section',
		name: '벽 속이 열리는 건물',
		line: '제도 종이 위에 건물 한 채가 서 있고, 스크롤하면 외피가 층층이 벌어져 단열·창호·설비가 드러난다. 그 층의 이름이 곧 교과의 이름이 된다.',
		medium: 'code',
		mediumNote: 'SVG·WebGL로 그린 등각 분해도. 사진이 한 장도 없이 선다.',
		lead: 'zaro',
		support: ['baseten', 'co2-is'],
		site: [
			['첫 장면', '건물 한 채의 등각 그림이 스크롤에 따라 층마다 벌어지고, 층마다 고치는 일의 이름이 붙는다.'],
			['과정 소개', '벌어진 층이 그대로 교과의 지도가 된다. 층을 누르면 그 층을 다루는 과목과 이수 순서가 열린다.'],
			['공지·뉴스', '가는 격자선이 칸을 나누는 줄 목록. 분류·제목·날짜만 두고, 소식에는 사진 칸 하나가 붙는다.'],
			['활동', '같은 격자선 위의 사진 격자. 사진마다 날짜와 한 줄 설명이 아래 칸에 놓인다.']
		],
		fits: '고치는 일이 무엇인지 그림만 보고 읽힌다. 벽 속은 사진으로 찍을 수 없어 그림이 사진보다 낫고, 첫 장면이 과정 소개로 끊기지 않고 이어진다. 실제 사진이 없는 지금도 온전히 선다.',
		risk: '그림의 솜씨가 전부다. 선이 거칠면 교재의 삽화로 보인다. 사람이 보이지 않아 차가울 수 있어, 활동 사진이 그 온도를 맡아야 한다.'
	},
	{
		n: 2,
		id: 'overlay',
		name: '사진 위에 그리는 에너지',
		line: '낡은 건물의 사진이 화면을 채우고, 그 위에 열이 새는 자리와 고칠 자리가 선과 색으로 그려진다. 고친 뒤에는 그 색이 걷힌다.',
		medium: 'both',
		mediumNote: '생성한 건물 사진·영상 위에 코드로 그리는 표식과 색.',
		lead: 'societies',
		support: ['enode', 'alethia'],
		site: [
			['첫 장면', '건물 입면 위에 창·외벽·옥상을 짚는 표식이 차례로 서고, 스크롤하면 새던 열의 색이 고친 자리부터 걷힌다.'],
			['과정 소개', '표식 하나가 과목 하나다. 건물 사진 옆에 그 자리를 다루는 과목과 학기가 카드로 붙는다.'],
			['공지·뉴스', '사진 아래 잰 값을 카드로 붙이는 순서 그대로, 소식은 대표 사진 + 꼬리표, 공지는 사진 없는 줄 목록.'],
			['활동', '현장 사진이 주인공인 격자. 일부 사진에는 같은 표식이 얹혀 무엇을 한 날인지 읽힌다.']
		],
		fits: '사진의 온도와 그림의 설명을 함께 가진다. 전과 후가 한 화면에서 보여 처음 온 사람에게 가장 빨리 읽히고, 표식이라는 한 가지 장치가 네 구역을 꿴다.',
		risk: '사진이 평범하면 표식도 장식이 된다. 생성한 건물이라 실제 사업 건물로 읽히지 않게 다뤄야 하고, 사진과 그림의 자리가 어긋나면 금세 조악해진다.'
	},
	{
		n: 3,
		id: 'magazine',
		name: '현장 매거진',
		line: '소식과 활동 사진이 첫 화면의 주인공이다. 큰 제목과 사진 격자가 잡지의 표지처럼 놓이고, 올릴수록 첫 화면이 달라진다.',
		medium: 'generated',
		mediumNote: '생성한 현장 사진. 와우는 큰 활자와 사진이 넘어가는 리듬이 맡는다.',
		lead: 'dezeen',
		support: ['monocle', 'v-a-c', 'index-space'],
		site: [
			['첫 장면', '이번 호의 표지처럼 큰 사진 한 장과 큰 제목, 그 아래 최근 소식과 활동이 크기가 다른 칸으로 놓인다.'],
			['과정 소개', '잡지의 특집 기사처럼 읽힌다. 긴 글 사이에 이수 표와 과목 카드가 끼어든다.'],
			['공지·뉴스', '소식은 사진이 이끄는 격자, 공지는 규칙선과 작은 분류 표기로 짠 줄 목록. 둘이 한 문법 안에 있다.'],
			['활동', '종류·날짜 꼬리표가 붙은 사진 격자. 아래로 계속 불러온다.']
		],
		fits: '이 사이트에 실제로 쌓이는 것은 공지와 소식과 활동이다. 그것이 뼈대가 되면 운영할수록 좋아지고, 네 구역이 한 문법으로 묶인다.',
		risk: '첫 장면의 놀라움이 셋 가운데 가장 약하다. 사진의 질에 전부 기대므로, 실제 사진이 모이기 전에는 빈약해 보인다.'
	},
	{
		n: 4,
		id: 'film',
		name: '고쳐지는 건물, 한 편의 영상',
		line: '낡은 건물 한 채가 스크롤을 따라 고쳐진다. 외관에서 벽 속으로, 설비로 카메라가 끊기지 않고 들어간다.',
		medium: 'generated',
		mediumNote: '생성 영상을 스크롤로 재생한다. 장면 사이가 이어지게 한 편으로 만든다.',
		lead: 'montfort',
		support: ['alethia', 'societies'],
		site: [
			['첫 장면', '해 질 무렵의 낡은 건물에서 시작해, 스크롤하면 창이 바뀌고 외벽이 덮이고 옥상에 설비가 놓인다.'],
			['과정 소개', '영상이 멈춘 자리마다 과목이 붙는다. 영상 아래로는 차분한 이수 표.'],
			['공지·뉴스', '영상의 색을 물려받은 어두운 머리 아래, 밝은 종이의 줄 목록.'],
			['활동', '영상의 한 장면처럼 넓게 자른 사진이 한 줄에 하나씩.']
		],
		fits: '첫 화면의 놀라움이 가장 크다. 고친다는 일이 시간의 흐름으로 보여 설명이 필요 없다.',
		risk: '영상의 연속성과 품질이 흔들리면 방향 전체가 무너진다. 휴대폰에서 무겁고, 첫 장면만 화려하고 속 페이지는 평범해지기 쉽다.'
	},
	{
		n: 5,
		id: 'poster',
		name: '활자 포스터',
		line: '큰 한글 제목과 색 면만으로 선다. 구역마다 바탕색이 바뀌고, 모집 포스터 같은 힘으로 학생을 부른다.',
		medium: 'code',
		mediumNote: '활자와 색 면, 약간의 선 그림. 사진이 한 장도 없이 선다.',
		lead: 'follow-art',
		support: ['co2-is'],
		site: [
			['첫 장면', '화면을 꽉 채운 굵은 제목이 스크롤에 따라 자리를 바꾸고, 글자 사이로 건물의 선 그림이 지나간다.'],
			['과정 소개', '학기마다 색 면 하나. 큰 숫자와 과목 이름이 포스터처럼 놓인다.'],
			['공지·뉴스', '색 면 위의 굵은 줄 목록. 분류가 색으로 갈린다.'],
			['활동', '색 테두리를 두른 사진 격자.']
		],
		fits: '학생이 주된 방문자다. 젊고 눈에 띄며, 사진이 없어도 힘이 있다.',
		risk: '한글의 굵은 제목으로 같은 힘을 내기 어렵다. 건물을 고치는 일이 그림으로 읽히지 않고, 유행을 타는 모양이라 빨리 낡는다.'
	}
];
