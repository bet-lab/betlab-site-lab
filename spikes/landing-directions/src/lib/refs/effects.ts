// Effect references for the next PoC round: what each third-party site does when you scroll,
// and where the same KIND of effect could serve betlab. The clips are private screen recordings
// kept out of git (static/refs/media/); only names, links and notes live here.

export type Effect = {
	id: string;
	n: number;
	group: 'stage' | 'section';
	title: string;
	what: string;
	use: string;
	site: string;
	url: string;
};

export const effects: Effect[] = [
	{
		id: 'atlasmotion',
		n: 1,
		group: 'stage',
		title: '고정된 무대에서 카메라가 물러난다',
		what: '화면은 그대로 있고, 스크롤하면 손 안의 부품에서 구름을 지나 산맥까지 장면의 규모가 커진다. 글은 그 위에서 바뀐다.',
		use: '방 하나에서 건물, 도시로 물러나는 여정.',
		site: 'Atlas Motion',
		url: 'https://atlasmotion.com'
	},
	{
		id: 'igloo',
		n: 2,
		group: 'stage',
		title: '스크롤로 3D 세계를 통과한다',
		what: '페이지가 내려가지 않는다. 스크롤이 카메라를 움직여 3D 장면 안을 지나간다.',
		use: '미니어처 도시 안으로 들어가 건물과 설비 사이를 지나는 장면.',
		site: 'Igloo Inc',
		url: 'https://www.igloo.inc'
	},
	{
		id: 'until',
		n: 3,
		group: 'stage',
		title: '점으로 열리고, 확대하면 다른 것이 된다',
		what: '사진이 수만 개의 점으로 그려진다. 스크롤하면 점 속으로 들어가고, 점들이 전혀 다른 장면으로 다시 모인다.',
		use: '도시의 모습이 데이터 점으로 풀렸다가 분포나 네트워크로 다시 모이는 전환.',
		site: 'Until Labs',
		url: 'https://untillabs.com'
	},
	{
		id: 'gradientlabs',
		n: 4,
		group: 'stage',
		title: '아이소메트릭 미니어처 세계',
		what: '작은 건물과 사람이 있는 축소 모형 같은 세계. 곳곳에 말풍선 라벨이 붙어 무슨 일이 일어나는지 알려 준다.',
		use: '한 도시를 네 가지 렌즈로 다시 보는 무대가 되는 도시.',
		site: 'Gradient Labs',
		url: 'https://gradient-labs.ai'
	},
	{
		id: 'baseten',
		n: 5,
		group: 'section',
		title: '블록 세계와, 스크롤에 켜지는 문장',
		what: '아이소메트릭 블록 장면 뒤로 큰 문장이 나오고, 스크롤에 맞춰 단어가 차례로 진해진다.',
		use: '연구 주제를 소개하는 문장을 읽는 속도에 맞춰 드러내기.',
		site: 'Baseten',
		url: 'https://www.baseten.co'
	},
	{
		id: 'marble',
		n: 6,
		group: 'section',
		title: '페이지를 따라 그려지는 선',
		what: '굵은 선 하나가 스크롤을 따라 그려지며 구역과 구역을 잇는다. 선 위의 점이 지금 위치를 알려 준다.',
		use: '연구 주제 넷을 하나의 흐름(에너지가 지나가는 길)으로 잇기.',
		site: 'Marble',
		url: 'https://withmarble.com'
	},
	{
		id: 't1energy',
		n: 7,
		group: 'section',
		title: '전면 영상이 둥근 카드로 접힌다',
		what: '첫 화면을 가득 채운 영상이 스크롤하면 모서리가 둥근 카드로 줄어들고, 아래에서 흰 구역이 올라온다.',
		use: '첫 장면에서 본문으로 넘어가는 전환.',
		site: 'T1 Energy',
		url: 'https://t1energy.com'
	},
	{
		id: 'cantor8',
		n: 8,
		group: 'section',
		title: '픽셀 블록으로 구역이 바뀐다',
		what: '파란 구역이 네모 블록 단위로 부서지며 검은 구역으로 넘어간다. 그 뒤에 청사진 같은 선 도해가 이어진다.',
		use: '밝은 구역과 어두운 구역 사이의 전환, 설비 도해.',
		site: 'Cantor8',
		url: 'https://cantor8.io'
	},
	{
		id: 'rerun',
		n: 9,
		group: 'section',
		title: '원근으로 겹친 판이 조립된다',
		what: '데이터 화면들이 원근으로 겹쳐 떠 있다가 스크롤에 따라 자리를 잡는다.',
		use: '소프트웨어(TMHP 등)와 데이터 구역.',
		site: 'Rerun',
		url: 'https://rerun.io'
	},
	{
		id: 'felt',
		n: 10,
		group: 'section',
		title: '그림 지도 위의 핀과 주석',
		what: '수채화 같은 지도 위에 핀, 경로, 말풍선이 얹힌다.',
		use: '마스터플랜 도면 위에 프로젝트와 연구 주제를 꽂기.',
		site: 'Felt',
		url: 'https://felt.com'
	},
	{
		id: 'lusion',
		n: 11,
		group: 'section',
		title: '둥근 틀 안의 3D 오브젝트와 큰 글자',
		what: '3D 물체가 든 큰 틀이 스크롤에 따라 움직이고, 화면 폭을 채우는 글자가 뒤따른다.',
		use: '합류 안내처럼 힘을 줘야 하는 마무리 구역.',
		site: 'Lusion',
		url: 'https://lusion.co'
	},
	{
		id: 'etched',
		n: 12,
		group: 'section',
		title: '그림은 고정, 글이 옆에서 흐른다',
		what: '왼쪽의 표본 그림은 화면에 머물고 오른쪽 글만 흐른다. 글의 장이 바뀌면 그림도 바뀐다.',
		use: '연구 주제를 깊게 설명하는 구역.',
		site: 'Etched',
		url: 'https://www.etched.com'
	}
];

export type Concept = { id: string; title: string; story: string; scroll: string; uses: number[] };

/** Concept candidates for the next round (no time-of-day or season narratives). */
export const concepts: Concept[] = [
	{
		id: 'K1',
		title: '한 도시, 네 개의 렌즈',
		story: '같은 도시를 네 가지 방법으로 다시 본다.',
		scroll:
			'미니어처 도시가 화면에 고정된다. 스크롤하면 도시가 보이는 방식이 바뀐다: 에너지 네트워크, 불확실성, AI 예측, 에너지의 질(엑서지). 렌즈 하나가 연구 주제 하나다.',
		uses: [4, 2, 5, 12]
	},
	{
		id: 'K2',
		title: '방에서 도시까지',
		story: '방 하나의 온도에서 도시의 에너지까지, 같은 방법이 통한다.',
		scroll:
			'스크롤이 줌아웃이다. 방, 건물, 지구, 도시로 물러나며 앞 장면이 다음 장면 속 작은 점이 된다. 규모마다 연구 주제가 하나씩 놓인다.',
		uses: [1, 3, 7, 6]
	},
	{
		id: 'K4',
		title: '마스터플랜 도면',
		story: '연구실의 계획이 한 장의 큰 도면이다.',
		scroll:
			'큰 도면 위를 이동하고 확대한다. 구역마다 연구 주제가 움직이는 도해로 그려지고, 끝에서 물러나면 도면 전체가 사이트 지도가 된다.',
		uses: [10, 6, 8, 12]
	},
	{
		id: 'K5',
		title: '데이터가 결정이 되기까지',
		story: '측정값이 모이고, 분포가 되고, 예측이 되고, 더 나은 운전이 된다.',
		scroll:
			'점 수천 개가 장면마다 모양을 바꾼다. 도시 그림 대신 데이터 과학을 앞세우고, 큰 글자가 이야기를 끈다.',
		uses: [3, 5, 9, 11]
	}
];
