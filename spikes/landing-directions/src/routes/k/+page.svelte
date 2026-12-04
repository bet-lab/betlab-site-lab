<script lang="ts">
	// Side-by-side overview of the concept landings (rounds 3 and 4): one full-scroll recording each,
	// with a link to the live page. Recordings are private clips kept out of git (static/k/media/).
	// A revision is a separate card ("v2") next to the study it revises; the original stays as built.
	type Concept = {
		id: string;
		slug: string;
		round: 3 | 4 | 5 | 6 | 7 | 8;
		status: string;
		folded?: boolean;
		title: string;
		story: string;
		flow: string[];
	};

	// Show only studies whose route is built, so a card never points at a missing page.
	const built = new Set(
		Object.keys(import.meta.glob('/src/routes/*/+page.svelte')).map((p) => p.split('/')[3])
	);

	const all: Concept[] = [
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
			id: 'C3',
			slug: 'c3-editorial',
			round: 5,
			status: '5차 — 1차 C 계열을 랜딩 전체로',
			title: '선으로 그린 데이터',
			story: '밝은 종이 위에서 같은 선 묶음이 페이지 내내 남아 모양을 바꾼다.',
			flow: [
				'부하 곡선의 능선 → 배관망 → 예측의 부채꼴',
				'전이학습 네트워크 → 엑서지 흐름',
				'점이 아니라 또렷한 선이 움직인다'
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
			id: 'K1',
			slug: 'k1-lenses',
			round: 3,
			status: '원본 — 디테일이 모자라다는 판정을 받은 판',
			title: '한 도시, 네 개의 렌즈',
			story: '같은 도시를 네 가지 방법으로 다시 본다.',
			flow: [
				'미니어처 도시가 화면에 고정되고, 스크롤마다 렌즈가 바뀐다: 네트워크, 불확실성, 학습, 엑서지',
				'건물이 눌려 평면도가 되고 프로젝트 필지와 소프트웨어 핀이 선다',
				'어두운 구역에서 논문 판이 가로로 흐르고, 작은 도시와 합류로 끝난다'
			]
		},
		{
			id: 'K1 v2',
			slug: 'k1-lenses-v2',
			round: 3,
			status: '수정판 — 모형과 렌즈 그림의 디테일을 올림',
			title: '한 도시, 네 개의 렌즈',
			story: 'K1과 같은 이야기와 구성. 도시 모형과 네 렌즈 그림을 더 정밀하게 그렸다.',
			flow: [
				'빛과 그림자, 건물마다 다른 입면, 옥상 설비, 거리(차선·가로등·지나가는 차), 받침의 지층 단면',
				'렌즈마다 배관 굵기 위계, 구간 막대, 예측 카드, 여섯 단계 범례',
				'구성과 순서는 K1과 같다'
			]
		},
		{
			id: 'K5',
			slug: 'k5-data',
			round: 3,
			status: '원본 — 서체가 과하다는 판정을 받은 판',
			title: '데이터가 결정이 되기까지',
			story: '측정값이 모이고, 분포가 되고, 예측이 되고, 더 나은 운전이 된다.',
			flow: [
				'같은 점 수천 개가 페이지 내내 모양을 바꾼다: 글자, 측정값, 신호, 분포, 예측, 건물과 네트워크, 운전 곡선',
				'소프트웨어 판이 원근으로 겹쳤다 펼쳐진다',
				'밝은 종이 위의 논문, 호박색 합류로 끝난다'
			]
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
		{
			id: 'K2',
			slug: 'k2-scale',
			round: 3,
			status: '접음 — 공간 규모를 지나치게 강조',
			folded: true,
			title: '방에서 도시까지',
			story: '방 하나의 온도에서 도시의 에너지까지, 같은 방법이 통한다.',
			flow: [
				'스크롤이 줌아웃이다: 방, 건물, 단지, 동네, 도시. 옆의 척도 눈금이 지금 규모를 가리킨다',
				'무대가 둥근 카드로 접히고, 규모 축 위에 프로젝트와 소프트웨어가 놓인다',
				'논문은 규모별 다섯 열, 끝은 다섯 장면이 겹친 합류'
			]
		},
		{
			id: 'K4',
			slug: 'k4-masterplan',
			round: 3,
			status: '접음 — 색·디자인·서체가 취향이 아님',
			folded: true,
			title: '마스터플랜 도면',
			story: '연구실의 계획이 한 장의 큰 도면이다.',
			flow: [
				'도면 전체가 스스로 그려진 뒤, 스크롤이 카메라가 되어 네 구역으로 이동·확대한다',
				'물러나면 도면이 사이트 지도가 되고, 설비 일람표(소프트웨어)와 도면 목록(논문)으로 들어간다',
				'도면이 블록 단위로 어두워지며 표제란 푸터와 합류로 끝난다'
			]
		}
	];
	const concepts = all.filter((c) => built.has(c.slug));
	const groups = [
		{ title: '8차 — 앞선 계열을 생성 이미지·영상으로 다시 짓기', items: concepts.filter((c) => c.round === 8) },
		{ title: '7차 — 그림이 주가 되는 새 컨셉', items: concepts.filter((c) => c.round === 7) },
		{ title: '6차 — 랜딩 후보, 디자인 완성도와 임팩트만', items: concepts.filter((c) => c.round === 6) },
		{ title: '5차 — 점이 아닌 동적 그래픽', items: concepts.filter((c) => c.round === 5) },
		{ title: '4차 — 실사 점묘 계열', items: concepts.filter((c) => c.round === 4) },
		{ title: '3차 — 컨셉 넷', items: concepts.filter((c) => c.round === 3 && !c.folded) },
		{ title: '접은 컨셉', items: concepts.filter((c) => c.folded) }
	].filter((g) => g.items.length > 0);

	// Play a clip only while it is on screen.
	function playWhenVisible(video: HTMLVideoElement) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const io = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) video.play().catch(() => {});
				else video.pause();
			},
			{ threshold: 0.4 }
		);
		io.observe(video);
		return () => io.disconnect();
	}
</script>

<svelte:head>
	<title>betlab · 시안 비교</title>
</svelte:head>

<main>
	<header>
		<p class="kicker">betlab 랜딩 · 3차부터 8차</p>
		<h1>시안 전체, 처음부터 끝까지</h1>
		<p class="lead">
			각 시안의 랜딩 전체를 위에서 아래까지 스크롤한 녹화입니다(약 34초). 움직임의 결은 직접 스크롤해야
			정확하니, 마음에 드는 것은 링크로 열어 보세요. 수정판(v2)은 원본을 덮어쓰지 않고 따로 둡니다. 사진과
			영상은 임시 스톡이거나 생성물이고 그림 속 수치는 설명용입니다. 시안 화면에는 그 표시를 두지 않고, 목록은
			시안마다의 노트와 매체 기록에 있습니다.
		</p>
	</header>

	{#each groups as g (g.title)}
		<section>
			<h2 class="group">{g.title}</h2>
			<div class="grid">
				{#each g.items as c (c.id)}
					<article>
						<video
							{@attach playWhenVisible}
							src="./media/{c.slug}.mp4"
							poster="./media/{c.slug}.jpg"
							muted
							loop
							playsinline
							controls
							preload="none"
							aria-label="{c.id} {c.title} 전체 스크롤 녹화"
						></video>
						<h3><span class="n">{c.id}</span>{c.title}</h3>
						<p class="status" class:folded={c.folded}>{c.status}</p>
						<p class="story">{c.story}</p>
						<ul>
							{#each c.flow as line (line)}
								<li>{line}</li>
							{/each}
						</ul>
						<a class="open" href="../{c.slug}/">직접 스크롤해 보기</a>
					</article>
				{/each}
			</div>
		</section>
	{/each}

	<footer>
		<a href="../refs/">효과 참고 갤러리</a> · <a href="../">보드</a> · <a href="../list/">시안 전체 목록</a>
	</footer>
</main>

<style>
	:global(body) {
		margin: 0;
		background: #f4f4f1;
	}
	main {
		max-width: 1240px;
		margin: 0 auto;
		padding: 48px 16px 96px;
		color: #141414;
		font:
			16px/1.55 system-ui,
			-apple-system,
			'Apple SD Gothic Neo',
			sans-serif;
		word-break: keep-all;
		overflow-wrap: anywhere;
	}
	.kicker {
		margin: 0;
		color: #6a6a66;
		font-size: 14px;
	}
	h1 {
		margin: 4px 0 12px;
		font-size: clamp(28px, 5vw, 44px);
		line-height: 1.15;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	.lead {
		max-width: 64ch;
		margin: 0;
		color: #3c3c39;
	}
	section {
		margin-top: 56px;
	}
	.group {
		margin: 0 0 20px;
		padding-bottom: 8px;
		border-bottom: 1px solid #cfcfca;
		font-size: 17px;
		font-weight: 600;
		line-height: 1.3;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 520px), 1fr));
		gap: 48px 24px;
	}
	article {
		min-width: 0;
	}
	video {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		background: #111;
		border: 1px solid #cfcfca;
	}
	h3 {
		display: flex;
		gap: 10px;
		align-items: baseline;
		margin: 14px 0 4px;
		font-size: 22px;
		font-weight: 600;
		line-height: 1.3;
	}
	.n {
		flex: none;
		color: #a0481c;
		font:
			600 15px/1 ui-monospace,
			Menlo,
			monospace;
	}
	.status {
		margin: 0 0 6px;
		color: #a0481c;
		font-size: 14px;
	}
	.status.folded {
		color: #6a6a66;
	}
	.story {
		margin: 0 0 8px;
		font-weight: 600;
	}
	ul {
		margin: 0 0 12px;
		padding-left: 1.1em;
		color: #3c3c39;
	}
	li {
		margin: 2px 0;
	}
	a {
		color: #141414;
		text-underline-offset: 3px;
	}
	.open {
		display: inline-block;
		padding: 8px 14px;
		background: #141414;
		color: #fff;
		text-decoration: none;
	}
	a:focus-visible,
	video:focus-visible {
		outline: 2px solid #a0481c;
		outline-offset: 2px;
	}
	footer {
		margin-top: 64px;
		color: #6a6a66;
		font-size: 14px;
	}
</style>
