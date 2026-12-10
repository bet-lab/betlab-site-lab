// dartwork's second round of reference sites (part of the hub's one list, index.ts), gathered to
// study how a landing carries one piece through the whole scroll: the seams between scenes, and
// whether a device keeps going to the end instead of stacking sections. The text of each is written
// from first-pass notes on the sites' scroll frames; the frames are media kept outside git.
import type { RefMedia, SiteRef } from '../types.js';

/** Twelve scroll frames, evenly spaced from the first screen to the end (<slug>/00.webp … 11.webp),
 * with a small copy of each for the strip (t00.webp …); the first small one is its picture, or the
 * one named when the first screen says nothing of the site (a black intro, an empty stage). */
const frames = (slug: string, picture = 0): RefMedia => ({
	dir: `sites/dartwork/refs/media/${slug}`,
	poster: `t${String(picture).padStart(2, '0')}.webp`,
	stills: Array.from({ length: 12 }, (_, i) => {
		const n = String(i).padStart(2, '0');
		return { file: `${n}.webp`, thumb: `t${n}.webp` };
	})
});

export const items: SiteRef[] = [
	{
		kind: 'site',
		slug: 'oryzo',
		name: 'Oryzo',
		url: 'https://oryzo.ai/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'A' },
		media: frames('oryzo'),
		notes: {
			'와우 순간': '코르크 코스터 하나가 작업 매트 위 사진에서 열화상 색의 작업대, 워드마크의 O를 이루는 윤곽 도식, 흑백 매크로, 낙하 시험으로 차례로 모습을 바꾼다.',
			'이음매': '같은 코스터가 손 위, 옷 위, 주머니 속, 컵 밑으로 자리를 옮기며 장면을 잇는다. 장면마다 맥락과 표현은 달라도 물건 하나가 끝까지 꿴다.',
			'끝까지 가는가': '끝까지 간다. 사양 비교표까지 같은 코스터와 어두운 갈색 톤이 이어지고, 마지막 연락 장면은 소재만 커피콩으로 바뀐다.',
			'가져올 것': '한 대상을 사진, 열 시각화, 선 도식, 시험, 사양표로 바꿔 가며 끝까지 끄는 구성. 여러 공학 분야를 같은 대상을 검사하는 방식의 차이로 보일 수 있다.',
			'두고 올 것': '장면마다 바탕색과 서체 연출을 크게 바꾸는 것(무지개 테두리, 보라 열화상, 큰 그림자 글자). 대상이 꿰어 주지 않으면 조각나 보인다.'
		},
		scores: { continuity: 5, fit: 4 }
	},
	{
		kind: 'site',
		slug: 'dogstudio',
		name: 'Dogstudio',
		url: 'https://dogstudio.co/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'A' },
		media: frames('dogstudio'),
		notes: {
			'와우 순간': '보랏빛 안개 속에 3D 늑대 조각이 서 있다. 프로젝트 목록에서 행이 바뀔 때마다 늑대가 금빛, 푸른 반투명으로 재질을 바꾸고 배경색도 따라 바뀐다.',
			'이음매': '늑대 하나가 첫 화면부터 푸터까지 남는다. 제목이 빠지면 늑대가 자세를 바꾸며 내려오고, 가는 빨간 사선이 여러 장면을 가로지른다.',
			'끝까지 가는가': '끝까지 간다. 늑대와 색조, 사선이 도시 이름과 연락처가 놓인 푸터까지 배경으로 남는다.',
			'가져올 것': '대상 하나를 페이지 전체의 배경 주인공으로 두고, 목록에서 고른 분야에 따라 그 대상의 재질과 색만 바꾼다. 푸터에서도 끄지 않는다.',
			'두고 올 것': '늑대 같은 마스코트와 도발적인 카피. 공학 집단의 일과 관계없는 상징이라 근거 없는 장식이 된다.'
		},
		scores: { continuity: 5, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'endurosat',
		name: 'EnduroSat',
		url: 'https://www.endurosat.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'A' },
		media: frames('endurosat'),
		notes: {
			'와우 순간': '검은 우주에 지구가 떠오르고, 위성 사진 조각이 흩어져 큰 숫자 하나를 둘러싼다. 조각들이 다시 모여 구가 되면 숫자도 함께 바뀐다.',
			'이음매': '첫 화면 뒤에 수치 띠와 뉴스 목록이 한 번 끼고, 그다음부터는 같은 우주 공간에서 지구, 숫자, 위성, 위성 사진이 차례로 이어진다. 문제, 수치, 비전, 제품, 결과물의 순서가 분명하다.',
			'끝까지 가는가': '위성 사진 한 장을 크게 보인 뒤 곧바로 일반 푸터로 떨어진다. 서사가 짧아 끊기지는 않지만 연락 장면이 없다.',
			'가져올 것': '문제 한 문장, 수치 하나, 비전 한 문장을 같은 배경 공간에 차례로 띄우고, 결과물을 그대로 크게 보여 증거로 쓰는 순서.',
			'두고 올 것': '서사의 끝을 일반 푸터로 바로 떨구는 것. 연락으로 넘어가는 마지막 장면이 없다.'
		},
		scores: { continuity: 4, fit: 5 }
	},
	{
		kind: 'site',
		slug: 'activetheory',
		name: 'Active Theory',
		url: 'https://activetheory.net/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'B' },
		media: frames('activetheory'),
		notes: {
			'와우 순간': '어둠 속 작은 고리가 입체가 되어 입자 숲으로 열린다. 그 숲에 선 유리 기둥 둘레로 작업 사례가 유리판이 되어 하나씩 앞으로 온다.',
			'이음매': '카메라가 한 공간을 지나간다. 첫 화면의 고리 아이콘이 입체가 되고 그 안의 숲으로 들어간 뒤, 같은 공간에 기둥과 사례 카드가 놓인다. 사례도 그 공간의 물체라 톤이 끊기지 않는다.',
			'끝까지 가는가': '끝까지 간다. 같은 공간, 같은 입자, 같은 카드가 이어지고 꺼지는 곳이 없다. 다만 연락이나 끝 화면 없이 카드 회전만 계속된다.',
			'가져올 것': '작업 사례를 따로 섹션으로 빼지 않고 같은 3D 공간 안의 물체로 둔다. 첫 화면의 작은 상징이 끝까지 공간의 축으로 남는다.',
			'두고 올 것': '카드 위 글자를 흐물거리는 셰이더로 일그러뜨리는 연출. 읽기를 해치고, 공학 외주 회사에는 과하다.'
		},
		scores: { continuity: 5, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'immersive-g',
		name: 'Immersive Garden',
		url: 'https://immersive-g.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'B' },
		media: frames('immersive-g'),
		notes: {
			'와우 순간': '회색 석고 부조 같은 바탕이 페이지 전체에 깔린다. 꽃, 가지, 용, 새 같은 형상이 종이에서 솟은 듯한 그 표면 위에 프로젝트 영상 창과 세리프 문단이 번갈아 놓인다.',
			'이음매': '바탕의 부조 형상이 스크롤에 따라 계속 바뀌어, 한 표면 위를 카메라가 지나가는 것처럼 보인다. 창과 문단은 좌우로 자리를 바꾸며 지그재그로 읽히고, 장면 사이 경계선이 없다.',
			'끝까지 가는가': '끝까지 간다. 부조 바탕과 세리프 문단의 톤이 마지막까지 같고, 중간에 다른 블록이 끼지 않는다.',
			'가져올 것': '페이지 전체를 끊김 없는 표면 하나로 깔고 사례를 그 위에 뜬 작은 창으로 띄운다. 사례 매체의 톤이 제각각이어도 바탕이 흐름을 붙잡는다.',
			'두고 올 것': '꽃과 동물 부조 그 자체. 공학 내용과 무관하니, 빌린다면 표면을 그 분야의 물리(유동, 등고선, 격자)로 바꿔야 한다.'
		},
		scores: { continuity: 5, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'opal',
		name: 'Opal',
		url: 'https://opalcamera.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'B' },
		media: frames('opal'),
		notes: {
			'와우 순간': '작업대를 위에서 내려다본 영상(부품, 시제품, 움직이는 손)이 배경에 깔리고 그 위로 긴 편지 글이 흐른다. 끝에서는 점으로 찍은 거대한 "opal" 워드마크가 떠오른다.',
			'이음매': '배경 영상은 고정된 채 글만 위로 흐른다. 영상이 점점 어두워지면 검은 화면에 점 워드마크가 떠올라 화면을 채운다. 어두워짐이 영상과 워드마크를 잇는다.',
			'끝까지 가는가': '끝까지 간다. 영상, 어두워짐, 점 워드마크, 푸터가 한 줄로 이어지고 중간에 다른 블록이 하나도 없다.',
			'가져올 것': '페이지 전체를 장면 하나와 글 하나로 짓고, 페이드아웃 뒤 워드마크로 닫는다. 작업대 부감처럼 일하는 자리 한 장면을 배경으로 쓴다.',
			'두고 올 것': '긴 본문을 배경 영상 위에 그대로 얹는 것. 밝은 부품 위의 작은 흰 글은 잘 읽히지 않는다.'
		},
		scores: { continuity: 5, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'k2space',
		name: 'K2 Space',
		url: 'https://www.k2space.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'C' },
		media: frames('k2space'),
		notes: {
			'와우 순간': '용접 불꽃 위 큰 제목 "Build Bigger"로 연다. 어두운 우주에서 지구가 떠오르면 그 둘레로 LEO, MEO, GEO 궤도선이 그려지고 각도가 바뀐다.',
			'이음매': '위성과 지구 가장자리에서 시작해, 번호 목록 위로 지구 곡선이 남았다가 지구가 다시 솟아 궤도 도식이 된다. 지구 하나가 중반을 꿴다. 앞쪽 공장 장면은 섹션을 쌓은 구성에 가깝다.',
			'끝까지 가는가': '궤도 도식 뒤 위성 표면 위 인용까지 검은 우주 톤이 이어진다. 뉴스 카드에서 장치가 꺼지지만 톤은 끝까지 어둡다.',
			'가져올 것': '실사 지구에 선을 얹어 궤도 도식으로 바꾸는 전환. 검은 바탕 한 톤으로 사진, 도식, 인용을 모두 받는다.',
			'두고 올 것': '전체 화면 장면들 사이에 액자에 갇힌 공장 사진 카드를 끼우는 것. 흐름이 거기서 끊긴다.'
		},
		scores: { continuity: 4, fit: 5 }
	},
	{
		kind: 'site',
		slug: 'hadrian',
		name: 'Hadrian',
		url: 'https://www.hadrian.co/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'C' },
		media: frames('hadrian'),
		notes: {
			'와우 순간': '남색 바탕의 판 안에 가는 청색 선과 노란 강조선으로 그린 공장 와이어프레임이 들어 있다. 이어 공장 사진 위로 "Production On-Demand"가 놓인다.',
			'이음매': '와이어프레임 판이 위로 빠지면서 공장 실사가 아래에서 들어와 도면과 실물이 한 쌍으로 읽힌다. 가운데는 사진 패널이 쌓이고, 마지막 채용 판의 배경에 와이어프레임 기계가 다시 나온다.',
			'끝까지 가는가': '남색, 노랑, 고정폭 라벨의 톤은 끝까지 같다. 와이어프레임은 처음과 끝에만 나와 앞뒤를 묶고, 중간은 사진 패널이 채운다.',
			'가져올 것': '같은 대상을 선 도면과 실사로 번갈아 보여 설계와 실물을 서사로 쓴다. 첫 화면의 도면을 마지막 연락 판의 배경으로 다시 불러 앞뒤를 묶는다.',
			'두고 올 것': '흐르는 반복 문구 띠. 흔한 장식이고 내용을 말하지 않는다.'
		},
		scores: { continuity: 3, fit: 5 }
	},
	{
		kind: 'site',
		slug: 'cfs',
		name: 'Commonwealth Fusion Systems',
		url: 'https://cfs.energy/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'C' },
		media: frames('cfs'),
		notes: {
			'와우 순간': '핵융합 자석 부품의 금속 실사가 첫 화면을 채운다. 뒤에서는 실사 사진 옆에 같은 부품의 가는 투시 선화가 붙어 함께 움직인다.',
			'이음매': '첫 화면 사진이 위 띠로 줄어들며 베이지 바탕이 올라온다. 큰 사진, 작은 사진, 선 도면이 한 묶음으로 스크롤되고, 남색 인용 카드의 색이 그대로 남색 푸터로 내려앉는다.',
			'끝까지 가는가': '베이지, 남색, 주황 포인트와 고정폭 소제목은 끝까지 같다. 선 도면은 사진 묶음 구간에서만 쓰이고, 사람 사진과 인용 카드부터는 꺼진다.',
			'가져올 것': '실사 사진 옆에 같은 대상의 선 도면을 짝지어 엔지니어링을 보인다. 인용 카드의 색을 푸터 색으로 이어 끝을 한 덩어리로 닫는다.',
			'두고 올 것': '사진 사이에 장문 단락 두 단을 끼우는 것. 흐름이 거기서 읽기 과제로 멈춘다.'
		},
		scores: { continuity: 3, fit: 5 }
	},
	{
		kind: 'site',
		slug: 'breakthrough',
		name: 'Breakthrough Energy',
		url: 'https://www.breakthroughenergy.org/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'D' },
		media: frames('breakthrough'),
		notes: {
			'와우 순간': '형광 연두 전면 바탕에 꽃 모양 로고와 "Energy is prosperity"가 놓인다. 뒤에서는 분야 이름이 연두색 큰 글자로 실사 사진 위에 하나씩 올라온다.',
			'이음매': '분야 장면은 같은 틀(큰 글자와 사진 한 장)에 이름과 사진만 바뀌며 넘어간다. 연두색이 로고 화면에서 원 도식, 푸터까지 장면들을 묶는다.',
			'끝까지 가는가': '형광 연두는 푸터의 한 칸까지 이어진다. 큰 글자와 사진 틀은 분야 장면에서, 원 도식은 그 뒤에서 끝나고 푸터는 평범하다.',
			'가져올 것': '분야를 같은 틀에 이름과 사진만 바꿔 차례로 넘기는 구조. 여러 공학 분야를 다루는 랜딩에 바로 맞고, 강한 단색 하나가 처음부터 푸터까지 장면을 묶는다.',
			'두고 올 것': '사진을 낱말 사이에 끼운 겹침. 글자가 사진에 가려 일부 낱말이 잘린다.'
		},
		scores: { continuity: 3, fit: 4 }
	},
	{
		kind: 'site',
		slug: 'helsing',
		name: 'Helsing',
		url: 'https://helsing.ai/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'D' },
		media: frames('helsing'),
		notes: {
			'와우 순간': '물속 실사 위에 화면 폭을 채운 "MILITARY AI"로 연다. 이어 어두운 격납고와 조명 띠 속에서 제품마다 기체 실사가 한 장면씩 선다.',
			'이음매': '거대한 글자가 위로 밀려 다음 장면 위의 띠로 남는다. 그 뒤로는 장면이 아래에서 올라와 앞 장면을 덮고, 모든 장면이 어둠 속 조명 한 줄기(흰빛, 붉은빛)라는 같은 조명 문법을 쓴다.',
			'끝까지 가는가': '어두운 시네마 톤은 제품 장면 끝까지 이어지다가, 채용과 뉴스룸, 푸터에서 밝은 베이지로 바뀌며 꺼진다.',
			'가져올 것': '장면마다 대상은 달라도 어둠과 조명 한 줄기라는 같은 촬영 문법을 지켜 서로 다른 제품을 한 편처럼 잇는다. 여러 분야를 차례로 보일 때 쓸 수 있다.',
			'두고 올 것': '군사적이고 위협적인 무드, 그리고 끝에서 갑자기 밝은 베이지로 톤을 바꾸는 것.'
		},
		scores: { continuity: 4, fit: 4 }
	},
	{
		kind: 'site',
		slug: 'varda',
		name: 'Varda',
		url: 'https://www.varda.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'D' },
		media: frames('varda'),
		notes: {
			'와우 순간': '지형, 사진, 영상을 모두 남색과 주황 2도로 눌렀다. 지형 부조 위의 "Space born, Earth bound"부터 캡슐, 공장, 작업자 사진까지 출처가 달라도 한 톤이다.',
			'이음매': '가는 격자선 위에 칸들이 퍼즐처럼 맞물려 쌓인다. 앞 칸이 끝나는 선에서 다음 칸이 시작해 화면 전체가 한 장의 배치도처럼 이어진다. 장면이 모양을 바꾸지는 않는다.',
			'끝까지 가는가': '끝까지 간다. 2도 톤이 남색 푸터까지 유지되고 꺼지는 곳이 없다. 다만 첫 화면 뒤로는 서사의 강약이 평탄하다.',
			'가져올 것': '모든 사진과 영상을 같은 2도로 눌러 톤을 맞춘다. 출처가 다른 증거 사진과 제품 화면도 한 판에 들어가고, 가는 격자선이 모든 칸을 하나로 묶는다.',
			'두고 올 것': '같은 크기의 칸이 되풀이되어 첫 화면 뒤로는 끝까지 강약 없이 평탄한 리듬.'
		},
		scores: { continuity: 3, fit: 5 }
	},
	{
		kind: 'site',
		slug: 'daylight',
		name: 'Daylight',
		url: 'https://daylightcomputer.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'E' },
		media: frames('daylight'),
		notes: {
			'와우 순간': '흰 벽에 나뭇잎 그림자가 진 햇빛으로 연다. 밤 장면에서는 검은 화면에 기기 화면만 주황으로 빛나고("Goodbye, blue light"), 끝은 해 질 녘의 주황빛 사진에 물든다.',
			'이음매': '빛이 이음매다. 낮의 햇빛과 잎 그림자가 장면마다 이어지다가 호박색 화면, 밤의 주황 화면 빛, 노을 푸터로 하루가 흐른다. 물체가 변하지는 않지만 빛의 색과 방향이 한 줄로 이어진다.',
			'끝까지 가는가': '끝까지 간다. 빛 장치가 푸터까지 이어지고 푸터도 노을 사진 위에 놓였다. 언론 로고 줄이 톤을 잠깐 끊는다.',
			'가져올 것': '빛의 색과 시간대 하나를 처음부터 푸터까지 끌고 가 장면을 묶는다. 효과가 중간에 꺼지지 않게 하는 가장 가벼운 방법이고, 푸터는 마지막 장면 사진 위에 얹는다.',
			'두고 올 것': '계속 떠 있는 뉴스레터 창과 주문 버튼. 소비자 상품 판매의 관행이다.'
		},
		scores: { continuity: 4, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'zipline',
		name: 'Zipline',
		url: 'https://www.flyzipline.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'E' },
		media: frames('zipline'),
		notes: {
			'와우 순간': '하늘로 손을 뻗는 "LOOK UP" 영상으로 연다. 아주 굵은 압축 산세리프 제목이 사진 옆에서 차례로 바뀌고, 마름모로 잘라 낸 가족 사진이 이어진다.',
			'이음매': '왼쪽 사진은 바뀌고 오른쪽 굵은 제목만 갈아 끼우는 고정 분할로 넘어간다. 첫 장면의 위를 보는 몸짓이 마지막 장면의 하늘 사진과 위를 보는 사람들로 돌아와 끝을 닫는다.',
			'끝까지 가는가': '끝까지 간다. 굵은 제목 장치가 마지막 화면 "ZIPLINE. MOMENTS MATTER."까지 이어지고, 푸터도 그 사진 위에 얹혀 있다.',
			'가져올 것': '첫 장면의 몸짓이나 모티프를 마지막 연락 장면에서 다시 보여 수미상관으로 닫는다. 연락 섹션이 결말이 되고, 푸터는 마지막 장면 사진 위에 얹는다.',
			'두고 올 것': '소비자 광고식 큰 구호와 라이프스타일 사진 톤. 공학 외주 집단의 목소리와 맞지 않는다.'
		},
		scores: { continuity: 4, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'figure',
		name: 'Figure',
		url: 'https://www.figure.ai/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'E' },
		media: frames('figure'),
		notes: {
			'와우 순간': '흑백 톤의 로봇 몸체 극단 클로즈업으로 연다. 해 질 녘 집과 수영장에 선 로봇을 지나면 로봇의 검은 얼굴이 정면으로 화면을 채우고, 그 얼굴이 흐려지며 큰 "FIGURE" 워드마크와 메뉴가 나타난다.',
			'이음매': '영상 패널이 한 장씩 위로 쌓이고 다음 패널이 아래에서 올라온다. 로봇 얼굴이 화면을 채운 뒤 그 위로 회색 푸터 판이 올라와, 앞 장면의 주인공이 마지막 장면의 흐린 배경이 된다.',
			'끝까지 가는가': '끝까지 간다. 실사 영상 톤과 무채색 팔레트가 푸터까지 이어지고, 로봇 형상이 푸터 배경에도 흐리게 남는다.',
			'가져올 것': '마지막 주인공 장면을 흐리게 깔고 그 위에 워드마크, 메뉴, 연락 판을 올려 푸터를 서사의 마지막 장면으로 만든다. 팔레트를 무채색 하나로 묶어 장면마다 다른 영상이 들어와도 톤이 이어진다.',
			'두고 올 것': '장면마다 되풀이되는 같은 꼴의 대문자 캡션과 작은 버튼. 장면이 늘면 같은 말투만 반복된다.'
		},
		scores: { continuity: 4, fit: 5 }
	},
	{
		kind: 'site',
		slug: 'helion',
		name: 'Helion',
		url: 'https://www.helionenergy.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'anti' },
		media: frames('helion'),
		notes: {
			'와우 순간': '핵융합 장치의 구리 고리 실사로 연다. 이어 분홍 플라스마 구 두 개가 양쪽에서 다가와 가운데서 합쳐지고, 흰 자기장 곡선이 둘러싸며 아래 문장이 단계마다 바뀐다.',
			'이음매': '"HOW FUSION WORKS" 화면은 고정된 채 구가 상태를 바꾸며 원리를 단계별로 보여 준다. 그 뒤 짙은 그라디언트가 밝은 회색으로 바뀌며 시설 사진, 채용, 뉴스 목록이 차례로 쌓인다.',
			'끝까지 가는가': '중간에 꺼진다. 원리 장면이 끝나면 장치도 함께 끝나고, 뒤로는 시설 사진 카드, 채용, 뉴스 목록을 지나 거대 워드마크 푸터로 끝난다.',
			'가져올 것': '화면을 고정하고 스크롤로 원리 한 과정을 단계별로 재생하며 문장만 갈아 끼운다. 공학 분야의 작동 원리를 보여 주는 데 맞다.',
			'두고 올 것': '원리 장면 뒤에 곧장 평범한 섹션과 뉴스 목록을 잇는 것. 장치가 앞쪽에서 꺼져 힘이 첫머리에만 몰린다.'
		},
		scores: { continuity: 2, fit: 5 }
	},
	{
		kind: 'site',
		slug: 'basepower',
		name: 'Base Power',
		url: 'https://www.basepowercompany.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'anti' },
		media: frames('basepower'),
		notes: {
			'와우 순간': '어두운 바탕의 등각 3D 집 모형에 태양광 패널, 배터리, 휴대 발전기가 노란 선으로 강조되며 하나씩 더해진다.',
			'이음매': '대부분 섹션을 쌓은 구성이다. 앞쪽의 밝은 집 그림이 뒤에서 어두운 3D 집으로 다시 나오고, 3D 구간에서는 같은 집 모형에 부품이 하나씩 붙는 진짜 이음매가 생긴다.',
			'끝까지 가는가': '중간에 꺼진다. 3D 집 장치는 페이지 뒤쪽 한 구간에서만 쓰이고 FAQ와 초록 푸터에서 사라진다. 그 앞에도 제품 사진, 가족 사진, 후기 카드가 섞여 톤이 여러 번 바뀐다.',
			'가져올 것': '하나의 모형에 부품을 하나씩 더하며 무엇이 붙으면 무엇이 되는지 보인다. 공학 시스템 설명에 그대로 맞고, 왼쪽 목록을 고정한 채 오른쪽 사진만 바꾸는 나열도 쓸 만하다.',
			'두고 올 것': '집 모형 장치를 뒤쪽 한 구간에만 쓰고 FAQ로 끄는 것, 그리고 후기 카드와 가족 사진 같은 소비자 랜딩 관행을 중간에 섞는 것.'
		},
		scores: { continuity: 3, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'shopify-editions',
		name: 'Shopify Editions',
		url: 'https://www.shopify.com/editions/winter2026',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'anti' },
		media: frames('shopify-editions'),
		notes: {
			'와우 순간': '르네상스 회화를 무대로 그 안에 스케이트보드, 상점 화면, POS 허브, 지구본 같은 제품을 합성했다. 장 제목은 거대한 산세리프에 세리프 이탤릭 부제를 단다.',
			'이음매': '왼쪽 고정 목차가 끝까지 남아 지금 장을 가리킨다. 장마다 회화 한 장이 무대가 되고 그 위로 기능 목록 판이 올라온다. 장면이 모양을 바꾸며 잇지는 않고 장 단위로 교체된다.',
			'끝까지 가는가': '중간에 꺼진다. Developer 장의 제목 회화 뒤로는 코드와 휴대폰 목업, 이어 기능 표만 몇 화면씩 이어진다. 고정 목차만 끝까지 남는다.',
			'가져올 것': '왼쪽 고정 목차로 분야 장을 끝까지 보이게 해, 페이지가 길어져도 길을 잃지 않는다. 한 화풍을 모든 장의 무대로 써서 서로 다른 제품 화면을 같은 톤으로 묶는다.',
			'두고 올 것': '끝으로 갈수록 기능 목록 표를 몇 화면씩 늘어놓는 것. 회화 무대가 꺼지고 페이지가 글자 표로 식는다.'
		},
		scores: { continuity: 3, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'noomo',
		name: 'Noomo',
		url: 'https://noomoagency.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'anti' },
		media: frames('noomo'),
		notes: {
			'와우 순간': '"INTERACTIVE" 글자 사이로 금빛 3D 공과 블록이 끼어든다. "WEBBY", "REDDOT" 수상 글자 위로는 금속 스프링 같은 3D 오브젝트가 흩어져 떠 있다.',
			'이음매': '첫 화면 타이포 둘레의 작은 3D 조각들이 단어 사이로, 위로 빠지는 패널로, 다시 흩어진 무리로 이어진다. 떠다니는 3D 소품 무리가 앞쪽 장면을 느슨하게 잇는다.',
			'끝까지 가는가': '중간에 꺼진다. 연보라 그라데이션 바탕은 연락 폼까지 유지되지만, 3D 장치는 수상 장면 뒤에 끝나고 블로그 글 목록과 연락 폼이 이어진다.',
			'가져올 것': '바탕 그라데이션 한 벌을 연락 폼까지 그대로 깔아 톤을 끊지 않는다. 연락 폼에 예산 범위 칩을 두어 외주 문의를 한 화면에서 받는다.',
			'두고 올 것': '3D 장면 바로 뒤에 블로그 카드 목록을 끼우는 것. 떠다니던 장치가 거기서 끊기고 뒤쪽은 글 목록과 폼만 남는다.'
		},
		scores: { continuity: 3, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'onex',
		name: '1X',
		url: 'https://www.1x.tech/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('onex'),
		notes: {
			'와우 순간': '니트 소재의 로봇 셋(흰색, 베이지, 검정) 스튜디오 사진으로 연다. 사람이 로봇을 등에 업은 패션 화보, 로봇 다리가 청소기를 미는 클로즈업이 이어진다.',
			'이음매': '전체 화면 사진 세 장이 위로 밀려 올라가며 겹친다. 같은 파랑 회색 스튜디오 배경과 같은 조명이라 사진이 바뀌어도 한 화보처럼 읽히고, 라벨은 사진마다 한 줄씩 따라붙는다.',
			'끝까지 가는가': '끝까지 간다. 사진 세 장 말고 다른 블록이 없어, 시퀀스가 톤의 끊김 없이 푸터에 닿는다.',
			'가져올 것': '같은 배경과 같은 색 보정으로 찍은 전체 화면 사진 몇 장만으로 페이지를 짓는다. 사진 사이 이음매를 배경 색의 연속으로 풀고, 사진마다 라벨은 한 줄만 둔다.',
			'두고 올 것': '사진이 셋뿐이라 성과나 사례 같은 증거가 하나도 없다. 외주 전문가 집단의 랜딩에는 증거가 빠진다.'
		},
		scores: { continuity: 4, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'fathom',
		name: 'Fathom',
		url: 'https://fathom.info/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('fathom'),
		notes: {
			'와우 순간': '붉은 육각 격자 지도를 띄운 데이터 시각화 화면을 비스듬한 원근으로 가까이 찍어 첫 화면으로 쓴다. 보랏빛 네트워크 도구 화면도 같은 원근으로 잇는다.',
			'이음매': '지도 화면 위로 다음 사례 패널이 겹쳐 올라오고, 그 위로 무대 강연 사진 패널이 다시 올라온다. 그 뒤로는 고객 로고 격자와 회사 소개, 이메일이 이어진다.',
			'끝까지 가는가': '어두운 톤과 보라 그라디언트는 맨 아래까지 이어진다. 데이터 화면 장치는 앞쪽에서 끝나고, 사진과 로고로 넘어가며 힘이 약해진다.',
			'가져올 것': '자기 작업물 화면을 비스듬한 원근의 클로즈업으로 찍어 첫 화면 배경으로 쓴다. 오픈소스 도구의 화면도 이렇게 찍으면 스크린샷이 그림처럼 놓인다.',
			'두고 올 것': '중반 이후 고객 로고 격자를 여러 화면에 걸쳐 길게 끄는 것. 서사가 목록으로 꺼진다.'
		},
		scores: { continuity: 3, fit: 4 }
	},
	{
		kind: 'site',
		slug: 'runway',
		name: 'Runway',
		url: 'https://runwayml.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('runway'),
		notes: {
			'와우 순간': '상어 영상이 든 히어로 카드로 연다. 뒤에서는 올리브빛과 금빛이 번지는 추상 그라데이션 위에 "General World Models" 연구 패널이 놓인다.',
			'이음매': '대부분 섹션을 쌓은 구성이다. 세 플랫폼 소개 열이 위로 붙어 올라가 다음 섹션의 탭 머리줄로 남고, 왼쪽 목록이 고정된 채 오른쪽 사진만 바뀌는 구간이 있다.',
			'끝까지 가는가': '큰 매체 카드는 연구 패널까지 유지되다가 뉴스 카드 격자에서 평범해지고, 거대한 링크 푸터로 끝난다. 힘은 앞쪽에 있다.',
			'가져올 것': '분야 목록을 왼쪽에 고정하고 오른쪽 장면만 바꾸는 방식. 세 열 소개가 다음 섹션의 탭 머리줄로 줄어 남는 이음매도 빌릴 만하다.',
			'두고 올 것': '뉴스 카드와 사이트맵 푸터로 끝내는 것. 서사가 꺼지는 전형이다.'
		},
		scores: { continuity: 3, fit: 4 }
	},
	{
		kind: 'site',
		slug: 'obys',
		name: 'Obys',
		url: 'https://obys.agency/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('obys'),
		notes: {
			'와우 순간': '로딩 때 작은 각괄호 틀 안에서 이미지가 바뀌다가, 그 각괄호가 커져 화면 가운데 고정 틀이 된다. 세로로 흐르는 작업 썸네일은 그 틀을 지날 때만 색이 든다.',
			'이음매': '로딩 화면의 각괄호가 본문 내내 초점 틀로 고정되어 한 장치가 처음부터 끝까지 이어진다. 다만 본문은 작업 줄이 흐르는 한 장면의 반복이고 장면이 바뀌지는 않는다.',
			'끝까지 가는가': '장치는 끝까지 유지된다. 대신 연락으로 넘어가는 끝이 없고 목록이 계속 흐른다.',
			'가져올 것': '로딩 장치를 버리지 않고 본문의 핵심 틀로 키운다. 초점 틀을 지날 때만 색을 넣는 규칙으로 여러 분야의 사례를 한 줄로 흘리며 하나씩 강조할 수 있다.',
			'두고 올 것': '서사 없이 같은 장면이 끝없이 되풀이되는 구조. 증거나 연락으로 끌고 가지 않는다.'
		},
		scores: { continuity: 4, fit: 2 }
	},
	{
		kind: 'site',
		slug: 'teenage',
		name: 'teenage engineering',
		url: 'https://teenage.engineering/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('teenage'),
		notes: {
			'와우 순간': '강림절 달력 페이지에서 흰 석고 부조 같은 3D 타일 25칸(손, 우산, 피아노 건반, 너트, 구 등)이 한 판으로 이어진다. 마지막 25번째 칸은 2×2 크기로 커져 로고 부조가 된다.',
			'이음매': '격자 하나가 계속 내려가고, 칸 번호 1부터 25까지가 진행 표시 역할을 한다. 마지막 큰 칸이 절정이 되고, 다음 칸이 열리기까지 남은 시간을 띄운 검은 띠로 닫는다.',
			'끝까지 가는가': '끝까지 간다. 재질, 조명, 톤이 마지막까지 완전히 같고 꺼지는 곳이 없다.',
			'가져올 것': '모든 요소를 한 재질, 한 조명으로 렌더해 톤이 끝까지 깨지지 않게 한다. 번호 붙은 격자가 진행 표시가 되고, 마지막 칸만 크게 키워 결말을 만든다.',
			'두고 올 것': '기호만 있고 설명이 없는 퍼즐식 구성. 외주 공학 집단의 랜딩은 무엇을 하는지 읽혀야 한다.'
		},
		scores: { continuity: 4, fit: 2 }
	},
	{
		kind: 'site',
		slug: 'serve',
		name: 'Serve Robotics',
		url: 'https://www.serverobotics.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('serve'),
		notes: {
			'와우 순간': '배송 로봇의 실사 클로즈업 위에 "The future is here"를 놓고 연다. 다음 장면에서는 같은 로봇이 배경 없는 컷아웃이 되어 흰 화면에 떠 있다.',
			'이음매': '히어로의 실사 로봇이 맥락만 벗고 컷아웃으로 흰 바탕에 놓인다. 뒤에서는 왼쪽 세로 진행선을 따라 항목이 하나씩 바뀌는 고정 섹션이 이어진다.',
			'끝까지 가는가': '중간에 꺼진다. 컷아웃 로봇은 앞쪽에서 끝나고, 뒤로는 파트너 로고와 진행선 섹션, 사진 칸이 쌓인 뒤 초록 푸터로 끝난다.',
			'가져올 것': '히어로의 실사 대상이 다음 장면에서 컷아웃으로 떨어져 나와 흰 바탕의 주인공이 되는 연결.',
			'두고 올 것': '장치를 앞쪽에서만 쓰고 뒤를 섹션 쌓기로 채우는 것. 힘이 첫머리에 몰린다.'
		},
		scores: { continuity: 3, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'anduril',
		name: 'Anduril',
		url: 'https://www.anduril.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('anduril'),
		notes: {
			'와우 순간': '물 표면을 덮는 전면 영상으로 연다. 이어 드론, 잠수정, 미사일, 공장을 크기가 다른 사진 격자에 몰아 보여 주는 밀도가 사업 범위의 넓이를 말한다.',
			'이음매': '섹션을 쌓은 구성이다. 영상, 제품 모자이크, 회색 띠의 플랫폼 소개, 뉴스, 포스터 두 장, 푸터가 차례로 놓이고 앞 장면을 다음 장면으로 잇는 장치는 없다.',
			'끝까지 가는가': '중간에 톤이 꺾인다. 어두운 톤은 제품 모자이크까지이고, 회색과 크림색을 지나 옛 모병 포스터풍 일러스트에서 앞의 사진 톤과 완전히 달라진다.',
			'가져올 것': '사업 영역을 섹션마다 풀지 않고 크기가 다른 실사 격자 한 장면에 몰아 범위를 한 번에 보인다. 여러 분야 공학 외주에 맞는 문법이고, 타일에는 이름만 작게 얹는다.',
			'두고 올 것': '끝 직전에 톤이 다른 일러스트 포스터를 넣는 것. 다른 톤의 이미지가 끼면 흐름이 끊긴다.'
		},
		scores: { continuity: 2, fit: 4 }
,
		also: [
			{
				project: 'betlab',
				set: 'used',
				section: 'borrow',
				usedIn: ['betlab/b-cinematic', 'betlab/b3-cinematic', 'betlab/b3-cinematic-v2', 'betlab/b3-cinematic-v8', 'betlab/b3-cinematic-v9'],
				media: { dir: 'sites/betlab/refs-audience/media', clip: 'anduril.mp4', poster: 'anduril.jpg' },
				notes: {
					'볼 것': '첫 표어의 고정폭 글자가 뒤섞이다 제자리를 찾고, 제품 격자의 타일 위에 원형 표지와 작은 라벨이 붙는다.',
					'빌린 것': '영상 속 사물에 붙는 원형 표지와 꺾인 가는 지시선, 타이핑되듯 나타나는 작은 고정폭 측정 라벨.',
					'두고 온 것': '영상 가운데의 큰 헤드라인, 밝은 버튼 여럿, 굵은 디스플레이 서체.'
				},
				aside: 'B3는 이 지시선 라벨을 한 장면이 아니라 랜딩 전체의 장치로 넓혔습니다.'
			}
		]
	},
	{
		kind: 'site',
		slug: 'extropic',
		name: 'Extropic',
		url: 'https://www.extropic.ai/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('extropic'),
		notes: {
			'와우 순간': '송전탑을 점으로 찍은 사진 위에 계기 눈금 같은 틀을 두고 "AI IS HITTING THE ENERGY WALL"을 띄운다. 푸터에는 고유 글리프가 붉은 바탕에 격자로 깔린다.',
			'이음매': '섹션을 쌓은 구성이다. 첫 화면은 1/4로 넘기는 가로 슬라이더이고, 그 뒤로 미디어와 글 카드 가로 줄, 채용 한 줄이 놓인다. 첫 화면의 눈금 틀이 뒤쪽 섹션 위의 눈금 줄로 다시 나온다.',
			'끝까지 가는가': '짙은 붉은 톤, 고정폭 활자, 눈금 모티프는 끝까지 유지된다. 점묘 사진 장치는 첫 화면에서만 보인다.',
			'가져올 것': '계기 눈금 같은 측정 모티프를 섹션 테두리와 푸터에 되풀이해 톤을 묶는다. 고유 기호 격자를 푸터 배경 무늬로 쓰는 것도 빌릴 만하다.',
			'두고 올 것': '첫 화면의 핵심 서사를 1/4 가로 슬라이더 속에 숨기는 것. 스크롤 서사가 클릭 서사가 된다.'
		},
		scores: { continuity: 2, fit: 4 }
	},
	{
		kind: 'site',
		slug: 'lightmatter',
		name: 'Lightmatter',
		url: 'https://lightmatter.co/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('lightmatter'),
		notes: {
			'와우 순간': '실험실 사진 위에 "PHOTONIC CHIPS FOR AI"를 일부 글자만 변형한 서체로 얹는다. 뒤에서는 등각 데이터센터 렌더가 아래로 이어진다.',
			'이음매': '데이터센터 렌더 바닥에서 검은 띠의 "AI SCALING IS CONSTRAINED BY AI INTERCONNECT"로 넘어가고, 랙 렌더 위에 "PRODUCTION READY AT SCALE"이 온다. 나머지는 섹션을 쌓은 구성이다.',
			'끝까지 가는가': '흰 바탕과 넓은 서체는 끝까지 같다. 렌더 장치는 그 구간 뒤에 꺼지고 표준 단체 표, 연락, 푸터로 끝난다.',
			'가져올 것': '큰 대문자 진술문을 렌더 장면 사이의 경첩으로 쓴다. 푸터 바로 위에는 연락 한 줄과 버튼만 단순하게 둔다.',
			'두고 올 것': '제품 카드 격자와 뉴스 캐러셀. 흐름을 끊는 카탈로그 블록이다.'
		},
		scores: { continuity: 2, fit: 4 }
	},
	{
		kind: 'site',
		slug: 'cosmos',
		name: 'Cosmos',
		url: 'https://www.cosmos.so/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('cosmos'),
		notes: {
			'와우 순간': '끝없는 이미지 메이슨리 피드가 이어지다가, 마지막에 피드 전체가 흐려지며 그 위로 "Sign up to Cosmos" 버튼이 떠오르고 화면 폭 "COSMOS" 워드마크로 닫는다.',
			'이음매': '피드는 섹션 없이 같은 장면이 되풀이된다. 이음매는 끝맺음에 있다. 지나온 피드가 흐려진 채 배경으로 남고 그 위에 가입 문이 올라온다.',
			'끝까지 가는가': '끝까지 간다. 피드 톤이 마지막까지 같고, 피드를 흐려 배경으로 남기는 처리로 끝을 닫는다.',
			'가져올 것': '지나온 장면을 지우지 않고 흐려 배경으로 남긴 채 그 위에 연락 문을 올리는 끝맺음. 증거에서 연락까지 끌고 가는 서사에 바로 쓸 수 있다.',
			'두고 올 것': '위계 없는 이미지 피드 자체. 랜딩으로서의 서사가 없어 무엇을 하는 곳인지 읽히지 않는다.'
		},
		scores: { continuity: 3, fit: 2 }
	},
	{
		kind: 'site',
		slug: '14islands',
		name: '14islands',
		url: 'https://14islands.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('14islands'),
		notes: {
			'와우 순간': '크게 없다. 담백한 첫 문장과 작업 썸네일 띠, 그리고 "digital products, brands, experiences"만 옅은 회색으로 둔 소개 문장 정도다.',
			'이음매': '섹션을 쌓은 구성이다. 첫 문장, 작업 격자, 소개 문장, 연락 화면이 차례로 놓이고 앞 장면의 요소가 다음 장면으로 넘어가지 않는다.',
			'끝까지 가는가': '밝은 회색 바탕과 가는 산세리프는 끝까지 같지만, 이어 갈 장치가 처음부터 없다. 흰 바탕의 연락 화면으로 끝난다.',
			'가져올 것': '연락 화면을 문장 하나와 메일 주소 하나로 크게 끝내는 것. 한 문장 안에서 낱말의 짙기를 달리해 강약을 주는 소개 문장도.',
			'두고 올 것': '톤이 제각각인 작업 썸네일 격자를 중반에 그대로 늘어놓는 것. 다른 톤의 스크린샷이 끼면 흐름이 끊긴다.'
		},
		scores: { continuity: 2, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'basement',
		name: 'basement.studio',
		url: 'https://basement.studio/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('basement'),
		notes: {
			'와우 순간': '네온사인, 농구 골대, 아케이드가 놓인 어두운 3D 스튜디오 공간으로 열고, 끝은 화면 폭을 꽉 채운 "BSMNT.26" 워드마크로 닫는다.',
			'이음매': '대체로 섹션을 쌓은 구성이다. 3D 공간이 위로 밀려나며 제목이 올라오고 로고 격자, 작업 목록, 역량, 연락이 이어진다. "Featured Projects" 제목이 고정된 채 목록만 바뀌는 것이 작은 이음매다.',
			'끝까지 가는가': '검정 바탕과 흰 그로테스크 서체는 끝까지 같다. 첫 화면의 3D 공간은 제목이 올라온 뒤 사라져, 장치가 앞쪽에만 있다.',
			'가져올 것': '작업 사례를 같은 틀(왼쪽 큰 이미지, 오른쪽 이름 목록) 안에서 바꿔 끼우는 고정 목록. 사례마다 톤이 달라도 틀이 한 장면으로 묶어 주고, 끝은 화면 폭 워드마크로 닫는다.',
			'두고 올 것': '고객 로고 벽. 증거로는 약하고 첫 화면의 공간감을 바로 끊는다.'
		},
		scores: { continuity: 2, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'field',
		name: 'FIELD',
		url: 'https://field.io/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('field'),
		notes: {
			'와우 순간': '손이 닿는 원형 인터랙티브 테이블(노랑, 보라 고리)의 실사 영상으로 연다. 그 영상이 위로 줄어들며 흰 바탕의 한 문장 소개가 아래에서 들어온다.',
			'이음매': '첫 화면 영상이 위쪽 띠로 밀려 줄어들고, 흰 바탕 소개문을 지나 프로젝트 격자로 넘어간다. 그 뒤로는 3열 썸네일 격자가 쌓인다.',
			'끝까지 가는가': '흰 바탕 격자 톤은 끝까지 같다. 몰입 영상 장치는 첫머리에서 꺼지고, 그 뒤는 포트폴리오 목록이다.',
			'가져올 것': '첫 화면 영상이 스크롤에 따라 위쪽 띠로 줄어들며 다음 문장에 자리를 내주는 이음매.',
			'두고 올 것': '첫 화면 뒤를 썸네일 격자만으로 채우는 것. 힘이 앞쪽에만 몰린다.'
		},
		scores: { continuity: 2, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'neuralink',
		name: 'Neuralink',
		url: 'https://neuralink.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('neuralink'),
		notes: {
			'와우 순간': '실제 환자가 화면을 조작하는 어두운 실내 영상으로 연다. 끝에서는 사람 실루엣 안에 산 풍경을 겹친 이중 노출 사진 두 장이 환자와 보호자, 엔지니어와 운영자로 나뉘어 놓인다.',
			'이음매': '섹션을 쌓은 구성이다. 히어로 영상이 위로 밀려 나가며 흰 바탕 본문이 덮고, 흰 섹션이 차례로 올라온다.',
			'끝까지 가는가': '흰 바탕과 얇은 서체는 끝까지 같다. 영상 장치는 첫 화면이 밀려나면서 끝난다.',
			'가져올 것': '연락 전에 끝을 "어느 쪽이냐"로 갈라 두 문으로 닫는다. 같은 이중 노출 처리로 문 둘을 한 쌍으로 묶는다.',
			'두고 올 것': '히어로만 강하고 나머지는 평범한 흰 섹션인 구성. 힘이 앞쪽에만 몰린다.'
		},
		scores: { continuity: 2, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'poolside',
		name: 'poolside',
		url: 'https://poolside.ai/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('poolside'),
		notes: {
			'와우 순간': '코딩 에이전트가 도는 터미널 창 시연으로 연다. 연한 픽셀 격자가 흩어진 모델 카드, 와이어 다면체 속 푸른 결정, 가는 선으로 그린 지도와 파라솔, 퍼즐 조각 일러스트가 이어진다.',
			'이음매': '섹션을 쌓은 구성이다. 다만 연한 미색 바탕, 가는 선 일러스트, 같은 보라 강조색이 끝까지 같아 끊김이 적다.',
			'끝까지 가는가': '톤은 끝까지 유지되고 큰 "poolside" 워드마크로 끝난다. 첫 화면의 터미널 장치는 초반에 끝난다.',
			'가져올 것': '섹션마다 그림이 달라도 선 굵기, 바탕, 강조색 하나로 맞춰 한 손이 그린 것처럼 보이게 한다. 끝 직전의 세 문(정부, 비전, 채용)도 같은 선 일러스트 카드로 만든다.',
			'두고 올 것': '첫 화면의 터미널 스크린샷이 뒤의 선 일러스트와 다른 매체로 끼는 것. 다른 톤의 화면이 끼면 흐름이 끊긴다.'
		},
		scores: { continuity: 2, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'variable',
		name: 'Variable',
		url: 'https://variable.io/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('variable'),
		notes: {
			'와우 순간': '검은 바탕에 생성 예술과 데이터 시각화 작업물을 크게 놓는다. 관람객 실루엣 앞의 몰입형 설치와 백화점 중정의 액체 금속 설치가 눈에 남는다.',
			'이음매': '섹션을 쌓은 구성이다. 소개 문장, 솔루션 세 장, 비대칭 작업 격자, 더 보기, 푸터가 이어지고, 작업물 크기를 크고 작게 엇갈려 리듬만 준다.',
			'끝까지 가는가': '어두운 바탕과 작업물 톤은 끝까지 같다. 장면을 움직여 잇는 장치는 없다.',
			'가져올 것': '사람 실루엣이 들어간 설치 사진을 크게 써 규모와 실재감을 증거로 보인다.',
			'두고 올 것': '소개 한 단락, 카드 셋, 갤러리로 짠 에이전시 템플릿 구성. 장면이 이어지지 않고 칸만 쌓인다.'
		},
		scores: { continuity: 2, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'palantir',
		name: 'Palantir',
		url: 'https://www.palantir.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('palantir'),
		notes: {
			'와우 순간': '노트북 화면에 띄운 위성 지도 UI 사진으로 연다. 이어 초대형 "Warp ✕ Speed" 글자와, 국방, 상업, 산업을 선으로 그린 헬기, 비행기, 배가 나온다.',
			'이음매': '섹션을 쌓은 구성이다. 낙하산 사진, 검은 패널 캐러셀, 거대 글자, 진술문, 제품명 목록, 현장 사진, 고객 인용 카드, 버튼 둘, 푸터가 장면 연결 없이 차례로 놓인다.',
			'끝까지 가는가': '흰 바탕과 검정 글자의 톤은 유지되지만, 이어 가는 장치는 처음부터 없다.',
			'가져올 것': '끝을 "데모 요청"과 "직접 만들기" 두 큰 버튼으로 닫아 문의 경로를 둘로 가른다. 산업별 선 그림을 한 판에 나란히 둔 도식도 쓸 만하다.',
			'두고 올 것': '제품명 목록, 인용 카드, 캐러셀이 장면 연결 없이 쌓이는 구조.'
		},
		scores: { continuity: 1, fit: 4 }
	},
	{
		kind: 'site',
		slug: 'family',
		name: 'Family',
		url: 'https://family.co/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('family'),
		notes: {
			'와우 순간': '흰 바탕에 파란 마스코트와 색색의 작은 일러스트가 흩어진 첫 화면. 같은 마스코트가 중간에는 명상 자세로, 마지막 "Explore Family"에서 다시 나온다.',
			'이음매': '섹션을 쌓은 구성이다. 기능마다 휴대폰 화면, 제목, 설명의 같은 꼴이 되풀이되고, 마스코트가 처음, 중간, 끝에 다시 나와 앞뒤를 잇는다.',
			'끝까지 가는가': '흰 바탕과 절제된 톤은 끝까지 같다. 장치라 할 것은 마스코트의 재등장 정도다.',
			'가져올 것': '첫 화면의 상징을 맨 끝 연락 장면에서 다시 불러 앞뒤를 묶는다.',
			'두고 올 것': '섹션마다 휴대폰 화면 스크린샷을 끼우는 구성. 화면이 낄 때마다 흐름이 끊긴다.'
		},
		scores: { continuity: 2, fit: 2 }
	},
	{
		kind: 'site',
		slug: 'locomotive',
		name: 'Locomotive',
		url: 'https://locomotive.ca/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('locomotive'),
		notes: {
			'와우 순간': '큰 세리프 작업 목록에서 단어 사이에 작은 이미지가 끼어든다. 끝 화면은 주소와 연락처를 기호가 섞인 큰 세리프로 조판한다.',
			'이음매': '섹션을 쌓은 구성이다. 어두운 첫 화면에서 흰 바탕으로 뚝 바뀌고, 작업 목록, 소개, 글 목록, 상점이 차례로 놓인다.',
			'끝까지 가는가': '세리프 타이포의 톤은 푸터까지 유지된다. 첫 화면의 연출은 첫 화면에서 끝난다.',
			'가져올 것': '연락처와 주소를 본문과 같은 큰 디스플레이 서체로 조판해 끝 화면을 하나의 타이포 장면으로 만든다.',
			'두고 올 것': '블로그 목록과 굿즈 상점 같은 잡다한 블록을 랜딩에 쌓는 것.'
		},
		scores: { continuity: 2, fit: 2 }
	},
	{
		kind: 'site',
		slug: 'pudding',
		name: 'The Pudding',
		url: 'https://pudding.cool/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('pudding'),
		notes: {
			'와우 순간': '빨강, 자홍, 노랑, 보라 같은 원색 판에 이야기마다 시각화 썸네일을 넣은 격자. 판 색이 칸마다 달라 스크롤 자체가 색의 리듬이 되고, 끝은 손그림 로고와 배지 푸터다.',
			'이음매': '섹션을 쌓은 구성이다. 같은 3열 카드 격자가 번호순으로 내려가고, 뉴스레터, 직원 추천, 굿즈 칸도 같은 카드 틀에 끼어 흐름을 끊지 않는다.',
			'끝까지 가는가': '끝까지 간다. 격자와 색 리듬이 마지막까지 유지되고 푸터도 같은 손그림 톤이다.',
			'가져올 것': '끼워 넣는 요소를 작업 카드와 같은 틀, 같은 톤으로 맞춘다. 작업마다 시각화 썸네일, 한 줄 설명, 번호와 날짜를 붙여 증거 목록의 단위로 쓴다.',
			'두고 올 것': '원색 판 남발과 손글씨 로고의 장난스러운 톤. 공학 외주 집단에는 가볍다.'
		},
		scores: { continuity: 2, fit: 2 }
	},
	{
		kind: 'site',
		slug: 'ideo',
		name: 'IDEO',
		url: 'https://www.ideo.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'more' },
		media: frames('ideo'),
		notes: {
			'와우 순간': '뚜렷한 와우는 약하다. 작업 현장 사진 위에 얇은 흰 선의 육각 그래픽을 얹고 형광 연두 "Human-centered growth"를 놓은 첫 화면 정도다.',
			'이음매': '섹션을 쌓은 구성이다. 소개, 리포트 카드, 작업 가로 카드, 연두 행동 바, 인용 카드, FAQ, 뉴스레터 폼, 푸터가 차례로 놓이고, 어두운 남색 바탕과 형광 연두 강조만 끝까지 같다.',
			'끝까지 가는가': '남색과 형광 연두의 색 톤은 푸터까지 같지만, 장면을 이어 가는 연출은 처음부터 없다.',
			'가져올 것': '강조색 하나(형광 연두)를 제목 일부 낱말과 행동 바에만 써서 긴 페이지의 톤을 묶는다.',
			'두고 올 것': '화면 폭 연두 행동 바와 링크 옆 화살표의 반복. 흔한 템플릿 꼴이다.'
		},
		scores: { continuity: 1, fit: 2 }
	},
	// Taken again: sites the first pass could not get past (an entry gate, a scroll that does not move
	// the page). Where the page does not scroll, its twelve frames follow what the site asks the visitor
	// to do instead — hold the button, move the pointer, drive, press through to the work.
	{
		kind: 'site',
		slug: 'boom',
		name: 'Boom Supersonic',
		url: 'https://boomsupersonic.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'later' },
		media: frames('boom'),
		notes: {
			'와우 순간': '검은 화면의 노란 구호 아래 엔진 코어 사진으로 연 뒤, 전체 화면 영상마다 문장 하나를 붙여 이야기를 잇는다. 콩코드가 날던 1969년, 멈춘 미래, 다시 꾼 꿈, 2025년의 시험기, 같은 기술로 전력을 만드는 일, 새 회사를 짓는 일 순으로 넘어가 "THIS IS BOOM"으로 닫는다.',
			'이음매': '장면마다 영상 하나, 같은 자리의 문장 하나, 그 아래 작은 글 두세 열. 자리와 서체가 같아 영상이 바뀌어도 한 문장씩 읽어 내려가는 한 편이 되고, 연도와 접속어(But, Yet, And)가 장면 사이를 잇는다.',
			'끝까지 가는가': '서사 구간은 "THIS IS BOOM"까지 끊기지 않는다. 그 뒤로는 두 사업으로 갈리는 판, 채용 목록, 뉴스레터, 푸터가 이어진다.',
			'가져올 것': '전체 화면 영상에 한 문장을 같은 자리로 얹어, 한 장면에 한 생각만 둔다. 서사가 끝나면 사업 갈래 판으로 나뉘는 끝도 분야가 여럿인 랜딩에 맞는다.',
			'두고 올 것': '연도로 한 줄기를 잇는 회사 서사. 분야마다 따로 서야 하는 랜딩에는 문장 형식만 빌린다. 노란 굵은 이탤릭 구호의 과시적인 톤도 두고 온다.'
		},
		scores: { continuity: 4, fit: 4 }
	},
	{
		kind: 'site',
		slug: 'onformative',
		name: 'onformative',
		url: 'https://onformative.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'later' },
		media: frames('onformative'),
		notes: {
			'와우 순간': '소개 글 한 단락을 화면 왼쪽에 둔 채, 뒤의 작업 장면이 전체 화면으로 바뀐다. 주황 빛 속 사람 실루엣, 기울어진 세로 화면의 원형 그래픽, 어두운 홀에 뜬 무지갯빛 구, 색색의 밑창 조형, 흰 판 위 석고 조각이 차례로 지나간다.',
			'이음매': '다음 장면이 앞 장면 위로 겹치며 밝아지는 디졸브다. 글과 머리줄은 움직이지 않아 장면이 바뀌어도 한 화면으로 읽히고, 아래 한 줄의 작업 이름만 장면을 따라 바뀐다.',
			'끝까지 가는가': '첫 화면의 장치가 끝까지 같다. 다만 단락이 그대로라 이야기가 쌓이지는 않고 작업 장면이 도는 쪽에 가깝다.',
			'가져올 것': '소개 글을 고정하고 뒤의 장면만 분야별 작업으로 디졸브한다. 아래 한 줄이 지금 어느 사례인지 알려, 여러 분야의 장면을 첫 화면 하나에 차례로 띄우는 데 맞는다.',
			'두고 올 것': '밝은 사진 위에 흰 글자를 그대로 얹어 글이 묻히는 구간(밑창, 석고 장면).'
		},
		scores: { continuity: 4, fit: 4 }
	},
	{
		kind: 'site',
		slug: 'terminal',
		name: 'Terminal Industries',
		url: 'https://terminal-industries.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'later' },
		media: frames('terminal', 5),
		notes: {
			'와우 순간': '검은 화면에 큰 흰 글자를 한 글자씩 쳐 넣어 문장을 쓰고, 쓰는 중인 글자만 연두로 둔다. 중간에는 야적장을 위에서 본 선 도면(번호 붙은 도크, 트럭, 배정 표시)이 같은 도크의 항공 사진으로 바뀐다.',
			'이음매': '선 도면과 항공 사진이 같은 번호의 도크로 겹쳐 이어진다. 나머지는 고객 로고 격자, 비용 계산기, 모듈 탭, 추천사, 자주 묻는 질문을 차례로 쌓았다.',
			'끝까지 가는가': '도면과 사진을 겹치는 장치는 한 구간에서 끝나고, 뒤로는 제품 소개 섹션 목록이 이어져 짙은 초록 푸터로 닫는다.',
			'가져올 것': '같은 대상을 선 도면과 실사로 번호까지 맞춰 겹쳐, 기술이 현장을 어떻게 읽는지 보여 준다. 검은 화면에 문장을 쳐 넣는 첫 화면도 빌릴 만하다.',
			'두고 올 것': '로고 벽 두 번, 비용 계산기, 머리줄의 버튼 셋. 제품 소개 페이지의 흔한 꼴이다.'
		},
		scores: { continuity: 2, fit: 4 }
	},
	{
		kind: 'site',
		slug: 'joby',
		name: 'Joby Aviation',
		url: 'https://www.jobyaviation.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'later' },
		media: frames('joby'),
		notes: {
			'와우 순간': '기체 창가에 앉은 사람 너머로 노을 진 도시가 보이는 영상으로 연다. 아래 모서리가 둥근 영상 판이 스크롤을 따라 화면 가득 커지고, 영상은 그대로 둔 채 그 위의 글 단락만 차례로 바뀐다.',
			'이음매': '영상 판이 둥근 모서리째 위로 빠지며 파란 판의 큰 글자에 자리를 내준다. 그 뒤로는 크림 바탕에 기내 사진, 앱 화면, 뉴스 카드, 협력사 목록이 섹션으로 쌓이고, 끝에서 다시 파란 판과 일러스트 하늘이 나온다.',
			'끝까지 가는가': '앞뒤의 파란 판과 하늘이 처음과 끝을 맞춘다. 가운데의 뉴스와 협력사 목록에서는 힘이 빠진다.',
			'가져올 것': '첫 장면의 하늘을 끝에서 일러스트 하늘로 다시 불러와 닫는 수미상관. 파란 큰 글자 판을 장면 사이의 쉼표로 쓴다.',
			'두고 올 것': '가운데에 끼운 뉴스 카드와 협력사 로고 목록.'
		},
		scores: { continuity: 3, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'fauna',
		name: 'Fauna Robotics',
		url: 'https://faunarobotics.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'later' },
		media: frames('fauna'),
		notes: {
			'와우 순간': '크림 바탕에 연두 귀를 단 로봇 얼굴을 가까이 찍은 영상. 겨자, 적갈, 청록, 하늘색의 반원, 네모, 아치 같은 기본 도형이 아이콘으로 쓰인다.',
			'이음매': '쓰임새 띠에서 그 도형들이 커져 반원 판으로 솟고, 판마다 분야 이름이 들어간다. 사진 카드 사이사이에 같은 도형이 작은 아이콘으로 다시 나온다.',
			'끝까지 가는가': '도형 한 벌이 끝까지 간다. 끝 장면에서는 도형을 쌓아 로봇 모양을 만들고, 푸터 위에도 도형 로봇이 한 줄로 선다. 중간의 로고 띠와 사진 격자는 흔한 섹션이다.',
			'가져올 것': '몇 가지 색의 기본 도형 한 벌을 아이콘, 분야 띠, 끝 장면의 조립 그림에 두루 써서 페이지를 한 벌로 묶는다.',
			'두고 올 것': '장난감 같은 톤과 화면마다 따라붙는 주황 버튼.'
		},
		scores: { continuity: 3, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'arup',
		name: 'Arup',
		url: 'https://www.arup.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'later' },
		media: frames('arup'),
		notes: {
			'와우 순간': '뚜렷한 와우는 없다. 세리프 제목 아래 바다를 건너는 다리 사진, 해변 산책로 사진, 크레인이 선 사그라다 파밀리아 사진처럼 큰 사진을 넉넉하게 쓴다.',
			'이음매': '섹션을 쌓은 구성이다. 특집 기사, 가로로 넘기는 작업 목록, 사례 한 건, 사람 카드, 이슈 카드, 빨간 푸터 순으로 놓인다.',
			'끝까지 가는가': '세리프 제목과 사진의 톤은 끝까지 같고 빨간 판으로 닫는다. 장면을 잇는 장치는 처음부터 없다.',
			'가져올 것': '분야별 문제를 고객의 물음으로 제목을 단 이슈 카드("도시를 더위에서 어떻게 지킬까" 같은)를 원색 판 셋에 나눠 놓는다. 사례는 대표 한 건을 크게 보인다.',
			'두고 올 것': '기사 목록과 사람 카드가 이어지는 회사 소식지 꼴.'
		},
		scores: { continuity: 1, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'resn',
		name: 'Resn',
		url: 'https://resn.co.nz/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'later' },
		media: frames('resn', 5),
		notes: {
			'와우 순간': '어두운 회색 바탕에 삼각 조각이 모인 물방울 모양 수정 하나가 떠 있다. 화면을 누르고 있으면 검은 사과와 잎이 좌우 대칭 만화경으로 피어나고, 가운데에 은빛 둥근 무늬가 돈다.',
			'이음매': '스크롤로 넘어가는 장면은 없다. 누르는 동안 아래 진행 선이 차며 만화경이 열리고, 손을 떼면 다시 수정 하나로 돌아온다. 휠을 돌리면 수정의 조각이 흩어졌다 모인다.',
			'끝까지 가는가': '한 장면 안에서 돈다. 작업은 맨 위의 링크로 따로 나간다.',
			'가져올 것': '누르고 있는 동안만 다른 층이 열리는 조작. 첫 화면의 오브젝트 하나가 조작에 따라 흩어지고 다시 모이는 상태를 가진다.',
			'두고 올 것': '회사 이름 말고 아무 설명이 없는 첫 화면. 외주 공학 집단은 무엇을 하는지가 먼저 읽혀야 한다.'
		},
		scores: { continuity: 3, fit: 2 }
	},
	{
		kind: 'site',
		slug: 'cleverfranke',
		name: 'CLEVER°FRANKE',
		url: 'https://www.cleverfranke.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'later' },
		media: frames('cleverfranke'),
		notes: {
			'와우 순간': '흰 바탕 가득 색색의 원이 떠 있는 첫 화면. 원 하나가 작업 하나이고 색이 그 작업의 대표색이라, 포인터를 원에 올리면 같은 색의 원이 모이고 나머지는 흩어진다.',
			'이음매': '스크롤 없이 첫 화면 한 장이 포인터를 따라 바뀐다. 원 무리가 지날 때마다 다시 놓이고, 아래 안내 글이 둘러볼 색이 몇 개 남았는지 센다.',
			'끝까지 가는가': '첫 화면 안에서만 이어진다. 휠로는 넘어가지 않고, 다음 페이지는 머리줄 메뉴로 간다.',
			'가져올 것': '작업 목록을 원의 장으로 바꿔 색이나 분야로 모이고 흩어지게 한다. 첫 화면이 곧 포트폴리오 데이터라 데이터 디자인 회사라는 것이 바로 읽힌다.',
			'두고 올 것': '큰 검은 글자를 원 무리 위에 바로 얹어 겹치는 구도와 수상 배지.'
		},
		scores: { continuity: 2, fit: 3 }
	},
	{
		kind: 'site',
		slug: 'unseen',
		name: 'Unseen Studio',
		url: 'https://unseen.co/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'later' },
		media: frames('unseen'),
		notes: {
			'와우 순간': '분홍 벽의 방, 아치, 물에 잠긴 계단과 바위를 3D로 렌더한 첫 장면. 포인터를 따라 작은 원이 움직이고 물이 흔들린다.',
			'이음매': '첫 장면은 스크롤로 넘어가지 않는다. 작업 보기를 누르면 방이 흰 빛으로 바래며 같은 아치의 흰 방이 되고, 그 안에 작업 카드가 두 열로 놓인다. 카드는 화면 위 가장자리를 지날 때 종이처럼 휘어 말려 올라간다.',
			'끝까지 가는가': '첫 장면은 한 화면에서 멈추고, 작업 목록은 짧게 끝나 연락 띠로 닫힌다. 스크롤로 한 편을 끄는 구성은 아니다.',
			'가져올 것': '화면을 바꿀 때 같은 공간(아치의 방)의 색만 바래게 해 다음 화면의 무대로 쓴다. 목록 카드가 가장자리에서 휘어지는 작은 변형으로 평범한 격자에 재질감을 준다.',
			'두고 올 것': '소리를 고르고 들어가는 입장 화면과 넘어가지 않는 첫 장면. 무엇을 하는 곳인지가 늦게 읽힌다.'
		},
		scores: { continuity: 2, fit: 2 }
	},
	{
		kind: 'site',
		slug: 'bruno',
		name: 'Bruno Simon',
		url: 'https://bruno-simon.com/',
		source: 'dartwork-scroll',
		tags: { projects: ['dartwork'], set: 'r2', section: 'later' },
		media: frames('bruno', 2),
		notes: {
			'와우 순간': '3D 섬에서 장난감 차를 키보드로 몬다. 빛나는 원형 착륙장에서 출발하면 큰 글자 조형, 노랗게 타오르는 조형물, 빨간 지붕의 작은 상점, 다리와 물가가 나온다. 섬의 빛은 주황빛 낮에서 보랏빛 밤으로 바뀐다.',
			'이음매': '스크롤이 아니라 운전이 장면을 바꾼다. 카메라가 차를 따라가 한 공간이 끊김 없이 이어지고, 해낸 과제 카드와 접속 표시가 화면 위에 뜬다.',
			'끝까지 가는가': '정해진 끝이 없다. 방문자가 어디까지 몰고 가는지에 달렸다.',
			'가져올 것': '사이트 전체를 한 공간으로 짓고 내용(작업, 연락)을 그 공간의 장소마다 둔다. 공간이 하나라 장면 사이의 이음매가 생기지 않는다.',
			'두고 올 것': '조작을 배워야 들어갈 수 있는 게임식 진입. 외주를 맡기려는 사람은 몇 초 안에 무엇을 하는 곳인지 알아야 한다.'
		},
		scores: { continuity: 4, fit: 1 }
	}
];
