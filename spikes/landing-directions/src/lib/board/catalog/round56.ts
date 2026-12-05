// Elements of the round-5 landings (A3, B3, F1), their round-6 design-first revisions (A3 v2, B3 v2,
// F1 v2) and the round-6 D3. Positions were read from captures of the served build (1440×900, 390×844).
// The v2 studies were rebuilt as short landings, so every scene of each v2 is listed; where a scene is
// the same device as an original element, `what` names the original handle.
import type { BoardElement } from '../types.js';

export const elements: BoardElement[] = [
	// A3 — luminous lines and 3D (round 5)
	{
		study: 'a3-instrument',
		n: 1,
		title: '선으로 서는 한 구역',
		what: '검은 남색 바탕에 건물 8동·냉각탑·보어홀이 빛나는 선으로 아래에서 위로 그려진다(로드 뒤 스스로). 카메라가 천천히 흔들리고, 스크롤하면 위로 올라가 평면을 내려다본다.',
		role: 'hero',
		device: ['wire3d', 'lines'],
		topic: 'general',
		at: 0,
		span: [0, 0.93]
	},
	{
		study: 'a3-instrument',
		n: 2,
		title: '주제 자리를 짚는 레티클',
		what: '같은 구역을 위에서 본 그림 위에 점선 원 레티클 넷이 배관·탑·높은 건물·플랜트에 켜지고, 왼쪽에 주제 넷 목록이 놓인다. 스크롤로 들어온다.',
		role: 'section',
		device: ['wire3d', 'layout'],
		topic: 'general',
		at: 1.2,
		span: [1, 2.25],
		phoneAt: 1
	},
	{
		study: 'a3-instrument',
		n: 3,
		title: '구역에 켜지는 쌍관',
		what: '건물이 어두워지고 플랜트에서부터 공급(호박색)·환수(파랑) 쌍관과 흰 전력선이 그려지며, 혜성 같은 신호가 관을 따라 달린다. 온도·용량 라벨 넷이 붙는다. 스크롤 진행.',
		role: 'figure',
		device: ['wire3d', 'lines'],
		topic: 'network',
		at: 2.8,
		span: [2.25, 4.05],
		phoneAt: 2.5
	},
	{
		study: 'a3-instrument',
		n: 4,
		title: '계측 판독 카드',
		what: '그림 옆에 고정되는 반투명 카드: 번호(01 / 04), 제목, 한 문단, 고정폭 키/값 판독 표, "Recent paper" 한 편. 장마다 좌·우를 바꿔 그림과 겹치지 않는다.',
		role: 'section',
		device: ['layout', 'type'],
		topic: 'general',
		at: 3,
		span: [2.25, 9.45],
		phoneAt: 3.5
	},
	{
		study: 'a3-instrument',
		n: 5,
		title: '바늘이 분포 능선으로',
		what: '점 예측 바늘 하나가 스크롤에 따라 종 모양 분포로 펼쳐지고, P10–P90 구간 면과 P50 수직선, 뒤로 능선 8개가 차례로 그려진다.',
		role: 'figure',
		device: ['lines', 'wire3d'],
		topic: 'uncertainty',
		at: 5,
		span: [4.05, 5.85]
	},
	{
		study: 'a3-instrument',
		n: 6,
		title: '여섯 건물에서 새 건물로',
		what: '원천 건물 6동에서 3D 호가 공유 모형(층 석 장)으로 모이고, 호박색 전이선 하나가 새 건물로 건너가 그 건물이 밝아지며 옆 패널에 예측선이 그려진다. 스크롤 진행.',
		role: 'figure',
		device: ['wire3d', 'lines'],
		topic: 'ml',
		at: 6.8,
		span: [5.85, 7.65],
		phoneAt: 6.5
	},
	{
		study: 'a3-instrument',
		n: 7,
		title: '가늘어지는 평행 유선 띠',
		what: '평행 유선 28줄의 띠가 왼쪽에서 오른쪽으로 그려지며 호박색에서 파랑으로 식고, 세 곳에서 잃는 몫이 아래로 꺾여 꺼지며 띠가 가늘어진다(Grassmann 도식). 라벨이 차례로 붙는다.',
		role: 'figure',
		device: ['lines'],
		topic: 'exergy',
		at: 8.5,
		span: [7.65, 9.45]
	},
	{
		study: 'a3-instrument',
		n: 8,
		title: '채널 랙과 눈금자',
		what: '눈금자가 왼쪽부터 자라고, 소프트웨어 넷이 채널(CH 01–04) 칸에 선 그림으로 그려진다. 아래 프로젝트 빈 슬롯 셋은 "No signal" 점선. 스크롤로 들어온다.',
		role: 'list',
		device: ['layout', 'lines'],
		topic: 'general',
		at: 9.4,
		span: [9.45, 10.64],
		phoneAt: 9.5
	},
	{
		study: 'a3-instrument',
		n: 9,
		title: '논문을 다시 그리는 스코프',
		what: '왼쪽에 고정된 스코프 화면이, 오른쪽 목록에서 화면 가운데 읽는 선에 온 논문의 주제 그림을 다시 그린다. 나머지 줄은 흐려진다. 스크롤.',
		role: 'list',
		device: ['lines', 'layout'],
		topic: 'general',
		at: 10.74,
		span: [10.64, 12.44],
		phoneAt: 10.41
	},
	{
		study: 'a3-instrument',
		n: 10,
		title: '궤적 한 줄과 초대 상자',
		what: '가로지르는 궤적 한 줄이 2.2초에 그려지고, 레티클이 달린 초대 상자(문장 + 버튼 둘)가 뒤따라 나타난다. 그 아래 작은 푸터.',
		role: 'closing',
		device: ['lines', 'layout'],
		topic: 'general',
		at: 12.14,
		span: [12.44, 13.74],
		phoneAt: 12.91
	},

	// B3 — instruments over footage (round 5)
	{
		study: 'b3-cinematic',
		n: 1,
		title: '건물을 따라가는 추적 라벨',
		what: '흰 막이 걷히고 드론이 도시로 전진하는 영상 위에, 건물 A·B에 점 추적으로 붙은 라벨 둘이 타이핑되듯 나타나 건물을 따라가고 A에서 B로 호가 그려진다. 로드 뒤 스스로.',
		role: 'hero',
		device: ['video', 'lines'],
		topic: 'general',
		at: 0,
		span: [0, 1]
	},
	{
		study: 'b3-cinematic',
		n: 2,
		title: '영상이 둥근 카드로 줄어듦',
		what: '스크롤 0~0.6화면 동안 전면 영상이 80px 모서리의 카드로 줄고 그 아래 흰 서술 구역이 올라온다.',
		role: 'transition',
		device: ['video', 'layout'],
		topic: 'general',
		at: 0.5,
		span: [0, 0.6]
	},
	{
		study: 'b3-cinematic',
		n: 3,
		title: '실에 매달린 정지 화면',
		what: '가는 실이 왼쪽에서 오른쪽으로 그어지고 주제 넷의 정지 화면 넉 장이 매달리며, 각 장 위에 그 주제 주석의 축소판이 그려진다. 흰 바탕, 스크롤.',
		role: 'section',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 1,
		span: [1, 1.9],
		phoneAt: 1.5
	},
	{
		study: 'b3-cinematic',
		n: 4,
		title: '배관 홀의 공급·환수선',
		what: '발전소 배관 홀 영상에서 추적된 배관 줄을 따라 공급선·환수선이 그려지고, 펌프마다 점선 연결과 마디, 반대로 달리는 신호, 라벨 셋이 차례로 붙는다. 고정 무대, 스크롤.',
		role: 'figure',
		device: ['video', 'lines'],
		topic: 'network',
		at: 2.5,
		span: [1.9, 3.7]
	},
	{
		study: 'b3-cinematic',
		n: 5,
		title: '장면 카드가 전면으로 붙음',
		what: '다음 장면 영상이 14px 여백·둥근 모서리의 카드로 아래에서 들어와 전면으로 붙는다(첫 화면 축소의 반대). 0.45화면 안에 끝나고 주제 장면마다 되풀이된다.',
		role: 'transition',
		device: ['video', 'layout'],
		topic: 'general',
		at: 3.1,
		span: [3.4, 3.9],
		phoneAt: 3.5
	},
	{
		study: 'b3-cinematic',
		n: 6,
		title: '입면 위 예측 부채꼴',
		what: '눈 내리는 입면 영상에서 관측선이 창 위를 그려 나가고, 유리가 끝나는 기둥의 "지금" 선 뒤로 흰 벽 위에 분위 띠·표본선·점선 중앙값의 부채꼴이 펼쳐지며 벽 줄눈이 눈금이 된다. 스크롤.',
		role: 'figure',
		device: ['video', 'lines'],
		topic: 'uncertainty',
		at: 4.5,
		span: [3.7, 5.5]
	},
	{
		study: 'b3-cinematic',
		n: 7,
		title: '영상 위 연기 유리 판독',
		what: '장면 구석에 뜨는 연기 유리 패널: 작은 곡선 그림(예측 분포·부하 예측·에너지 대 엑서지)과 고정폭 수치. 주석이 다 그려질 무렵 나타난다. 휴대폰에서는 숨긴다.',
		role: 'section',
		device: ['chart', 'layout'],
		topic: 'general',
		at: 4.6,
		span: [1.9, 9.1]
	},
	{
		study: 'b3-cinematic',
		n: 8,
		title: '옥상 위 전이 네트워크',
		what: '수직 항공 영상의 옥상 4동 난간을 따라 흰 윤곽이 차례로 그려지고, 교차로의 공유 모형으로 직선이 모이며, 새 건물로 호박색 선 하나가 건너가 윤곽과 채움이 생긴다. 스크롤.',
		role: 'figure',
		device: ['video', 'lines'],
		topic: 'ml',
		at: 6,
		span: [5.5, 7.3]
	},
	{
		study: 'b3-cinematic',
		n: 9,
		title: '굴뚝 입에서 오르는 띠',
		what: '굴뚝 김 영상에서 굴뚝 입 폭으로 시작한 띠가 김을 따라 올라가며 가늘어지고 호박색에서 회색으로 바뀌며, 잃는 몫 셋이 옆으로 갈라져 나간다. 단계별 % 라벨. 스크롤.',
		role: 'figure',
		device: ['video', 'lines'],
		topic: 'exergy',
		at: 8,
		span: [7.3, 9.1]
	},
	{
		study: 'b3-cinematic',
		n: 10,
		title: '어두운 작업 구역',
		what: '어두운 바탕에 프로젝트 자리 석 장(정지 화면 + 계측 괄호가 그려짐)과 소프트웨어 네 칸(작은 선 기호가 그려짐). 스크롤로 들어온다.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 9.26,
		span: [9.1, 9.82],
		phoneAt: 9.35
	},
	{
		study: 'b3-cinematic',
		n: 11,
		title: '주제별 논문 네 열',
		what: '흰 바탕에 주제 넷의 정지 화면이 열 머리가 되고, 그 아래 선이 그어진 뒤 논문이 차례로 올라온다.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 9.82,
		span: [9.82, 10.82],
		phoneAt: 9.74
	},
	{
		study: 'b3-cinematic',
		n: 12,
		title: '시추 영상 합류 카드',
		what: '둥근 영상 카드(현장 시추)에 지시선 라벨 하나가 타이핑되고, 왼쪽 아래 문장과 버튼, 그 아래 큰 워드마크가 있는 색인 푸터.',
		role: 'closing',
		device: ['video', 'type'],
		topic: 'general',
		at: 10.92,
		span: [10.82, 12.22],
		phoneAt: 12.74
	},

	// B3 v8 — B3 with the exergy scene redrawn (2026-12-05). Every other scene is B3's own
	// (B3-1 … B3-12), so only the scene that changed is listed.
	{
		study: 'b3-cinematic-v8',
		n: 1,
		title: '김 자체의 색으로 보이는 엑서지',
		what: 'B3-9의 띠를 걷고 김 자체에 색을 입혔다: 굴뚝 입의 짙은 김은 깊은 붉은색이고, 올라가며 공기와 섞이는 가장자리부터 옅어져 김 본래의 회색이 된다. 색은 영상의 프레임과 함께 움직이고 작은 불티가 김을 타고 오른다. 단계마다 이름과 계산한 값(kJ/kg)이 그 단계의 색으로 붙는다. 스크롤.',
		role: 'figure',
		device: ['video', 'dots'],
		topic: 'exergy',
		at: 8,
		span: [7.3, 9.1],
		phoneAt: 8.2
	},

	// F1 — flow lines (round 5)
	{
		study: 'f1-flow',
		n: 1,
		title: '사진 위의 흐름선',
		what: '또렷한 항구 사진 위로 가는 흐름선 1,700개가 다리·물가·건물 모서리 방향을 따라 꼬리를 남기며 흐른다. 선 색은 그 자리 사진의 따뜻함. 스스로 흐르고, 스크롤하면 사진이 가라앉고 선이 밝아진다.',
		role: 'hero',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 0.4,
		span: [0, 0.52],
		phoneAt: 0.5
	},
	{
		study: 'f1-flow',
		n: 2,
		title: '사진이 네 물길로',
		what: '사진이 사라지는 동안 흐르던 선들이 저마다 시차를 두고 길을 바꿔 네 갈래의 곧은 물길로 다시 놓인다. 스크롤.',
		role: 'transition',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 0.7,
		span: [0.5, 1.12]
	},
	{
		study: 'f1-flow',
		n: 3,
		title: '네 물길 목차',
		what: '가로로 흐르는 선 묶음 넷이 01→04 차례로 밝아지고 주제 번호·이름이 붙는다. 왼쪽에 소개 글과 목차.',
		role: 'section',
		device: ['lines', 'layout'],
		topic: 'general',
		at: 1.5,
		span: [1.12, 2.42]
	},
	{
		study: 'f1-flow',
		n: 4,
		title: '직각 관의 공급·환수',
		what: '선이 직각으로 꺾인 관 다섯(원천 둘→저장→건물 셋)에 묶여, 관마다 공급(따뜻한 색)·환수(차가운 색) 묶음이 반대 방향으로 흐른다. 관이 원천 쪽부터 차례로 켜진다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'network',
		at: 3,
		span: [2.42, 3.72]
	},
	{
		study: 'f1-flow',
		n: 5,
		title: '한 줄이 앙상블로 갈라짐',
		what: '관측 한 줄이 "forecast issued" 시점에서 여러 미래로 갈라지는 부채꼴로 열리고, p10/p90 윤곽과 중앙값이 그 위에 그려진다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'uncertainty',
		at: 4.5,
		span: [3.72, 5.02]
	},
	{
		study: 'f1-flow',
		n: 6,
		title: '공유 모형을 지나는 전이선',
		what: '원천 건물 A–E에서 나온 선 묶음이 마름모 공유 모형으로 모였다가 새 건물로 건너가 예측선이 된다. 모형을 지나면 선 색이 은색에서 주황으로 바뀐다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'ml',
		at: 6,
		span: [5.02, 6.52]
	},
	{
		study: 'f1-flow',
		n: 7,
		title: '손실 가닥이 떨어지는 띠',
		what: '넓은 선 띠가 흐르며 주황에서 파랑으로 식고, 손실 가닥 셋이 차례로 아래로 떨어져 나가 띠가 가늘어진다. 라벨과 아래 윤곽이 따라 그려진다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'exergy',
		at: 7.3,
		span: [6.52, 8.02],
		phoneAt: 7.5
	},
	{
		study: 'f1-flow',
		n: 8,
		title: '카드에 꽂히는 선 부채꼴',
		what: '위에서 내려온 선의 부채꼴이 소프트웨어 카드 넷의 윗변에 나뉘어 꽂히고 카드와 함께 움직인다(휴대폰은 왼쪽 여백에서 카드 왼변으로).',
		role: 'list',
		device: ['lines', 'layout'],
		topic: 'general',
		at: 8.1,
		span: [8.02, 9.15],
		phoneAt: 9
	},
	{
		study: 'f1-flow',
		n: 9,
		title: '흐르는 논문 괘선',
		what: '논문 표의 줄마다 아래 괘선이 가는 선 묶음으로 천천히 흐른다. 스스로.',
		role: 'list',
		device: ['lines', 'layout'],
		topic: 'general',
		at: 9.35,
		span: [9.15, 10.75],
		phoneAt: 10.46
	},
	{
		study: 'f1-flow',
		n: 10,
		title: '링크 밑줄로 모이는 선',
		what: '화면 왼쪽 전체에서 온 선들이 "Work with betlab →" 링크 앞 한 점으로 모여 주황 밑줄이 된다(휴대폰은 위에서 떨어져 모임).',
		role: 'closing',
		device: ['lines', 'type'],
		topic: 'general',
		at: 10.35,
		span: [10.15, 11.95],
		phoneAt: 12.46
	},

	// A3 v2 — design-first revision (round 6)
	{
		study: 'a3-instrument-v2',
		n: 1,
		title: '선으로 서는 한 구역',
		what: 'A3-1과 같은 장치: 건물·냉각탑·보어홀이 빛나는 선으로 아래에서 위로 그려진다. 지지문·버튼을 걷고 헤드라인과 소속 한 줄만 남겼다.',
		role: 'hero',
		device: ['wire3d', 'lines'],
		topic: 'general',
		at: 0,
		span: [0, 0.93]
	},
	{
		study: 'a3-instrument-v2',
		n: 2,
		title: '구역에서 자라는 배관',
		what: 'A3-3의 쌍관을 라벨 없이: 건물이 물러나며 이미 옅게 있던 배관이 플랜트에서부터 밝아지고 신호가 달린다(빈 순간 없이 이어짐). 카메라가 위로 오르며 천천히 돈다. 스크롤.',
		role: 'figure',
		device: ['wire3d', 'lines'],
		topic: 'network',
		at: 1.5,
		span: [0.35, 2.32]
	},
	{
		study: 'a3-instrument-v2',
		n: 3,
		title: '지붕에서 솟는 갈래',
		what: '모든 지붕에서 선이 세 가닥씩(24가닥) 솟아 한 평면으로 휘어 들어가, 앞으로 갈수록 벌어지는 여러 갈래의 길이 된다. 스크롤하는 동안 갈래가 계속 벌어지고 사이를 옅은 면이 채운다.',
		role: 'figure',
		device: ['lines', 'wire3d'],
		topic: 'uncertainty',
		at: 2.6,
		span: [1.67, 3.64],
		phoneAt: 2.5
	},
	{
		study: 'a3-instrument-v2',
		n: 4,
		title: '한 선으로 접힘과 두 문',
		what: '갈래가 하나로 접히며 파랑에서 호박색으로 바뀌어 밝은 선 하나가 되고, 구역은 그 아래 옅게 남는다. 그 아래 마지막 한 줄과 문 두 개(Research, Join the lab). 스크롤.',
		role: 'closing',
		device: ['lines', 'wire3d'],
		topic: 'general',
		at: 3.9,
		span: [3.09, 5.14],
		phoneAt: 4
	},

	// B3 v2 — design-first revision (round 6)
	{
		study: 'b3-cinematic-v2',
		n: 1,
		title: '고층 주거지 위 추적 라벨',
		what: 'B3-1의 장치를 새 컷으로: 흐린 날 고층 주거지 위를 천천히 옆으로 도는 드론 영상(핑퐁 반복)에, 탑 A·B 라벨이 판 위에 타이핑되고 A에서 B로 호가 그려진다. 로드 뒤 스스로.',
		role: 'hero',
		device: ['video', 'lines'],
		topic: 'general',
		at: 0,
		span: [0, 1]
	},
	{
		study: 'b3-cinematic-v2',
		n: 2,
		title: '카드로 줄고 다음이 붙음',
		what: 'B3-2와 B3-5를 한 번에: 첫 영상이 80px 카드로 줄어드는 동안 다음 장면 카드가 8px 여백·48px 모서리로 들어와 반 화면 안에 전면으로 붙는다. 스크롤.',
		role: 'transition',
		device: ['video', 'layout'],
		topic: 'general',
		at: 0.5,
		span: [0, 1]
	},
	{
		study: 'b3-cinematic-v2',
		n: 3,
		title: '옥상 윤곽과 연결선',
		what: 'B3-8과 같은 장치를 숫자·꼬리표 없이: 옥상 4동의 윤곽이 차례로 그려지고 공유 모형으로 직선이 모인 뒤 새 건물로 호박색 선 하나가 건너간다. 라벨은 둘. 스크롤.',
		role: 'figure',
		device: ['video', 'lines'],
		topic: 'ml',
		at: 1.6,
		span: [1, 2.6],
		phoneAt: 1.5
	},
	{
		study: 'b3-cinematic-v2',
		n: 4,
		title: '각진 판 위 계측 라벨',
		what: '라벨 글을 모서리 없는 반투명 판(blur) 위에 올리고, 고정폭 11px 대문자 + 스스로 그려지는 작은 곡선 하나를 넣었다(B3는 그림자만). 어느 영상 위에서도 같은 모양.',
		role: 'figure',
		device: ['type', 'layout'],
		topic: 'general',
		at: 1.7,
		span: [0, 4.2],
		phoneAt: 1.5
	},
	{
		study: 'b3-cinematic-v2',
		n: 5,
		title: '굴뚝 입에서 오르는 띠',
		what: 'B3-9와 같은 장치를 % 없이: 굴뚝 입 폭에서 시작한 띠가 김을 따라 올라가며 가늘어지고 호박색에서 회색으로, 잃는 몫 셋이 옆으로 갈라지며 이름만 붙는다. 스크롤.',
		role: 'figure',
		device: ['video', 'lines'],
		topic: 'exergy',
		at: 3,
		span: [2.6, 4.2]
	},
	{
		study: 'b3-cinematic-v2',
		n: 6,
		title: '계측 행 같은 두 문',
		what: '흰 바탕에 문 둘(Research, Join)을 번호 · 가벼운 56px 이름 · 고정폭 설명 · 화살표의 행으로 두고, 위아래 1px 선이 그어지며 행이 올라온다. 화살표는 hover에 늘어난다.',
		role: 'closing',
		device: ['type', 'layout'],
		topic: 'general',
		at: 4.2,
		span: [4.2, 5]
	},

	// B3 v9 — B3 v2 with its exergy scene redrawn (2026-12-05). The other scenes are B3 v2's own
	// (B3v2-1 … B3v2-6), so only the scene that changed is listed.
	{
		study: 'b3-cinematic-v9',
		n: 1,
		title: '김 자체의 색과 판독 패널',
		what: 'B3v2-5의 띠를 걷고 김 자체에 색을 입혔다: 굴뚝 입의 김은 깊은 붉은색이고 올라가며 가장자리부터 김 본래의 회색이 된다. 색은 영상의 프레임과 함께 움직이고 불티가 김을 타고 오른다. 단계마다 이름과 계산한 값(kJ/kg)이 그 단계의 색으로 붙고, 오른쪽 위의 연기 유리 패널이 남는 몫(에너지 100 %, 엑서지 14 %)을 말한다. 스크롤.',
		role: 'figure',
		device: ['video', 'dots', 'chart'],
		topic: 'exergy',
		at: 3,
		span: [2.6, 4.2]
	},

	// F1 v2 — design-first revision (round 6)
	{
		study: 'f1-flow-v2',
		n: 1,
		title: '늘어나는 항구 흐름선',
		what: 'F1-1과 같은 장치를 더 오래: 사진이 가라앉지 않고 100%로 남은 채 천천히 다가오고, 0.3화면마다 흐름선이 한 무리씩 늘어난다. 하늘·잔잔한 물에는 선이 없다. 스크롤.',
		role: 'hero',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 0.9,
		span: [0, 1.28],
		phoneAt: 0.5
	},
	{
		study: 'f1-flow-v2',
		n: 2,
		title: '배관 사진 위 주황 선',
		what: '배관 사진이 항구 사진 위로 겹쳐 들어오고, 주황 흐름선이 관을 따라 흐른다. 선은 옛 길에서 사라지고 새 길에 나타나는 교차 페이드로 바뀐다. 스크롤.',
		role: 'figure',
		device: ['photo', 'lines'],
		topic: 'network',
		at: 2,
		span: [0.88, 2.75]
	},
	{
		study: 'f1-flow-v2',
		n: 3,
		title: '한 줄기로 묶이는 선',
		what: '선이 사진을 떠나 화면 왼쪽 전체에서 모여 가운데를 가로지르는 한 줄기가 된다. 가운데는 따뜻한 색. 스크롤.',
		role: 'transition',
		device: ['lines'],
		topic: 'general',
		at: 2.6,
		span: [2.4, 3],
		phoneAt: 2.5
	},
	{
		study: 'f1-flow-v2',
		n: 4,
		title: '화면 높이로 열리는 부채꼴',
		what: '묶인 줄기가 오른쪽에서 화면 높이 전체로 갈라진다(가운데는 따뜻하고 바깥 가닥은 식음). 선이 서로 건너지 않게 순서를 지키며 다시 길을 잡는다. F1-5의 부채꼴을 주석 없이 화면 전체로.',
		role: 'figure',
		device: ['lines'],
		topic: 'uncertainty',
		at: 3.2,
		span: [3, 4],
		phoneAt: 3
	},
	{
		study: 'f1-flow-v2',
		n: 5,
		title: '두 문의 밑줄이 되는 선',
		what: '부채꼴이 다시 오므라들어 두 문 왼쪽의 한 점으로 모이고, 위 절반은 Research, 아래 절반은 Join betlab의 밑줄이 된다. 문은 제자리에 고정되어 선이 정확히 맞는다. F1-10을 문 둘로.',
		role: 'closing',
		device: ['lines', 'type'],
		topic: 'general',
		at: 4.6,
		span: [4, 5.6],
		phoneAt: 4.47
	},

	// D3 — dots flowing in depth (round 6, successor of D2)
	{
		study: 'd3-nature',
		n: 1,
		title: '점이 되는 선명한 사진',
		what: '선명한 해 질 녘 항구 사진이 스크롤 0.3화면 안에 고운 점(칸 2.8px)으로 바뀐다. 불 켜진 창이 먼저 점이 되고 초점에서 앞선이 퍼진다.',
		role: 'hero',
		device: ['photo', 'dots'],
		topic: 'general',
		at: 0.2,
		span: [0, 0.3]
	},
	{
		study: 'd3-nature',
		n: 2,
		title: '카메라 곁을 지나는 점',
		what: '아래 줄부터 점이 떠오르고, 일부는 카메라 곁을 크고 흐리게 지나가며(피사계 심도) 사진이 흩어진다. 스크롤.',
		role: 'transition',
		device: ['dots'],
		topic: 'general',
		at: 0.6,
		span: [0.3, 0.8]
	},
	{
		study: 'd3-nature',
		n: 3,
		title: '굵은 관으로 흐르는 강',
		what: '떠오른 점이 굵은 관 모양의 강으로 모여 비틀리며 화면을 가로질러 카메라 앞까지 굽어 지나간다. 점마다 원근으로 크기가 다르다. 휴대폰은 세로로 흐른다. 스스로 흐르고 스크롤로 카메라가 움직인다.',
		role: 'figure',
		device: ['dots'],
		topic: 'general',
		at: 1,
		span: [0.8, 1.3],
		phoneAt: 1
	},
	{
		study: 'd3-nature',
		n: 4,
		title: '세 가닥으로 꼬이는 점',
		what: '강이 세 가닥으로 갈라져 먼 곳에서 카메라 쪽으로 꼬이며 다가오는 나선이 된다. 점마다 지연이 있어 모양이 물결처럼 바뀐다. 스크롤.',
		role: 'figure',
		device: ['dots'],
		topic: 'ml',
		at: 2,
		span: [1.3, 2.25]
	},
	{
		study: 'd3-nature',
		n: 5,
		title: '물결치는 점의 면',
		what: '가닥이 넓은 빛의 면으로 펼쳐져 눈높이 아래에서 물결치며 다가온다. 스크롤.',
		role: 'figure',
		device: ['dots'],
		topic: 'uncertainty',
		at: 3,
		span: [2.25, 3.2]
	},
	{
		study: 'd3-nature',
		n: 6,
		title: '한 점으로 모임과 두 문',
		what: '면이 화면 가운데로 모여 옅은 빛 덩어리가 되고, 카메라 흔들림이 멈춘 뒤 그 아래 마지막 한 줄과 문 둘(Research, Join)이 나타난다. 스크롤.',
		role: 'closing',
		device: ['dots', 'type'],
		topic: 'general',
		at: 4,
		span: [3.2, 4.2]
	}
];
