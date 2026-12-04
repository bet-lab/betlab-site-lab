// Round 7 concept candidates, shown to the owner BEFORE anything was built. The owner then asked for
// all five to be built; `slug` is the route of the study that came out of each. Each has one generated
// mood image (not a design, only the feeling), the scroll journey in words, and private screen
// recordings of the reference sites whose KIND of structure or motion it borrows. Media files live
// in static/concepts-7/media/ and are kept out of git.

export type Clip = {
	id: string;
	site: string;
	url: string;
	/** What to watch for in the recording. */
	watch: string;
};

export type Concept = {
	id: string;
	/** Route of the study built from this concept. */
	slug: string;
	title: string;
	idea: string;
	/** `held` = shown apart from the main candidates, with the reason in `risk`. */
	held?: boolean;
	see: string;
	scroll: string;
	borrow: string;
	media: string;
	cost: string;
	risk: string;
	moodAlt: string;
	clips: Clip[];
};

export const concepts: Concept[] = [
	{
		id: 'M1',
		slug: 'm1-material',
		title: '하나의 형태, 여러 재질',
		idea: '건물 덩어리 하나가 끝까지 화면에 남고, 재질만 바뀐다.',
		see: '밝고 부드러운 스튜디오 공간 한가운데에 건물 덩어리 하나가 떠 있습니다. 페이지 내내 이 하나만 봅니다.',
		scroll:
			'형태는 제자리에서 천천히 돌고, 장이 바뀔 때마다 재질이 바뀝니다. 콘크리트 → 속이 비치는 유리(안의 격자가 따뜻하게 빛남) → 가는 선의 그물 → 빛의 가닥으로 풀림 → 다시 단단한 덩어리. 배경의 빛도 재질을 따라 바뀝니다. 글은 형태 옆의 작은 한 줄뿐입니다.',
		borrow:
			'BlueYard — 물체 하나가 페이지 끝까지 남아 장마다 재질만 바뀌는 구조와, 은은히 빛나는 배경. 구 모양, 사탕색 팔레트, 미러볼은 가져오지 않습니다.',
		media:
			'Magnific으로 같은 형태의 재질별 렌더 5장과 재질 사이를 잇는 전환 영상 4편을 만들어, 스크롤 위치에 맞춰 프레임을 넘깁니다.',
		cost: '이미지 약 11장(2k) + 영상 4~6편 · 최대 약 18,500 크레딧',
		risk: '건물 하나로 좁게 읽힐 수 있어 형태를 추상적인 덩어리로 둡니다. 전환 영상의 품질이 결과를 좌우합니다.',
		moodAlt:
			'밝은 스튜디오 공간에 떠 있는 세 단의 건물 덩어리. 왼쪽은 콘크리트, 가운데는 안의 격자가 따뜻하게 빛나는 유리, 오른쪽 끝은 빛의 가닥으로 풀린다.',
		clips: [
			{
				id: 'blueyard',
				site: 'BlueYard',
				url: 'https://blueyard.com',
				watch: '구 하나가 끝까지 남고 장마다 재질과 배경의 빛이 바뀐다.'
			}
		]
	},
	{
		id: 'H1',
		slug: 'h1-haze',
		title: '안개 속의 세계',
		idea: '하나로 이어진 안개 속을 카메라가 천천히 지나간다.',
		see: '옅은 안개가 화면을 채웁니다. 가까운 건물의 옥상 설비와 입면만 또렷하고, 다른 건물들은 안개 속에서 흐릿하게 떠오릅니다. 건물 사이를 가는 빛줄이 잇습니다.',
		scroll:
			'페이지가 내려가는 대신 카메라가 안개 속을 나아갑니다. 장면이 끊기지 않습니다. 하나가 안개에 가라앉으면 다음이 떠오릅니다(옥상 설비 → 불 켜진 창 → 거리 → 기계실 배관). 빛줄은 스크롤을 따라 그려지며 다음 장면으로 시선을 이끕니다. 글은 안개의 빈 곳에 작게 놓입니다.',
		borrow:
			'Montfort — 구름 속 하나의 세계를 카메라가 지나가고, 글이 빈 곳에 작은 섬처럼 놓이는 구성. 대문자 서체, 강철빛 파랑 일색, 번호 마름모는 가져오지 않습니다.',
		media:
			'Magnific으로 같은 안개 톤의 장면 4~5장을 만들고 깊이 지도를 뽑아, WebGL에서 시차와 안개 층을 입힙니다. 빛줄은 코드로 그립니다. 영상 생성 없이도 되고, 한두 편을 더하면 움직임이 풍부해집니다.',
		cost: '이미지 약 11장(2k) + 깊이 지도 5장(선택: 영상 2편) · 최대 약 1,500 크레딧(영상을 쓰면 7,100)',
		risk: '도시를 내려다보는 그림이라 공간 규모 이야기로 읽힐 수 있습니다. 줌아웃 없이 같은 높이에서 옆으로만 움직이게 짓습니다.',
		moodAlt:
			'짙은 안개 위로 솟은 건물의 옥상 설비와 유리 입면. 멀리 다른 건물들이 흐릿하게 보이고 가는 빛줄이 옥상들을 잇는다.',
		clips: [
			{
				id: 'montfort',
				site: 'Montfort',
				url: 'https://mont-fort.com',
				watch: '구름 속을 끊김 없이 지나가고, 글이 빈 곳에 작게 놓인다.'
			}
		]
	},
	{
		id: 'O1',
		slug: 'o1-objects',
		title: '표본실',
		idea: '연구실이 다루는 것들이 같은 크기의 흰 표본으로 떠 있다.',
		see: '커튼월 조각, 히트펌프, 단열 벽의 단면, 태양광, 배관과 밸브, 도시 블록. 모두 흰 모형 재질이고 모두 같은 크기입니다. 센서 하나와 도시 한 블록이 같은 무게로 놓입니다.',
		scroll:
			'표본들이 깊이를 두고 흘러 지나갑니다(가까운 것만 또렷). 하나가 앞으로 나와 돌면 작은 계측 표지가 붙습니다. 이어 표본들이 한 벽의 격자로 정렬되고, 마지막에 하나가 분해되어 속을 보입니다.',
		borrow:
			'Analogue — 글보다 물체가 먼저 나오고, 회색 무대 위의 스튜디오 렌더가 화면을 채우는 구성. ON.energy에서는 단색 렌더 위로 카메라가 물러나며 전체가 드러나는 움직임만 빌립니다. 제품 판매 구성(가격, 리뷰)은 가져오지 않습니다.',
		media:
			'Magnific으로 같은 재질·조명의 표본 12~16개를 만들고 배경을 지워, WebGL에서 깊이에 따라 놓습니다. 분해 장면은 영상 1편입니다.',
		cost: '이미지 약 20장(2k) + 영상 1~2편 · 최대 약 8,500 크레딧',
		risk: '제품 카탈로그처럼 차갑게 보일 수 있습니다. 표지와 움직임의 정밀함으로 계측하는 연구실이 읽히게 해야 합니다.',
		moodAlt:
			'옅은 회색 스튜디오 공간에 떠 있는 흰 모형들: 커튼월 조각, 히트펌프, 단열 벽 단면, 태양광, 배관과 밸브, 작은 도시 블록.',
		clips: [
			{
				id: 'analogue',
				site: 'Analogue',
				url: 'https://www.analogue.co',
				watch: '물체가 떠 있는 첫 화면과, 회색 무대의 렌더가 글보다 먼저 나오는 구성.'
			},
			{
				id: 'onenergy',
				site: 'ON.energy',
				url: 'https://on.energy',
				watch: '단색 렌더 위로 카메라가 물러나며 장비 하나가 장비의 들판이 된다.'
			}
		]
	},
	{
		id: 'W1',
		slug: 'w1-weave',
		title: '입면에서 직물로',
		idea: '창마다 붙은 표지에서 색실이 풀려 나와 데이터 직물로 짜인다.',
		see: '따뜻한 빛을 받은 건물 입면 사진이 크게 걸려 있고, 창마다 작은 흰 표지가 붙어 있습니다. 옆에는 빈 틀이 하나 있습니다.',
		scroll:
			'표지에서 색실이 풀려 나와 틀로 건너가 한 올씩 짜입니다. 창 하나가 실 한 올이고, 무늬가 그 창의 기록입니다. 다른 장면(실내, 기계실, 거리)에서도 실이 나와 같은 직물에 합쳐지고, 끝에는 직물이 화면을 채웁니다.',
		borrow:
			'Artificial Societies — 꿀빛 건축 사진 위의 작은 사각 표지, 액자에 든 직물 같은 그림, 넓은 여백과 차분한 세리프. 사진과 직물을 실로 잇는 것은 betlab 쪽에서 더한 것입니다.',
		media:
			'건축 사진은 Magnific 스톡(실사)에서 찾고 모자라면 생성합니다. 실과 직조는 코드로 그립니다. 선이 움직이는 벡터 그래픽이라 영상 생성이 필요 없습니다.',
		cost: '스톡 4~6장(+ 생성 3장) · 최대 약 700 크레딧',
		risk: '재료가 선이라 C3(선으로 그린 데이터), F1(흐름선)과 겹쳐 보일 수 있습니다. 색실의 직조와 따뜻한 갤러리 톤으로 달라야 합니다. 세리프 서체는 이 시안들에서 처음입니다.',
		moodAlt:
			'흰 벽에 걸린 건물 입면 사진과 직물 액자. 창마다 붙은 흰 표지에서 붉은색, 남색, 황토색 실이 나와 오른쪽 직물의 물결무늬로 짜인다.',
		clips: [
			{
				id: 'societies',
				site: 'Artificial Societies',
				url: 'https://societies.ai',
				watch: '건축 사진 위의 작은 사각 표지와, 액자에 든 직물 같은 그림.'
			}
		]
	},
	{
		id: 'P1',
		slug: 'p1-print',
		title: '겹치는 인쇄면',
		idea: '사진이 한 가지 잉크색의 망점 인쇄물이 되어 서로 겹친다.',
		held: true,
		see: '코발트색 도시 항공사진, 주홍색 기계실, 먹색 유리 입면. 사진마다 잉크 한 색으로 거칠게 찍힌 인쇄물이 되어 종이처럼 놓입니다.',
		scroll:
			'인쇄면이 한 장씩 미끄러져 들어와 겹치고, 겹친 자리는 색이 섞입니다. 작은 창이 열려 전면 영상으로 커지고, 망점이 고와지며 원래 사진이 드러납니다.',
		borrow:
			'Inferact — 거친 단색 사진 인쇄. THE1 — 고정된 색면이 서로 밀며 겹치는 움직임과, 작은 창이 전면으로 커지는 전환. THE1의 포스터 크기 글자와 Inferact의 청사진 도해는 가져오지 않습니다.',
		media: 'Magnific 스톡 사진·영상(실사)을 받아, 망점과 단색 처리는 코드(셰이더)로 합니다.',
		cost: '스톡 6건 안팎 · 최대 약 900 크레딧',
		risk: '가장 그래픽적이고 색이 강해 취향이 갈립니다(3차의 K4가 색과 스타일 때문에 접혔습니다). 그래서 후보 넷과 따로 두었습니다.',
		moodAlt:
			'미색 바탕에 겹쳐 놓인 세 장의 단색 망점 인쇄물: 파란 도시 항공사진, 주홍 배관과 밸브, 먹색 유리 건물. 노란 색면과 작은 점.',
		clips: [
			{
				id: 'the1',
				site: 'THE1',
				url: 'https://the1.amsterdam',
				watch: '고정된 색면이 한 장씩 밀려 들어와 겹친다(큰 글자는 따르지 않음).'
			},
			{
				id: 'inferact',
				site: 'Inferact',
				url: 'https://inferact.ai',
				watch: '거친 단색으로 찍은 사진의 질감(도해는 따르지 않음).'
			}
		]
	}
];
