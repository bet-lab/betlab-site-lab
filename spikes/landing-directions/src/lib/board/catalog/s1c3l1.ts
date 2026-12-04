// Elements of S1 (and its revisions v2–v4), C3 and L1.
// Revisions list only what differs from S1; their numbers restart at 1.
import type { BoardElement } from '../types.js';

export const elements: BoardElement[] = [
	// ── S1 · reality dissolves into the research figure ─────────────────────────────────
	{
		study: 's1-reality',
		n: 1,
		title: '점묘 도시 여는 장면',
		what: '밤의 항구 도시 사진이 화면 전체에 굵은 점(지름 3–8px)으로 서 있고, 아래 가운데에 한 줄 문장과 괄호 스크롤 안내가 있다. 로드 때 어둠에서 유기적 덩어리로 열리고, 그 뒤 점은 제자리에 머문다.',
		role: 'hero',
		device: ['dots', 'photo'],
		topic: 'general',
		at: 0,
		span: [0, 0.3]
	},
	{
		study: 's1-reality',
		n: 2,
		title: '떠 있는 유리 내비',
		what: '위 가운데에 떠 있는 54px 유리(블러) 내비. 스크롤하면 메뉴가 접혀 작은 캡슐(betlab · Menu · Join)이 되고, 크림 구역 위에서는 크림 유리에 잉크 글자로 바뀐다.',
		role: 'nav',
		device: ['layout'],
		topic: 'general',
		at: 1,
		span: [0, 17.47]
	},
	{
		study: 's1-reality',
		n: 3,
		title: '불빛이 아홉 갈래 흐름으로',
		what: '스크롤하면 점묘 도시의 아래 줄부터 불빛 점이 떠올라 아홉 갈래 흐름으로 모여 오른쪽 한 점으로 수렴하고, 그 위에 크림 실선 아홉 개가 가운데부터 그려진다. 점은 갈래를 따라 계속 흐르고, 문장이 둘째 줄로 바뀐다.',
		role: 'transition',
		device: ['dots', 'lines'],
		topic: 'general',
		at: 1.5,
		span: [0.2, 2.5]
	},
	{
		study: 's1-reality',
		n: 4,
		title: '큰 문장과 네 주제 작은 그림',
		what: '크림 바탕에 46px 큰 문장 한 덩이, 그 아래 4열 색인에 네 주제의 작은 선 그림이 스크롤로 차례로 그려지고 점이 떨어진다. 각 그림은 아래 큰 주제 그림의 축약이다.',
		role: 'section',
		device: ['lines', 'type'],
		topic: 'general',
		at: 2.6,
		span: [2.5, 3.6],
		phoneAt: 3
	},
	{
		study: 's1-reality',
		n: 5,
		title: '사진이 앞선부터 점으로 풀림',
		what: '둥근 프레임(24px) 속 점묘 사진이 대각선으로 스며 들어오고, 고정되면 한쪽 방향의 앞선부터 점이 풀려 날아가며 흐린 바탕 사진도 같은 앞선을 따라 사라진다. 한 화면에 남은 사진·나는 점·모인 그림이 함께 보인다. 네 주제 구역마다 같은 방식이다.',
		role: 'transition',
		device: ['dots', 'photo'],
		topic: 'general',
		at: 4.2,
		span: [3.4, 4.8]
	},
	{
		study: 's1-reality',
		n: 6,
		title: '점이 달리는 배관망 그림',
		what: '배관 벽 점묘가 풀려 공급·환수 헤더, 원천(PV·히트펌프·저장조), 지중 루프, 건물 넷의 배관망이 된다. 같은 좌표로 그린 실선(SVG)이 그 위에 그려지고, 공급 점은 따뜻하게(ochre)·환수 점은 차게(슬레이트) 배관을 따라 계속 달린다. 글은 왼쪽.',
		role: 'figure',
		device: ['dots', 'lines'],
		topic: 'network',
		at: 5.2,
		span: [3.6, 6.4]
	},
	{
		study: 's1-reality',
		n: 7,
		title: '창 불빛이 예측 띠와 분포로',
		what: '사무 입면 점묘가 위에서부터 풀려, 불 켜진 창의 점이 관측점·예측 표본과 지평선의 점 히스토그램으로 모인다. 중앙선, 50/90% 띠, 밀도 곡선이 선으로 그려진다. 사진·그림은 왼쪽, 글은 오른쪽.',
		role: 'figure',
		device: ['dots', 'lines', 'chart'],
		topic: 'uncertainty',
		at: 8.3,
		span: [6.5, 9.3],
		phoneAt: 7.5
	},
	{
		study: 's1-reality',
		n: 8,
		title: '점 격자 상자 둘과 전이 호',
		what: '제어반 점묘가 풀려 건물 A의 크기가 다른 점 격자(상자)와 건물 B의 흐린 점 격자·예측 곡선이 되고, A에서 B로 점선 호가 그려져 점이 호를 따라 달린다. 소유자가 촌스럽다고 판정한 그림이다.',
		role: 'figure',
		device: ['dots', 'lines'],
		topic: 'ml',
		at: 10.8,
		span: [9.4, 12.2]
	},
	{
		study: 's1-reality',
		n: 9,
		title: '점으로 된 엑서지 띠',
		what: '냉각탑 점묘가 왼쪽부터 풀려 오른쪽으로 좁아지는 모래 같은 점 띠가 되고, 점 색이 질에 따라 붉은 갈색 → 호박 → 회청으로 바뀐다. 가는 윤곽선이 띠를 두르고 세 갈래가 아래로 떨어져 나간다(파괴된 엑서지). 소유자가 촌스럽다고 판정한 그림이다.',
		role: 'figure',
		device: ['dots', 'lines'],
		topic: 'exergy',
		at: 14,
		span: [12.3, 15.1],
		phoneAt: 13
	},
	{
		study: 's1-reality',
		n: 10,
		title: '점이 모여 지어지는 카드',
		what: '크림 바탕의 프로젝트 3열·소프트웨어 4열 카드. 카드가 화면에 들어오면 흩어진 점 구름이 날아와 카드 테두리와 작은 무늬가 되고, 선 테두리가 그려진 뒤 글이 나타난다(Canvas 2D).',
		role: 'list',
		device: ['dots', 'lines', 'layout'],
		topic: 'general',
		at: 15.4,
		span: [15.1, 15.78],
		phoneAt: 15.2
	},
	{
		study: 's1-reality',
		n: 11,
		title: '가로줄이 그려지는 논문 표',
		what: '왼쪽에 고정된 제목과 버튼, 오른쪽에 논문 8편의 표. 스크롤하면 행마다 가로줄이 그려지고 주제 색 점이 떨어지며, 행 끝의 작은 주제 그림이 그려진다.',
		role: 'list',
		device: ['lines', 'layout'],
		topic: 'general',
		at: 15.97,
		span: [15.78, 17.17],
		phoneAt: 15.32
	},
	{
		study: 's1-reality',
		n: 12,
		title: '흐름이 Join으로 모이는 끝',
		what: '어두운 합류 구역에서 여는 장면의 점 흐름이 왼쪽에서 다시 와 오른쪽의 Join 버튼으로 모여 계속 흐른다. 오른쪽 정렬 문장과 아래 3열 푸터.',
		role: 'closing',
		device: ['dots', 'type'],
		topic: 'general',
		at: 17.47,
		span: [17.17, 18.47],
		phoneAt: 18.22
	},

	// ── S1 v2 · opens on the photograph, turns into dots over 0.9 screens ───────────────
	{
		study: 's1-reality-v2',
		n: 1,
		title: '선명한 사진이 점으로 바뀜',
		what: '원본 S1-1과 다른 점: 첫 화면이 점이 아니라 선명한 사진이고, 스크롤 0.9화면 동안 불 켜진 창이 먼저 점이 된 뒤 도시 가운데에서 바깥으로 앞선이 퍼지며 사진이 S1의 점묘로 바뀐다(되돌릴 수 있음). 그 뒤 흐름은 S1-3과 같다.',
		role: 'hero',
		device: ['photo', 'dots'],
		topic: 'general',
		at: 0.45,
		span: [0, 0.9]
	},

	// ── S1 v3 · the same turn in 0.3 screens ────────────────────────────────────────────
	{
		study: 's1-reality-v3',
		n: 1,
		title: '짧은 사진→점묘 전환',
		what: '원본 S1-1과 다른 점: 선명한 사진으로 열고(S1 v2와 같은 안무), 스크롤 0.3화면 만에 창 불빛부터 점이 되어 점묘로 바뀐다. 주소에 ?turn=auto를 붙이면 로드 뒤 약 1.3초 사진을 보이다가 1.6초 동안 스스로 바뀐다.',
		role: 'hero',
		device: ['photo', 'dots'],
		topic: 'general',
		at: 0.15,
		span: [0, 0.3]
	},

	// ── S1 v4 · finer pointillism from the first frame ──────────────────────────────────
	{
		study: 's1-reality-v4',
		n: 1,
		title: '고운 점묘 첫 화면',
		what: '원본 S1-1과 다른 점: 사진 단계 없이 점묘로 열되 점이 훨씬 곱다(칸 4.4 → 2.8px, 점 약 16.5만). 하늘·물은 큰 점, 윤곽·불빛은 작은 점이라 돔·다리·창 격자가 한눈에 알아보인다. 그 뒤 흐름은 S1-3과 같다.',
		role: 'hero',
		device: ['dots', 'photo'],
		topic: 'general',
		at: 0,
		span: [0, 0.3]
	},

	// ── C3 · one bundle of 240 lines, rearranged per section ────────────────────────────
	{
		study: 'c3-editorial',
		n: 1,
		title: '선 240개의 원근 능선',
		what: '은회색 종이 위쪽 대부분을 가는 선 240개가 원근 능선(숨은선 제거)으로 채우고, 아래 가운데에 52px 범주 한 줄과 고정폭 안내가 있다. 로드 뒤 2.4초 동안 줄이 뒤에서 앞으로 그려지고, 이후 줄마다 아주 작게 숨쉰다.',
		role: 'hero',
		device: ['lines'],
		topic: 'general',
		at: 0,
		span: [0, 0.7]
	},
	{
		study: 'c3-editorial',
		n: 2,
		title: '제도 채널과 막대 헤더',
		what: '페이지 내내 고정된 0.5px 세로 제도 채널(좌우 89px 칸), 맨 위 한 줄 공지, 워드마크·메뉴와 검은 직사각형 JOIN 막대로 된 헤더. 모서리 0, 그림자 없음.',
		role: 'nav',
		device: ['layout', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 12.26]
	},
	{
		study: 'c3-editorial',
		n: 3,
		title: '겹친 부하 곡선 다발',
		what: '능선 줄들이 한 기준선으로 내려앉아 240개 하루 부하 곡선이 겹친 다발과 검은 중앙값이 된다. 왼쪽에는 sticky 리드 문장·사실과 주제 색인 01–04(링크).',
		role: 'section',
		device: ['lines', 'chart'],
		topic: 'general',
		at: 1.6,
		span: [0.25, 2.4],
		phoneAt: 1
	},
	{
		study: 'c3-editorial',
		n: 4,
		title: '선 묶음이 다시 놓임',
		what: '구역 위끝이 화면 75% → 30%를 지나는 0.45화면 동안, 같은 선 240개가 제 모양을 유지한 채 다음 그림의 자리로 옮겨 간다. 선마다 출발이 조금씩 늦고 선 안에서도 앞쪽이 먼저 움직여 묶음에 파도처럼 번진다. 구역마다 같은 장치다.',
		role: 'transition',
		device: ['lines'],
		topic: 'general',
		at: 2,
		span: [1.8, 2.45],
		phoneAt: 1.6
	},
	{
		study: 'c3-editorial',
		n: 5,
		title: '배관도를 따라 누운 선',
		what: '선들이 지구 배관망 평면도(수원 둘 × 건물 10, 수원마다 차선)를 따라 눕고, 잉크 사각 신호 12개가 배관을 달린다. PV-T·지중 루프 기호와 건물 사각이 붙는다.',
		role: 'figure',
		device: ['lines'],
		topic: 'network',
		at: 2.9,
		span: [2.4, 3.8],
		phoneAt: 2.4
	},
	{
		study: 'c3-editorial',
		n: 6,
		title: '한 줄 예측이 240개 미래로',
		what: '관측(잉크) 한 줄이 점선 경계를 지나면 구리색 예측이 되고, 스크롤하면 그 한 줄이 240개 미래로 열리며 p10–90·p25–75 띠가 함께 벌어진다.',
		role: 'figure',
		device: ['lines', 'chart'],
		topic: 'uncertainty',
		at: 4.5,
		span: [3.8, 5.2],
		phoneAt: 3.4
	},
	{
		study: 'c3-editorial',
		n: 7,
		title: '좁은 통로로 모이는 리본',
		what: '다섯 원천 건물(가는 막대)에서 나온 선 리본이 S자로 모형의 좁은 통로(위아래 헤어라인)에 모여 한 가닥이 되어 검은 새 건물에 닿는다. 구리 신호가 통로를 지나고, 스크롤하면 새 건물에서 구리색 예측 앙상블과 띠가 그려져 나온다.',
		role: 'figure',
		device: ['lines', 'chart'],
		topic: 'ml',
		at: 5.6,
		span: [5.2, 6.6],
		phoneAt: 4.5
	},
	{
		study: 'c3-editorial',
		n: 8,
		title: '동심 사분원으로 떨어지는 띠',
		what: '평행선 240개가 한 수평 띠로 흐르고, 스크롤하면 plant·storage·network·room 단계에서 아래쪽 가닥이 동심 사분원으로 꺾여 수직으로 떨어진다(30·20·15·10, 끝에 25). 위쪽 가장자리는 끝까지 곧다.',
		role: 'figure',
		device: ['lines'],
		topic: 'exergy',
		at: 7.1,
		span: [6.6, 8.0],
		phoneAt: 5.6
	},
	{
		study: 'c3-editorial',
		n: 9,
		title: '선으로 그린 소프트웨어 판',
		what: '왼쪽 소프트웨어 장부 01–04(docs 링크)와 프로젝트 자리표시 세 줄, 오른쪽 2×2 판에 선 60개씩으로 냉매 사이클(TMHP)·작은 능선(DeepTimeSeries)·엑서지 띠(enex)·문서 줄과 체크(reference-validator)가 그려진다.',
		role: 'list',
		device: ['lines', 'layout'],
		topic: 'general',
		at: 8.25,
		span: [8.0, 9.5],
		phoneAt: 5.94
	},
	{
		study: 'c3-editorial',
		n: 10,
		title: '네 주제 표장과 논문 목록',
		what: '왼쪽에 네 주제의 작은 선 표장(배관·예측 부채꼴·전이·엑서지)이 고정되어 머물고, 오른쪽으로 논문 10편 목록(주제 번호 01–04)이 지나간다.',
		role: 'list',
		device: ['lines', 'layout'],
		topic: 'general',
		at: 10,
		span: [9.5, 11],
		phoneAt: 6.84
	},
	{
		study: 'c3-editorial',
		n: 11,
		title: '낮은 지평선 능선의 끝',
		what: '표장이 화면 아래의 넓고 낮은 능선(가운데가 높은 지평선)으로 바뀌고, 그 위 가운데에 제목·문장과 검은 Join 막대, 아래에 주소와 색인 푸터가 놓인다.',
		role: 'closing',
		device: ['lines', 'type'],
		topic: 'general',
		at: 11.26,
		span: [11, 12.26],
		phoneAt: 9.26
	},

	// ── L1 · reading lens over intact photographs ───────────────────────────────────────
	{
		study: 'l1-lens',
		n: 1,
		title: '열화상 렌즈',
		what: '온전한 밤 도시 사진 위의 둥근 렌즈 안에서만 같은 장면이 열 램프(남보라→자홍→주황→연노랑)로 읽힌다. 렌즈 링에서 나온 지시선 끝에 고정폭 주석 두세 줄. 데스크톱은 커서를 따라가고, 가만히 있거나 휴대폰이면 스크롤에 따라 둥근 건물 → 다리 → 사무동으로 스스로 옮겨 간다.',
		role: 'hero',
		device: ['lens', 'photo'],
		topic: 'general',
		at: 0,
		span: [0, 1.5]
	},
	{
		study: 'l1-lens',
		n: 2,
		title: '작은 렌즈가 든 주제 타일',
		what: '검은 무대 위 네 주제 사진 타일(휴대폰 2×2)이 차례로 떠오르고, 타일마다 작은 렌즈가 열려 스크롤에 따라 그 주제의 읽기로 움직인다. 타일을 누르면 그 구역으로 가고, 마우스를 올리면 그 타일의 렌즈가 따라온다.',
		role: 'section',
		device: ['lens', 'photo', 'layout'],
		topic: 'general',
		at: 1.8,
		span: [1.5, 2.6]
	},
	{
		study: 'l1-lens',
		n: 3,
		title: '배관 위 X선 렌즈',
		what: '배관 벽 사진 위 렌즈가 사물의 윤곽선만 남긴 X선 읽기로 배관 묶음을 따라 오른쪽 아래로 지나가고, 렌즈 안에서 배관 12개의 중심선(공급 호박 6, 환수 하늘 6)이 차례로 그려지며 신호가 달린다.',
		role: 'figure',
		device: ['lens', 'photo', 'lines'],
		topic: 'network',
		at: 3.3,
		span: [2.6, 4.2]
	},
	{
		study: 'l1-lens',
		n: 4,
		title: '입면 위 예측 띠 렌즈',
		what: '사무 입면 사진의 스팬드럴을 따라 예측 한 줄(실선 과거·점선 앞)과 now 표시가 있고, 렌즈 안에서는 입면이 선화 + 불 켜진 창 3단으로 읽히며 같은 선이 p10–p90·p25–p75 띠로 벌어진다.',
		role: 'figure',
		device: ['lens', 'photo', 'chart'],
		topic: 'uncertainty',
		at: 5,
		span: [4.2, 5.9]
	},
	{
		study: 'l1-lens',
		n: 5,
		title: '탑 사이 데이터 연결선',
		what: '하늘을 배경으로 선 탑 사진에서 원천 건물 셋 위에 작은 구조 렌즈가 차례로 열려 입면을 따라 하늘색 부하 선을 보이고, 각 지붕에서 흰 연결선이 하늘 틈으로 그려져 공유 모형의 한 점으로 모이며 신호가 달린다. 이어 모형에서 유리탑으로 호박색 선이 그려진다.',
		role: 'figure',
		device: ['lens', 'photo', 'lines'],
		topic: 'ml',
		at: 6.6,
		span: [5.9, 7.1]
	},
	{
		study: 'l1-lens',
		n: 6,
		title: '유리탑 위 예측선 렌즈',
		what: '큰 렌즈가 유리탑 위로 와 구조 선화로 읽고, 렌즈 안 유리면 위에 흰 측정선 뒤로 호박색 예측선과 띠가 그려진다. 예측선은 탑에 등록돼 있어 렌즈가 그 위에 올 때만 보인다.',
		role: 'figure',
		device: ['lens', 'photo', 'chart'],
		topic: 'ml',
		at: 6.8,
		span: [6.6, 7.5],
		phoneAt: 7
	},
	{
		study: 'l1-lens',
		n: 7,
		title: '냉각탑 질 램프 렌즈',
		what: '냉각탑 사진 위 렌즈 안에서 밝기가 질 램프(진홍→호박→돌→회색 5단 + 얇은 등치선)로 읽히고, 렌즈가 탑 아래에서 연기 쪽으로 올라간다.',
		role: 'figure',
		device: ['lens', 'photo'],
		topic: 'exergy',
		at: 7.8,
		span: [7.5, 8.4]
	},
	{
		study: 'l1-lens',
		n: 8,
		title: '어두운 땅 위 엑서지 띠',
		what: '화면 아래 어두운 땅 위에 한 장의 띠가 스크롤로 왼쪽부터 드러난다. 진홍→호박→돌→회색으로 질이 떨어지고, 세 지점에서 잃는 몫이 회색 리본으로 갈라져 아래로 휘어 사라진다. 렌즈에서 띠로 점선이 내려와 그 자리의 남은 몫을 읽는다.',
		role: 'figure',
		device: ['chart', 'photo'],
		topic: 'exergy',
		at: 8.2,
		span: [7.9, 9.2],
		phoneAt: 8.4
	},
	{
		study: 'l1-lens',
		n: 9,
		title: '제어반 네 칸 소프트웨어 판',
		what: '제어반 사진 한 장(넓은 띠)이 소프트웨어 네 칸으로 나뉘고, 구조 렌즈가 스크롤로 칸을 건너가며 그 칸의 Docs가 밝아진다. 칸을 가리키면 렌즈가 그 칸에 머문다. 아래에 프로젝트 자리표시 세 줄.',
		role: 'list',
		device: ['lens', 'photo', 'layout'],
		topic: 'general',
		at: 9.7,
		span: [9.2, 10.35]
	},
	{
		study: 'l1-lens',
		n: 10,
		title: '논문 옆 둥근 읽기 창',
		what: '유일한 밝은 종이 장. 왼쪽 둥근 창(340px)에 화면 가운데 논문의 주제 장면이 그 읽기로 뜨고, 주제가 바뀌면 새 읽기가 가운데서 홍채처럼 열린다(0.75초). 오른쪽은 논문 10편 목록.',
		role: 'list',
		device: ['lens', 'photo', 'layout'],
		topic: 'general',
		at: 10.95,
		span: [10.35, 12.13],
		phoneAt: 10.23
	},
	{
		study: 'l1-lens',
		n: 11,
		title: '도시 띠 위를 지나는 렌즈',
		what: '여는 도시 사진이 넓은 띠로 돌아오고, 그 위를 구조 선화 렌즈가 스스로 천천히 지나간다. 아래에 초대 한 줄과 윤곽 알약 Join, 메뉴·연구실 열과 사진 출처.',
		role: 'closing',
		device: ['lens', 'photo'],
		topic: 'general',
		at: 12.65,
		span: [12.13, 13.17]
	}
];
