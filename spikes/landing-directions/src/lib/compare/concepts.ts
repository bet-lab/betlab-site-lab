// betlab's list for the board's 비교 tab (compare/registry.ts holds each project's; the old /k/ page forwards there).
// Side-by-side overview of the concept landings (every round): one full-scroll recording each,
// with a link to the live page. Recordings are private clips kept out of git (static/sites/betlab/k/media/).
// A revision is a separate card ("v2") next to the study it revises; the original stays as built.
import { betlab } from '../board/projects/betlab.js';
import { isBuilt } from '../board/data.js';

export type Concept = {
	id: string;
	slug: string;
	round: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
	status: string;
	folded?: boolean;
	title: string;
	story: string;
	flow: string[];
};

export type ConceptGroup = { title: string; items: Concept[] };

// betlab's studies (the 비교 tab is betlab's). Only studies whose route is built are shown, so a card
// never points at a missing page.
const { studies } = betlab.data;
const built = { has: (slug: string) => isBuilt('sites', 'betlab', slug) };

const all: Concept[] = [
	{
		id: 'E1',
		slug: 'e1-points',
		round: 11,
		status: '11차 — 생성 사진을 빛의 점으로, 속 페이지까지 한 벌',
		title: '점이 하는 일',
		story: '밤의 실사 사진이 고운 점으로 줄어들고, 주제마다 같은 동네의 다른 자리에서 점이 그 분야의 일을 한다.',
		flow: ['물에 비친 밤의 입면', '창에서 떨어져 쌓이는 표본', '창을 잇는 망과 건너는 신호', '붉게 올라 회색으로 식는 점', '땅속의 관과 보어홀', '골목을 지나는 바람', '해마다의 논문 점', '마지막 장면이 줄어든 다섯 문']
	},
	{
		id: 'E2',
		slug: 'e2-film',
		round: 11,
		status: '11차 — 생성 사진에 입힌 물리량, 속 페이지까지 한 벌',
		title: '낮의 도시에 입힌 물리량',
		story: '흐린 낮의 실사 장면에서 주제마다의 양을 사물에 한 색의 짙기로 입히고, 곁의 작은 패널이 같은 양을 곡선으로 말한다.',
		flow: ['붉게 물드는 실외기 줄', '창마다 켜질 확률', '지붕의 예측 부하', '붉은색이 빠지는 김', '태양광 지붕과 땅의 열', '방 안으로 드는 찬 공기', '종이 위의 논문과 소식', '다섯 문과 발치']
	},
	{
		id: 'E3',
		slug: 'e3-strata',
		round: 11,
		status: '11차 — 밝은 바탕, 사진의 층 사이에 그린 물리, 속 페이지까지 한 벌',
		title: '사진의 층',
		story: '흐린 날의 건축 사진을 하늘과 건물로 갈라, 그 사이와 건물 위에서 그 분야의 계산이 움직이고, 주제의 장면이 한 틀에 땅에서부터 차례로 쌓인다.',
		flow: ['지붕 위를 지나는 바람', '오른쪽 틀로 물러나는 사진', '두 집 위에 쌓이는 표본', '지붕의 기기와 하늘의 그물', '테라스를 따라 바래는 붉은 흐름', '보어홀 위로 데워지고 식는 땅', '길의 틈을 빠져나가는 따뜻한 공기', '논문 · 소식과 전체 폭 발치']
	},
	{
		id: 'R1',
		slug: 'r1-films',
		round: 10,
		status: '10차 — 생성 영상 여섯 편',
		title: '다섯 편의 필름',
		story: '화면을 채운 한 편의 영상이 세로 띠 다섯으로 갈라지고, 같은 다섯 영상이 목록과 문으로 자리를 옮긴다.',
		flow: ['화면을 채운 한 편', '다섯 띠로 잘려 걷힘', '주제 하나씩 넓어지는 띠', '목록의 줄로 내려앉음', '다시 선 문 다섯']
	},
	{
		id: 'R2',
		slug: 'r2-fields',
		round: 10,
		status: '10차 — 생성 사진과 그 위에 칠한 물리량',
		title: '사진 위의 물리량',
		story: '어두운 실사 사진 위를 선 하나가 지나가며 창 · 탱크 · 김 · 지붕 · 실내 공기에 그 양을 칠한다.',
		flow: ['창을 읽다 서는 선', '탱크에 차는 열', '김에 남는 붉은색', '햇빛이 닿은 면', '유리를 타고 내려오는 찬 공기', '한 번 읽히는 문 다섯']
	},
	{
		id: 'R3',
		slug: 'r3-ensemble',
		round: 10,
		status: '10차 — 코드로 그린 선 다발',
		title: '가능한 미래의 다발',
		story: '가는 가닥 수백 올의 다발 하나가 주제마다 꼴을 바꾸며 목록의 가로줄과 문, 푸터까지 이어진다.',
		flow: ['다섯 색의 타래', '수백 갈래와 남는 한 갈래', '띠 안으로 들어오는 궤적', '굴뚝을 타고 오르는 김', '해의 길과 땅속 고리', '지붕을 넘는 바람', '다섯 갈래의 문']
	},
	{
		id: 'R4',
		slug: 'r4-twin',
		round: 10,
		status: '10차 — 생성 사진과 거기에 맞춘 선 도면',
		title: '실물과 모델',
		story: '스캔선이 설비 사진을 같은 자리의 선 도면으로 바꾸고, 도면 위에 예보 · 운전 계획 · 축열이 맞물린다.',
		flow: ['사진 반 · 선 반의 설비', '전체를 건너는 스캔선', '설비에 맞물리는 운영 화면', '주제마다 실물이 모델로', '사진으로 돌아오는 문 다섯']
	},
	{
		id: 'R5',
		slug: 'r5-emblems',
		round: 10,
		status: '10차 — 생성 조형과 형태가 바뀌는 영상',
		title: '주제의 조형',
		story: '밝은 바탕의 조형 하나가 같은 자리에서 주제마다 형태를 바꾸고, 다섯 조형이 한 줄의 문이 된다.',
		flow: ['밝은 바탕의 조형 하나', '주제마다 바뀌는 형태', '한 줄로 서는 다섯', '읽는 구간', '조형이 붙은 주제 목록']
	},
	{
		id: 'R5 v4',
		slug: 'r5-emblems-v4',
		round: 10,
		status: '10차 수정판 — 조형 다섯을 건물과 도시의 모형으로',
		title: '주제의 조형 — 건물과 도시의 모형',
		story: '코일 하나가 분포 아래의 집 둘, 전선으로 이어진 건물의 무리, 전기에서 실온까지의 계단, 배관이 잇는 단지, 길 건너 두 건물로 차례로 바뀌고, 다섯이 한 줄의 문이 된다.',
		flow: ['밝은 바탕의 조형 하나', '다음 조형으로 바로 바뀜', '머무는 동안 움직이는 조형', '한 줄로 서는 다섯', '조형이 붙은 주제 목록']
	},
	{
		id: 'R5 v5',
		slug: 'r5-emblems-v5',
		round: 10,
		status: '10차 다듬은 판 — R5 v4 위에서 하나씩',
		title: '주제의 조형 — 크기 · 움직임 · 읽는 구간을 다듬은 판',
		story: 'R5 v4와 같은 무대에서 조형 다섯이 같은 크기로 서고, 머무는 동안 빛이 더 또렷이 움직이며, 아래 읽는 구간의 가까이 본 그림에서도 불빛이 숨쉰다.',
		flow: ['밝은 바탕의 조형 하나', '다음 조형으로 바로 바뀜', '머무는 동안 움직이는 조형', '한 줄로 서는 다섯', '불빛이 숨쉬는 읽는 구간', '조형이 붙은 주제 목록']
	},
	{
		id: 'K7',
		slug: 'k7-miniature',
		round: 9,
		status: '9차 — 생성 모형의 불 켜진 판과 꺼진 판',
		title: '불이 켜지는 단면 모형',
		story: '땅속까지 자른 긴 모형 위를 카메라가 옮겨 가고, 닿은 데까지 창과 땅속 관에 불이 들어온다.',
		flow: ['왼쪽부터 한 번 켜지는 불', '시험 시추공에만 남는 불', '실험동과 건물로 번지는 불', '다시 전부 켜진 판', '판의 끝과 문 셋']
	},
	{
		id: 'B4',
		slug: 'b4-footage',
		round: 8,
		status: '8차 — 생성 영상 위의 계측선',
		title: '영상 위의 계측',
		story: '설비·입면·기계실·거리의 영상 위에서 가는 선 셋이 사물에 붙어 따라간다.',
		flow: ['옥상 설비에 붙는 선 셋', '컷이 넘어가도 남는 세 줄', '기계실의 펌프를 짚는 선', '젖은 거리의 문 하나']
	},
	{
		id: 'K6',
		slug: 'k6-model',
		round: 8,
		status: '8차 — 생성 모형과 판독 그림',
		title: '모형과 판독 렌즈',
		story: '흰 구역 모형 위를 렌즈가 지나가며 같은 자리를 열·구역·신호로 읽는다.',
		flow: ['흰 모형 위의 열 렌즈', '읽기가 가운데에서 번지며 바뀜', '렌즈가 화면 전체로 열림', '렌즈 옆의 문 하나']
	},
	{
		id: 'D4',
		slug: 'd4-depthdots',
		round: 8,
		status: '8차 — 생성 사진과 깊이 지도',
		title: '깊이를 가진 점묘',
		story: '밤 사진이 깊이를 가진 점의 구름으로 풀리고 카메라가 그 사이를 지나간다.',
		flow: ['물가 사진이 먼 곳부터 점으로', '점의 띠가 장면을 이음', '입면과 옥상 사이를 지나는 카메라', '밤거리 사진과 문 하나']
	},
	{
		id: 'A4',
		slug: 'a4-lightlines',
		round: 8,
		status: '8차 — 생성 렌더 위의 빛의 선',
		title: '빛으로 그린 구역',
		story: '어두운 무대에서 빛의 선이 건물과 그 사이의 흐름, 앞날의 폭을 그린다.',
		flow: ['모서리를 따라 켜지는 구역', '건물을 잇는 빛의 호', '탑에서 솟는 빛의 부채', '빛줄이 밑줄이 되는 문']
	},
	{
		id: 'M1',
		slug: 'm1-material',
		round: 7,
		status: '7차 — 생성 렌더와 전환 영상',
		title: '하나의 형태, 여러 재질',
		story: '건물 덩어리 하나가 끝까지 화면에 남고, 재질만 바뀐다.',
		flow: ['콘크리트 → 격자가 빛나는 유리 → 선의 그물 → 빛의 가닥 → 빛을 품은 덩어리', '형태는 같은 자리, 같은 크기']
	},
	{
		id: 'M1 v2',
		slug: 'm1-material-v2',
		round: 7,
		status: '7차 수정판',
		title: '하나의 형태, 여러 재질',
		story: 'M1에서 멈춘 동안 무르던 화면을 정지 렌더의 선명도로 올리고, 휴대폰을 세로 구도로 다시 잡았다.',
		flow: ['멈춰도 선명한 숨(빛의 변화분만 얹음)', '휴대폰: 덩어리가 화면의 절반, 글과 눈금은 한 기준선', '원본 M1은 그대로 있다']
	},
	{
		id: 'H1',
		slug: 'h1-haze',
		round: 7,
		status: '7차 — 생성 이미지와 깊이 지도',
		title: '안개 속의 세계',
		story: '하나로 이어진 안개 속을 카메라가 같은 높이로 지나간다.',
		flow: ['옥상 설비 → 불 켜진 입면 → 거리 → 배관', '빛줄 하나가 장면마다 설비와 창에 걸린다', '안개가 밝게 걷히며 문 둘']
	},
	{
		id: 'H1 v2',
		slug: 'h1-haze-v2',
		round: 7,
		status: '7차 수정판',
		title: '안개 속의 세계',
		story: 'H1에서 장면 사이에 안개만 남던 순간을 없앴다. 두 장면이 한 안개 속에서 겹쳐 넘어간다.',
		flow: ['먼 것부터 잠기고 가까운 것부터 떠오르는 전환', '휴대폰 판을 원본 해상도로', '원본 H1은 그대로 있다']
	},
	{
		id: 'O1',
		slug: 'o1-objects',
		round: 7,
		status: '7차 — 생성 표본과 분해 영상',
		title: '표본실',
		story: '연구실이 다루는 것들이 같은 크기의 흰 표본으로 떠 있다.',
		flow: ['떠 있는 표본 사이로 들어감', '하나씩 계측 표지가 붙음', '격자로 정렬', '히트펌프가 분해됨']
	},
	{
		id: 'O1 v2',
		slug: 'o1-objects-v2',
		round: 7,
		status: '7차 수정판',
		title: '표본실',
		story: 'O1에서 가장 정적이던 격자 장면에 정렬의 움직임을 넣고, 분해를 영상 대신 부품 여섯 장의 직선 이동으로 바꿨다.',
		flow: ['격자가 분류대로 다시 정렬됨', '부품이 직선으로 벌어지는 분해', '휴대폰 첫 화면에 주인공 하나', '원본 O1은 그대로 있다']
	},
	{
		id: 'W1',
		slug: 'w1-weave',
		round: 7,
		status: '7차 — 스톡 사진과 코드로 그린 직조',
		title: '입면에서 직물로',
		story: '창마다 붙은 표지에서 색실이 풀려 나와 데이터 직물로 짜인다.',
		flow: ['입면의 표지가 켜짐', '색실이 틀로 건너감', '씨실이 한 올씩 짜임', '직물이 화면을 채우고 문 둘']
	},
	{
		id: 'W1 v2',
		slug: 'w1-weave-v2',
		round: 7,
		status: '7차 수정판',
		title: '입면에서 직물로',
		story: 'W1에서 휴대폰의 엉킨 실 다발을 가지런한 길로 바꾸고, 직물의 칸을 키워 확대 전에도 능선이 읽히게 했다.',
		flow: ['휴대폰: 실이 벽의 여백을 따라 같은 간격으로', '직물 한 칸 4.65 → 7.03px', '원본 W1은 그대로 있다']
	},
	{
		id: 'P1',
		slug: 'p1-print',
		round: 7,
		status: '7차 — 스톡 사진·영상과 망점 셰이더',
		title: '겹치는 인쇄면',
		story: '사진이 한 가지 잉크색의 망점 인쇄물이 되어 서로 겹친다.',
		flow: ['한 잉크로 찍힌 도시', '인쇄면이 밀려 들어와 겹침', '망점이 고와짐', '원형 창이 전면 영상으로 커짐']
	},
	{
		id: 'P1 v2',
		slug: 'p1-print-v2',
		round: 7,
		status: '7차 수정판',
		title: '겹치는 인쇄면',
		story: 'P1에서 겹친 자리의 탁한 갈색을 정해 둔 보라로 바꾸고, 잉크 세트를 한 단 가라앉혔다.',
		flow: ['울트라마린 · 코랄 · 라일락(기본), ?ink=b · ?ink=c로 다른 두 세트', '겹친 자리는 망점 굵기와 무관하게 같은 보라', '원본 P1은 그대로 있다']
	},
	{
		id: 'B3 v2',
		slug: 'b3-cinematic-v2',
		round: 6,
		status: '6차 — 내용 구성을 걷어낸 수정판',
		title: '영상 위의 계측',
		story: 'B3에서 주제 설명·논문·소프트웨어를 걷고, 영상과 주석만으로 더 프로페셔널하게.',
		flow: ['장면 3~5개, 글 최소', '원본 B3는 그대로 있다']
	},
	{
		id: 'B3 v9',
		slug: 'b3-cinematic-v9',
		round: 6,
		status: '6차 수정판 — 엑서지 장면을 다시 그림',
		title: '영상 위의 계측',
		story: 'B3 v2의 엑서지 장면에서 띠를 걷고 김 자체에 색을 입혔다 — 붉은색에서 회색으로.',
		flow: ['굴뚝 입의 김은 붉고, 올라가며 회색으로', '단계마다 계산한 값(kJ/kg)과 판독 패널', '다른 장면과 B3 v2는 그대로 있다']
	},
	{
		id: 'A3 v2',
		slug: 'a3-instrument-v2',
		round: 6,
		status: '6차 — 내용 구성을 걷어낸 수정판',
		title: '빛나는 선과 입체',
		story: 'A3에서 주제 카드·표·논문을 걷고, 하나의 무대에서 큰 변모 두세 번으로.',
		flow: ['장면 3~5개, 글 최소', '원본 A3는 그대로 있다']
	},
	{
		id: 'F1 v2',
		slug: 'f1-flow-v2',
		round: 6,
		status: '6차 — 내용 구성을 걷어낸 수정판',
		title: '흐름선',
		story: 'F1에서 주제 설명을 걷고, 사진 위의 흐름선과 선의 큰 움직임만으로.',
		flow: ['장면 3~5개, 글 최소', '원본 F1은 그대로 있다']
	},
	{
		id: 'D3',
		slug: 'd3-nature',
		round: 6,
		status: '6차 — 내용 구성을 걷어낸 수정판',
		title: '점이 3차원으로 흐른다',
		story: '2차 D2의 두께감 있게 흐르는 점을 랜딩 전체의 장치로. 주제 그림은 없다.',
		flow: ['사진으로 열고 짧게 점으로 바뀐다', '진입할 때 검은 화면이 없게 사진을 먼저 보인다', 'D2·S1 계열은 그대로 있다']
	},
	{
		id: 'A3',
		slug: 'a3-instrument',
		round: 5,
		status: '5차 — 1차 A 계열을 랜딩 전체로',
		title: '빛나는 선과 입체',
		story: '어두운 계측기 화면 위에서 빛나는 선 그림이 주제마다 다른 장면이 된다.',
		flow: [
			'고정된 3D 무대 하나, 선 그림이 바뀐다',
			'ML은 건물 사이의 전이학습 네트워크, 엑서지는 흐르며 가늘어지는 띠',
			'프로젝트·소프트웨어·논문도 같은 계측 언어로'
		]
	},
	{
		id: 'B3',
		slug: 'b3-cinematic',
		round: 5,
		status: '5차 — 1차 B 계열을 랜딩 전체로',
		title: '영상 위의 계측',
		story: '실제 영상의 사물에 맞물려 가는 벡터 주석이 그려진다.',
		flow: ['주제마다 영상 하나', '영상 위에 그 주제의 그림이 그려진다', '영상은 임시 스톡']
	},
	{
		id: 'B3 v8',
		slug: 'b3-cinematic-v8',
		round: 5,
		status: '5차 수정판 — 엑서지 장면을 다시 그림',
		title: '영상 위의 계측',
		story: 'B3의 엑서지 장면에서 띠를 걷고 김 자체에 색을 입혔다 — 붉은색에서 회색으로.',
		flow: ['굴뚝 입의 김은 붉고, 올라가며 회색으로', '단계마다 계산한 값(kJ/kg)', '다른 장면과 원본 B3는 그대로 있다']
	},
	{
		id: 'F1',
		slug: 'f1-flow',
		round: 5,
		status: '5차 — 새 장치',
		title: '흐름선',
		story: '또렷한 사진 위로 가는 선이 흐르고, 주제마다 다르게 움직인다.',
		flow: [
			'배관으로 묶이고, 여러 미래로 갈라지고',
			'건물 사이를 옮겨 가고, 흐르며 가늘어지고 식는다',
			'점 구름이 아니라 흐르는 선'
		]
	},
	{
		id: 'L1',
		slug: 'l1-lens',
		round: 5,
		status: '5차 — 새 장치',
		title: '판독 렌즈',
		story: '사진은 온전히 남고, 렌즈 안에서만 같은 장면이 다르게 읽힌다.',
		flow: [
			'데스크톱은 커서, 휴대폰은 스크롤로 렌즈가 지나간다',
			'렌즈 안: 열의 지도, 윤곽선 그림, 주석이 붙은 데이터',
			'주제마다 장면 하나와 읽기 하나'
		]
	},
	{
		id: 'S1',
		slug: 's1-reality',
		round: 4,
		status: '원본 — 첫 화면부터 점묘',
		title: '현실이 점으로 풀려 연구의 그림이 된다',
		story: '구역마다 실제 장면 하나로 열고, 점이 풀려 그 주제의 그림으로 다시 모인다.',
		flow: [
			'점묘 사진이 한쪽 앞선부터 풀리고, 점이 자리를 잡으면 같은 좌표의 깨끗한 선이 그 위에 그려진다',
			'장면 다섯: 도시, 배관 벽, 사무 입면, 제어반, 냉각탑. 글은 좌우를 번갈아 놓인다',
			'프로젝트와 소프트웨어는 점이 날아와 카드가 되고, 논문과 합류로 끝난다'
		]
	},
	{
		id: 'S1 v2',
		slug: 's1-reality-v2',
		round: 4,
		status: '수정판 — 또렷한 사진으로 열고, 스크롤하면 점으로 바뀜',
		title: '현실이 점으로 풀려 연구의 그림이 된다',
		story: 'S1과 같은 이야기. 여는 장면만 다르다: 사진이 먼저 보이고 불 켜진 창부터 점이 된다.',
		flow: ['첫 화면은 원래 사진', '스크롤 첫 한 화면 동안 사진이 점으로 바뀐다', '그 뒤는 S1과 같다']
	},
	{
		id: 'S1 v3',
		slug: 's1-reality-v3',
		round: 4,
		status: '수정판 — 사진으로 열되 전환을 짧게(0.3화면)',
		title: '현실이 점으로 풀려 연구의 그림이 된다',
		story: 'S1 v2의 전환이 길다는 판정에 따라 줄인 판. 주소 끝에 ?turn=auto를 붙이면 스크롤 없이 저절로 바뀐다.',
		flow: ['첫 화면은 원래 사진', '스크롤 0.3화면 안에 점으로 바뀐다', '그 뒤는 S1과 같다']
	},
	{
		id: 'S1 v4',
		slug: 's1-reality-v4',
		round: 4,
		status: '수정판 — 사진 단계 없이 처음부터 고운 점묘',
		title: '현실이 점으로 풀려 연구의 그림이 된다',
		story: '원본의 거친 점묘 대신, 장면이 한눈에 알아보이는 고운 점묘로 연다.',
		flow: ['첫 화면부터 점묘, 다만 건물 윤곽과 창이 읽힌다', '전환 구간이 따로 없다', '그 뒤는 S1과 같다']
	},
	{
		id: 'S2',
		slug: 's2-swarm',
		round: 4,
		status: '원본 — 첫 화면부터 점묘',
		title: '한 장면에서 시작한 점이 끝까지 간다',
		story: '사진은 여는 장면 하나뿐. 거기서 풀린 점 무리가 사진의 색을 지닌 채 끝까지 남는다.',
		flow: [
			'크림 바탕이 차오르며 사진의 점 일부가 떠올라 하나의 무리가 된다',
			'무리가 구역마다 다른 그림으로 모이고, 자리를 잡는 순간 가는 벡터 선이 그려진다',
			'마지막에 무리가 둥근 틀 안으로 돌아가 처음의 사진을 다시 짓는다'
		]
	},
	{
		id: 'S2 v2',
		slug: 's2-swarm-v2',
		round: 4,
		status: '수정판 — 또렷한 사진으로 열고, 스크롤하면 점으로 바뀜',
		title: '한 장면에서 시작한 점이 끝까지 간다',
		story: 'S2와 같은 이야기. 여는 장면만 다르다: 사진이 먼저 보이고 거기서 점이 태어난다.',
		flow: ['첫 화면은 원래 사진', '스크롤 첫 한 화면 동안 사진이 점 무리로 바뀐다', '그 뒤는 S2와 같다']
	},
	{
		id: 'K5 v2',
		slug: 'k5-data-v2',
		round: 3,
		status: '수정판 — 서체를 절제하고 마무리를 조용하게',
		title: '데이터가 결정이 되기까지',
		story: 'K5와 같은 이야기. 굵고 큰 글자를 걷어 내고 점의 질감과 주석을 다듬었다.',
		flow: ['Hanken Grotesk 400~500', '어두운 마무리', '점 질감·주석·논문 계기판']
	},
	// Rounds 1–2: first-screen studies. Story is the spec's one line, flow the board's elements in order.
	{
		id: 'A2',
		slug: 'a2-instrument',
		round: 2,
		status: '2차 — 첫 화면만 지은 연구',
		title: '어두운 계측기·과학',
		story: '거의 검은 화면 가운데의 헤드라인 아래, 창 격자 기호로 지은 도시 지구를 24시간 다이얼의 빔이 12초에 한 바퀴 훑고, 빔이 지난 건물이 그 시각의 부하만큼 호박색으로 밝아졌다가 잔광처럼 식는다.',
		flow: ['빔이 훑는 기호 도시', '00–24 눈금자 바닥 줄', '건물에 내려앉는 레티클']
	},
	{
		id: 'C2',
		slug: 'c2-editorial',
		round: 2,
		status: '2차 — 첫 화면만 지은 연구',
		title: '밝은 편집·데이터',
		story: '은회색 종이 위에 가는 선과 빗금으로 그린 지구 배치도가 마름모 원근으로 놓이고, 에너지 센터에서 뻗은 검은 네트워크 위로 점이 흐르며 건물들이 차례로 작은 구리색 예측 깃발을 든다.',
		flow: ['원근으로 놓인 지구 배치도', '건물이 드는 예측 깃발', '대로를 따라 흐르는 점']
	},
	{
		id: 'D2',
		slug: 'd2-nature',
		round: 2,
		status: '2차 — 첫 화면만 지은 연구',
		title: '실사·자연 + WebGL 효과',
		story: '블루 아워의 항구 도시가 고운 색점으로 다시 그려져 있고, 스크롤하면 아래에서 올라오는 골 유리 띠를 지난 점들이 떠올라 왼쪽에서 오른쪽으로 모이는 빛의 흐름 하나가 된다.',
		flow: ['점묘로 그린 블루 아워 항구', '골 유리 띠에서 떠오르는 빛', '하나로 모이는 3D 빛의 흐름']
	},
	{
		id: 'A',
		slug: 'a-instrument',
		round: 1,
		status: '1차 — 첫 화면만 지은 연구',
		title: '어두운 계측기·과학',
		story: '거의 검은 화면 가운데의 조용한 헤드라인 아래, · ° + × 기호로 지은 땅 덩어리 속 보어홀 열 기둥 아홉이 계절을 따라 파랑과 호박색 사이를 오가고, 점선 레티클이 그 자리의 깊이와 온도를 읽는다.',
		flow: ['기호로 지은 보어홀 땅', '월 표시줄과 온도 범례', '조형을 떠도는 레티클', '번호 붙은 연구 주제 4열']
	},
	{
		id: 'B',
		slug: 'b-cinematic',
		round: 1,
		status: '1차 — 첫 화면만 지은 연구',
		title: '시네마틱 산업 영상',
		story: '채도를 낮춘 시추 현장 다큐 영상이 화면을 채우고 영상 속 장비에 가는 지시선과 한 자씩 찍히는 고정폭 라벨이 붙으며, 스크롤하면 영상이 아래 모서리가 둥근 카드로 줄고 흰 서술 구역이 올라온다.',
		flow: ['시추 현장 다큐 영상', '영상 사물에 붙는 HUD', '연기 유리 내비와 소식 카드', '영상이 둥근 카드로 줄어듦']
	},
	{
		id: 'C',
		slug: 'c-editorial',
		round: 1,
		status: '1차 — 첫 화면만 지은 연구',
		title: '밝은 편집·데이터',
		story: '은회색 종이 위에 하루 부하 곡선 365줄을 아래에서 올려다본 원근으로 쌓아 가까운 줄은 검은 덩어리, 먼 줄은 가는 잉크 선이 되고, 가장 먼 오늘 줄과 미래 이틀에만 구리색 예측 띠가 붙는다.',
		flow: ['1년 부하 원근 능선', '제도 채널과 범주 한 줄', '고정된 예측 표본과 장 서술']
	},
];
// Board order (the 시안 tab's), so a study sits in the same place on every tab; each round keeps it.
const boardOrder = new Map(studies.map((s, i) => [s.slug, i]));
const rank = (slug: string) => boardOrder.get(slug) ?? studies.length;
export const concepts = all.filter((c) => built.has(c.slug)).sort((a, b) => rank(a.slug) - rank(b.slug));
export const groups: ConceptGroup[] = [
	{ title: '11차 — 랜딩부터 속 페이지까지 한 벌', items: concepts.filter((c) => c.round === 11) },
	{ title: '10차 — 연구소 사이트의 랜딩, 다섯 가지 언어', items: concepts.filter((c) => c.round === 10) },
	{ title: '9차 — 불이 켜지는 단면 모형', items: concepts.filter((c) => c.round === 9) },
	{ title: '8차 — 앞선 계열을 생성 이미지·영상으로 다시 짓기', items: concepts.filter((c) => c.round === 8) },
	{ title: '7차 — 그림이 주가 되는 새 컨셉', items: concepts.filter((c) => c.round === 7) },
	{ title: '6차 — 랜딩 후보, 디자인 완성도와 임팩트만', items: concepts.filter((c) => c.round === 6) },
	{ title: '5차 — 점이 아닌 동적 그래픽', items: concepts.filter((c) => c.round === 5) },
	{ title: '4차 — 실사 점묘 계열', items: concepts.filter((c) => c.round === 4) },
	{ title: '3차 — 랜딩 전체로 지은 컨셉', items: concepts.filter((c) => c.round === 3 && !c.folded) },
	{ title: '1–2차 — 첫 화면만 지은 연구', items: concepts.filter((c) => c.round <= 2) },
	{ title: '접은 컨셉', items: concepts.filter((c) => c.folded) }
].filter((g) => g.items.length > 0);
