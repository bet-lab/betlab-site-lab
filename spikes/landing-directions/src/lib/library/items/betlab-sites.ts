// betlab's reference sites (part of the hub's one list, index.ts): three sets gathered by the
// reader a landing would speak to (일반인 · 인더스트리 · 연구자), and one of research-lab sites for how they
// lay out a whole site (연구소 구성). Each has a scroll recording and stills, and says what the site is
// like, the detail that makes it, and what a study could take from it or should leave behind.
import type { RefMedia, SiteRef } from '../types.js';

/** The recordings and stills, kept out of git where the page first stood (it is the 참고 page's
 * 사이트 tab now; moving the files would break every checkout and preview that has them). */
const dir = 'sites/betlab/refs-audience/media';

/** A site's scroll recording (<slug>.mp4, poster <slug>.jpg) and `stills` stills (<slug>-0.webp …),
 * with what each still shows when that needs saying. */
const recorded = (slug: string, stills: number, shots?: string[]): RefMedia => ({
	dir,
	clip: `${slug}.mp4`,
	poster: `${slug}.jpg`,
	stills: Array.from({ length: stills }, (_, i) => ({ file: `${slug}-${i}.webp`, caption: shots?.[i] })),
	clipCaption: shots ? '랜딩의 스크롤 녹화' : undefined
});

export const items: SiteRef[] = [
	{
		kind: 'site',
		slug: 'eight-sleep',
		name: 'Eight Sleep',
		url: 'https://www.eightsleep.com',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'public' },
		media: recorded('eight-sleep', 6),
		notes: {
			'느낌': '잠든 집의 사진이 먼저 오고, 기술은 그 위에 얇게 얹힌다.',
			'와우 순간': '침실 사진 위에 가는 곡선과 유리 패널 하나가 떠서, 밤사이 일어난 일을 숫자 하나로 말한다.',
			'가져올 것': '생활 장면을 주인공으로 두고, 측정값은 장면마다 하나만 올린다.',
			'두고 올 것': '판매 구성과 후기 카드.'
		}
	},
	{
		kind: 'site',
		slug: 'lightship',
		name: 'Lightship',
		url: 'https://lightshiprv.com',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'public' },
		media: recorded('lightship', 6),
		notes: {
			'느낌': '풍경 속으로 걸어 들어가는 느낌.',
			'와우 순간': '작은 창처럼 보이던 풍경이 화면 가득 열리고, 사진이 큰 글자를 가리며 지나간다.',
			'가져올 것': '창에서 전면으로 넓어지는 전환, 글자와 사진의 앞뒤 겹침.',
			'두고 올 것': '제목의 굵고 큰 크기.'
		}
	},
	{
		kind: 'site',
		slug: 'quechua',
		name: 'Quechua',
		url: 'https://quechua-lookbook.com',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'public' },
		media: recorded('quechua', 6),
		notes: {
			'느낌': '현장에 서 있는 듯한 사진.',
			'와우 순간': '사진 속 사람과 능선이 제목 글자의 일부를 가리며 앞으로 나온다.',
			'가져올 것': '사진의 앞 층과 뒤 층 사이에 글을 끼우는 층 분리.',
			'두고 올 것': '손글씨 주석과 상품 카드.'
		}
	},
	{
		kind: 'site',
		slug: 'alveos-one',
		name: 'Alveos One',
		url: 'https://alveoslabs.com',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'public' },
		media: recorded('alveos-one', 6),
		notes: {
			'느낌': '사람 가까이에서 시작해 데이터로 넘어간다.',
			'와우 순간': '사람을 가까이 잡은 장면 뒤에, 화면 패널 다섯 장이 호를 그리며 솟는다.',
			'가져올 것': '사람 다음에 데이터가 오는 순서, 패널을 공간에 세우는 배치.',
			'두고 올 것': '기기 판매와 질문 목록.'
		}
	},
	{
		kind: 'site',
		slug: 'figure',
		name: 'Figure',
		url: 'https://www.figure.ai',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'public' },
		media: recorded('figure', 4),
		notes: {
			'느낌': '영화의 한 장면. 기술이 집 안에 조용히 들어와 있다.',
			'와우 순간': '화면 전체가 필름이고, 글은 구석에 작게 놓인다.',
			'가져올 것': '전면 영상이 이끌고 글은 최소로 두는 구성.',
			'두고 올 것': '로봇이라는 소재와 대문자 자막.'
		}
	},
	{
		kind: 'site',
		slug: 'amp',
		name: 'amp',
		url: 'https://amp.ai',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'public' },
		media: recorded('amp', 6),
		notes: {
			'느낌': '따뜻한 실내를 찍은 영상.',
			'와우 순간': '왼쪽의 항목을 고르면 오른쪽 영상이 그 장면으로 바뀐다.',
			'가져올 것': '글 항목과 영상 장면을 일대일로 묶은 분할 화면.',
			'두고 올 것': '후기와 구매 유도.'
		}
	},
	{
		kind: 'site',
		slug: '1x',
		name: '1X',
		url: 'https://www.1x.tech',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'public' },
		media: recorded('1x', 3),
		notes: {
			'느낌': '자연광, 천의 질감, 낮은 목소리.',
			'와우 순간': '제목을 작게 두고, 재질과 빛이 화면을 채운다.',
			'가져올 것': '작은 글자와 큰 여백.',
			'두고 올 것': '로봇이라는 소재.'
		}
	},
	{
		kind: 'site',
		slug: 'inkwell',
		name: 'Inkwell',
		url: 'https://inkwell.tech',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'public' },
		media: recorded('inkwell', 2),
		notes: {
			'느낌': '옅은 바탕에 작은 세계들이 떠 있다.',
			'와우 순간': '사진이 낱장으로 흩어져 떠다니다가 고리로 모이고, 한 장씩 앞으로 넘어온다.',
			'가져올 것': '여러 장면을 한 무대에 띄워 두고 하나씩 불러내는 방식.',
			'두고 올 것': '끝의 굵은 워드마크.'
		}
	},
	{
		kind: 'site',
		slug: 'ghost-ai',
		name: 'Ghost',
		url: 'https://ghost.ai',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'industry' },
		media: recorded('ghost-ai', 6),
		notes: {
			'느낌': '물체 하나가 무대에 서 있다. 조용하고 단단하다.',
			'와우 순간': '은빛 본체가 구름 위의 판으로, 다시 부품이 펼쳐진 분해도로 바뀐다.',
			'가져올 것': '물체 하나를 끝까지 주인공으로 두고 무대만 바꾼다.',
			'두고 올 것': '화면 폭의 워드마크와 글자 벌리기.'
		}
	},
	{
		kind: 'site',
		slug: 'anime-js',
		name: 'Anime.js',
		url: 'https://animejs.com',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'industry' },
		media: recorded('anime-js', 6),
		notes: {
			'느낌': '정밀한 기계를 돌려 보는 느낌.',
			'와우 순간': '다이얼 하나가 스크롤에 따라 자세를 바꾸다가, 실물에서 제도 도면으로 뒤집힌다.',
			'가져올 것': '같은 물체를 실물과 도면 두 모습으로 보여 주기.',
			'두고 올 것': '무지개 테두리와 코드 예시.'
		}
	},
	{
		kind: 'site',
		slug: 'sharplink',
		name: 'Sharplink',
		url: 'https://sharplink.com',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'industry' },
		media: recorded('sharplink', 2),
		notes: {
			'느낌': '밤의 기계실.',
			'와우 순간': '분해된 은색 판이 푸른 안개 속에 서고, 점선과 사각형이 측량하듯 부품을 잇는다.',
			'가져올 것': '화면 밖으로 잘리는 큰 구도와 안개로 만든 깊이.',
			'두고 올 것': '화면 폭의 워드마크.'
		}
	},
	{
		kind: 'site',
		slug: 'oxide',
		name: 'Oxide',
		url: 'https://oxide.computer',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'industry' },
		media: recorded('oxide', 6),
		notes: {
			'느낌': '돌아가는 장비를 들여다본다.',
			'와우 순간': '장비 사진에 실제 상태 화면이 가는 선으로 이어지고, 번호 표지가 부품과 설명을 묶는다.',
			'가져올 것': '실물과 상태 화면을 선 하나로 잇기.',
			'두고 올 것': '짙은 청록 바탕, 초록 강조, 문자 격자.'
		}
	},
	{
		kind: 'site',
		slug: 'nominal',
		name: 'Nominal',
		url: 'https://nominal.io',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'industry' },
		media: recorded('nominal', 6),
		notes: {
			'느낌': '시험장의 계측 화면.',
			'와우 순간': '선으로 그린 기체 옆에 계측 수치가 놓이고, 검은 무대에서는 시스템 도식이 이어진다.',
			'가져올 것': '밝은 제도 장면과 어두운 무대의 교대, 물체 옆의 실제 수치.',
			'두고 올 것': '대문자 고정폭 글자 일색.'
		}
	},
	{
		kind: 'site',
		slug: 'heart-aerospace',
		name: 'Heart Aerospace',
		url: 'https://heartaerospace.com',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'industry' },
		media: recorded('heart-aerospace', 6),
		notes: {
			'느낌': '큰 기계를 찍은 영화 같은 장면.',
			'와우 순간': '기체가 큰 이름 글자 앞을 지나가며 글자를 가린다.',
			'가져올 것': '물체와 글자의 앞뒤 겹침, 현장 영상이 주는 규모감.',
			'두고 올 것': '굵은 글자와 투자자 로고.'
		}
	},
	{
		kind: 'site',
		slug: 'enode',
		name: 'Enode',
		url: 'https://enode.com',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'industry' },
		media: recorded('enode', 3),
		notes: {
			'느낌': '태양광 지붕을 얹은 집의 실제 풍경.',
			'와우 순간': '현장 영상에서 중요한 자리마다 작은 네모 점과 상태 글이 붙는다.',
			'가져올 것': '실제 장소의 영상에 최소한의 표지만 올리기.',
			'두고 올 것': '연두 바탕과 휴대폰 화면 카드.'
		}
	},
	{
		kind: 'site',
		slug: 'congrue',
		name: 'Congrue',
		url: 'https://congrue.ai',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'industry' },
		media: recorded('congrue', 5),
		notes: {
			'느낌': '따뜻한 조명을 받은 작은 모형.',
			'와우 순간': '지붕을 걷어 낸 건물 모형 안에 설비가 놓이고, 다음 장면에서 회색 도면으로 바뀐다.',
			'가져올 것': '건물 한 채를 단면 모형으로 보여 주기.',
			'두고 올 것': '형광 연두 면.'
		},
		aside: '시안 K7이 같은 계열의 장치를 이미 썼습니다.'
	},
	{
		kind: 'site',
		slug: 'synaptrix-labs',
		name: 'Synaptrix Labs',
		url: 'https://synaptrix-labs.com',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'research' },
		media: recorded('synaptrix-labs', 6),
		notes: {
			'느낌': '검은 바탕 위의 가는 신호.',
			'와우 순간': '가는 선 수십 줄이 한 점에서 부채처럼 퍼지고, 빛이 그 선을 타고 흐른다.',
			'가져올 것': '굵기가 거의 없는 선 다발로 흐름을 그리기.',
			'두고 올 것': '점으로 만든 뇌 그림.'
		}
	},
	{
		kind: 'site',
		slug: 'aaru',
		name: 'Aaru',
		url: 'https://aaru.com',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'research' },
		media: recorded('aaru', 6),
		notes: {
			'느낌': '한 화면에서 실험이 진행된다.',
			'와우 순간': '둥근 무대 안의 점이 격자에서 일부만 남고, 다시 구름과 궤적으로 바뀐다. 단계마다 한 가지만 달라진다.',
			'가져올 것': '고정된 무대에서 한 걸음에 변화 하나.',
			'두고 올 것': '진한 파란 첫 화면.'
		}
	},
	{
		kind: 'site',
		slug: 'prime-intellect',
		name: 'Prime Intellect',
		url: 'https://www.primeintellect.ai',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'research' },
		media: recorded('prime-intellect', 6),
		notes: {
			'느낌': '강한 그림 한 장과 가는 선 도해.',
			'와우 순간': '빛이 번지는 풍경 한 장으로 연 뒤, 아래에서는 가는 선 도해와 막대 스펙트럼이 이어진다.',
			'가져올 것': '그림 한 장으로 열고 선 그래픽으로 잇는 대비.',
			'두고 올 것': '고정폭 대문자와 점으로 찍은 끝 문구.'
		}
	},
	{
		kind: 'site',
		slug: 'polar-signals',
		name: 'Polar Signals',
		url: 'https://www.polarsignals.com',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'research' },
		media: recorded('polar-signals', 6),
		notes: {
			'느낌': '색이 번지는 열지도.',
			'와우 순간': '알갱이가 보이는 분홍·하늘색 열지도가 흰 바탕에 그림처럼 놓인다.',
			'가져올 것': '데이터 그림을 색의 면으로 보여 주기.',
			'두고 올 것': '제품 화면 캡처와 가격 구역.'
		}
	},
	{
		kind: 'site',
		slug: 'topology',
		name: 'Topology',
		url: 'https://topology.vc',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'research' },
		media: recorded('topology', 6),
		notes: {
			'느낌': '조각 같은 지형.',
			'와우 순간': '무지갯빛 등고선 지형이 첫 화면을 채우고, 스크롤을 따라 골이 깊어진다.',
			'가져올 것': '등고선이 겹쳐 만드는 입체감.',
			'두고 올 것': '어두운 목록 화면.'
		}
	},
	{
		kind: 'site',
		slug: 'cartesia',
		name: 'Cartesia',
		url: 'https://cartesia.ai',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'research' },
		media: recorded('cartesia', 5),
		notes: {
			'느낌': '밝고 가벼운 연구소.',
			'와우 순간': '흰 바탕 한가운데에 구름 질감의 초록 원판이 놓인다.',
			'가져올 것': '밝은 바탕에서 한 색의 질감만으로 중심을 만들기.',
			'두고 올 것': '등각 선 그림으로 한 기능 설명.'
		}
	},
	{
		kind: 'site',
		slug: 'neon',
		name: 'Neon',
		url: 'https://neon.com',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'research' },
		media: recorded('neon', 6),
		notes: {
			'느낌': '어둠 속에서 오르내리는 신호.',
			'와우 순간': '흐릿한 세로 빛막대가 파형처럼 오르내린다.',
			'가져올 것': '막대의 높이와 번짐으로 시간에 따른 양을 보여 주기.',
			'두고 올 것': '짙은 초록 일색과 고정폭 대문자.'
		}
	},
	{
		kind: 'site',
		slug: 'scale',
		name: 'Scale AI',
		url: 'https://scale.com',
		source: 'betlab-audience',
		tags: { projects: ['betlab'], set: 'research' },
		media: recorded('scale', 6),
		notes: {
			'느낌': '실제 장면의 사진과 계산 그림이 나란히 놓인다.',
			'와우 순간': '어두운 사진 옆에 가는 선으로 짠 입체 그림이 놓인다.',
			'가져올 것': '사진과 선 그림의 교대.',
			'두고 올 것': '기능 카드 격자.'
		}
	},
	{
		kind: 'site',
		slug: 'deepmind',
		name: 'Google DeepMind',
		url: 'https://deepmind.google',
		source: 'betlab-lab',
		tags: { projects: ['betlab'], set: 'lab' },
		media: recorded('deepmind', 6, [
			'Science 메뉴 — 머리글 한 줄, 아이콘 타일과 한 줄 설명, 옆에 묶음 링크',
			'Models 메뉴 — 같은 틀에 두 묶음',
			'랜딩의 주제 카드 — 영상이 든 세로 카드에 이름 · 한 줄 · 버튼',
			'Science 페이지 — 머리글 아래 사례 카드 줄',
			'주제 페이지(AlphaFold) — 큰 그림 하나와 이름',
			'Models 페이지 — 아이콘과 한 줄로 늘어놓은 목록'
		]),
		notes: {
			'구성': '메뉴 넷(Models · Research · Science · About)이 곧 사이트의 지도다. 메뉴를 열면 그 갈래의 주제가 아이콘 타일로 늘어서고, 랜딩은 같은 주제를 영상 카드로 다시 보여 준 뒤 주제 페이지로 넘긴다.',
			'디테일': '주제마다 한 색의 선 아이콘이 둥근 타일에 들어 있고, 이름 아래 설명이 꼭 한 줄이다. 열린 메뉴도 하늘빛 바탕 위의 반투명 판이라 랜딩과 한 장면으로 읽힌다.',
			'가져올 것': '메뉴 = 주제 목록(아이콘 · 이름 · 한 줄), 랜딩의 주제 카드, 주제마다 같은 틀의 페이지.',
			'두고 올 것': '제품 체험 버튼(Try)과 모델 이름 중심의 분류.'
		}
	},
	{
		kind: 'site',
		slug: 'google-research',
		name: 'Google Research',
		url: 'https://research.google',
		source: 'betlab-lab',
		tags: { projects: ['betlab'], set: 'lab' },
		media: recorded('google-research', 5, [
			'랜딩 — 큰 글 사이에 작은 그림이 떠다님',
			'Research 메뉴 — 세 묶음으로 나눈 연구 분야, 분야마다 작은 아이콘',
			'연구 분야 페이지의 머리',
			'묶음마다 분야 카드',
			'분야 페이지 — 큰 제목과 사진 띠'
		]),
		notes: {
			'구성': '연구 분야 열여섯을 세 묶음으로 나눠 메뉴에 펼친다. 분야 페이지는 모두 같은 틀이다.',
			'디테일': '랜딩의 큰 글 사이로 작은 그림(나비, 위성)이 떠다니고, 메뉴의 분야마다 작은 아이콘이 붙는다.',
			'가져올 것': '주제가 많을 때 묶음 제목으로 먼저 나누기. 분야 페이지의 같은 틀.',
			'두고 올 것': '블로그 · 행사 · 채용이 섞인 긴 랜딩.'
		}
	},
	{
		kind: 'site',
		slug: 'anthropic',
		name: 'Anthropic',
		url: 'https://www.anthropic.com/research',
		source: 'betlab-lab',
		tags: { projects: ['betlab'], set: 'lab' },
		media: recorded('anthropic', 4, [
			'Research 페이지 — 팀마다 픽토그램과 설명',
			'Research 메뉴 — 팀 이름 목록',
			'팀 페이지 — 큰 문장과 두 단 설명',
			'팀 페이지 아래 — 대표 글과 글 목록'
		]),
		notes: {
			'구성': '연구 페이지 맨 위에 문장 하나, 그 아래 팀이 한 줄로 선다. 팀을 누르면 팀 페이지로 간다.',
			'디테일': '팀마다 손으로 그린 듯한 검은 픽토그램 하나와 설명 두세 줄. 사진 없이 아이콘과 글만으로 구분된다.',
			'가져올 것': '주제 줄: 픽토그램 + 이름 + 글 수 + 두세 줄. 팀 페이지의 큰 문장과 두 단 설명.',
			'두고 올 것': '글 목록이 대부분인 아래쪽.'
		}
	},
	{
		kind: 'site',
		slug: 'allenai',
		name: 'Ai2',
		url: 'https://allenai.org',
		source: 'betlab-lab',
		tags: { projects: ['betlab'], set: 'lab' },
		media: recorded('allenai', 6, [
			'랜딩 첫 화면',
			'Applications 메뉴 — 그림 한 장과 세 묶음',
			'응용 분야 구역 — 자료 화면 위에 글 상자',
			'다음 응용 분야 구역',
			'주제 페이지(Climate)',
			'주제 페이지(AI for science)'
		]),
		notes: {
			'구성': '첫 화면은 흐르는 천 같은 그림 하나. 내려가면 응용 분야가 한 화면씩 차지하고, 메뉴는 분야를 세 묶음으로 보여 준다.',
			'디테일': '분야 구역마다 실제 자료 화면(위성 지도, 현미경 사진)이 크게 깔리고 글은 짙은 상자 하나에 담긴다.',
			'가져올 것': '임팩트 있는 첫 화면 뒤에 분야마다 한 화면. 그림 한 장과 묶음 목록으로 된 메뉴.',
			'두고 올 것': '분홍 버튼과 긴 소식 구역.'
		}
	},
	{
		kind: 'site',
		slug: 'schmidt-sciences',
		name: 'Schmidt Sciences',
		url: 'https://www.schmidtsciences.org',
		source: 'betlab-lab',
		tags: { projects: ['betlab'], set: 'lab' },
		media: recorded('schmidt-sciences', 5, [
			'랜딩 — 원 하나에 분야 이름, 돌아가며 다섯 분야',
			'Centers 메뉴 — 다섯 분야가 사진 카드로',
			'랜딩 아래 — 분야 탭',
			'분야 페이지(Climate) — 원 사진과 옆 메뉴',
			'분야 페이지 아래 — 목표 넷에 아이콘'
		]),
		notes: {
			'구성': '첫 화면의 원 하나가 다섯 분야를 차례로 보여 준다. 메뉴를 열면 다섯 분야가 사진 카드로 늘어서고, 분야마다 같은 틀의 페이지가 있다.',
			'디테일': '원 안의 사진과 이름이 바뀌며 분야가 넘어간다 — 랜딩 한 장면이 전체를 포괄한다.',
			'가져올 것': '한 장치로 분야 여럿을 돌려 보이기. 분야 페이지의 목표 넷(아이콘 + 한 단락).',
			'두고 올 것': '보라색 그라데이션과 행성 같은 장식.'
		}
	},
	{
		kind: 'site',
		slug: 'autodesk-research',
		name: 'Autodesk Research',
		url: 'https://www.research.autodesk.com',
		source: 'betlab-lab',
		tags: { projects: ['betlab'], set: 'lab' },
		media: recorded('autodesk-research', 5, [
			'랜딩 — 영상 위 머리글, 아래 연구 초점 넷',
			'연구 초점 넷 — 선 아이콘과 세부 분야 목록',
			'Research Areas 페이지',
			'분야 페이지(Industry Futures)',
			'분야 페이지 아래 — 개요와 세부 분야'
		]),
		notes: {
			'구성': '첫 화면 바로 아래 연구 초점 넷이 한 줄로 서고, 초점마다 세부 분야 목록이 달린다. 건축 · 건설 분야가 그 안에 있다.',
			'디테일': '초점마다 가는 선 아이콘 하나. 큰 주제 → 세부 분야 → 분야 페이지의 세 층이 한 화면에서 읽힌다.',
			'가져올 것': '큰 주제 아래 세부 분야 목록을 바로 보여 주는 표 같은 구성.',
			'두고 올 것': '검은 바탕의 기업 틀과 로봇 얼굴 영상.'
		}
	},
	{
		kind: 'site',
		slug: 'disney-research',
		name: 'Disney Research Studios',
		url: 'https://studios.disneyresearch.com',
		source: 'betlab-lab',
		tags: { projects: ['betlab'], set: 'lab' },
		media: recorded('disney-research', 4, [
			'랜딩 — 사례 슬라이드',
			'연구 분야 카드 — 분야마다 입체 아이콘',
			'Research 메뉴 — 분야 목록',
			'Research 페이지'
		]),
		notes: {
			'구성': '연구 분야가 둘뿐이라 카드 두 장으로 끝난다. 구성은 단순하다.',
			'디테일': '분야 카드마다 보라색 입체 아이콘(그물, 얼굴)이 하나씩 — 추상 아이콘 하나가 분야를 대표한다.',
			'가져올 것': '분야마다 입체 아이콘 하나를 정해 카드 · 메뉴 · 분야 페이지에 되풀이하기.',
			'두고 올 것': '사례 슬라이드와 평범한 흰 틀.'
		}
	},
	{
		kind: 'site',
		slug: 'isomorphic',
		name: 'Isomorphic Labs',
		url: 'https://www.isomorphiclabs.com',
		source: 'betlab-lab',
		tags: { projects: ['betlab'], set: 'lab' },
		media: recorded('isomorphic', 5, [
			'랜딩 첫 화면',
			'랜딩 — 점으로 된 구와 글',
			'랜딩 — 같은 재질 위의 글 상자',
			'기술 페이지의 머리',
			'기술 페이지 아래'
		]),
		notes: {
			'구성': '연구소인데 랜딩은 한 장면처럼 흐른다. 메뉴는 작은 상자 다섯.',
			'디테일': '구름 같은 입체 덩어리와 분자가 첫 화면을 채우고, 내려가도 같은 재질과 점 무늬가 이어진다.',
			'가져올 것': '첫 화면의 재질을 아래 구역과 하위 페이지까지 끌고 가는 일관성.',
			'두고 올 것': '주제 구조가 얕다 — 주제 페이지가 하나뿐.'
		}
	}
];
