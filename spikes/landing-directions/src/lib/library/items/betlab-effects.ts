// What other sites do while they scroll, recorded for betlab's next rounds (part of the hub's one
// list, index.ts), and where the same KIND of effect could serve betlab. The clips are private
// screen recordings kept out of git; only names, links and notes live here.
import type { EffectRef, RefMedia } from '../types.js';

/** The recordings (<slug>.mp4) and their posters (<slug>.jpg), kept out of git beside the 참고 page. */
const clip = (slug: string): RefMedia => ({ dir: 'sites/betlab/refs/media', clip: `${slug}.mp4`, poster: `${slug}.jpg` });

export const items: EffectRef[] = [
	{
		kind: 'effect',
		slug: 'atlasmotion',
		name: 'Atlas Motion',
		url: 'https://atlasmotion.com',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'stage' },
		media: clip('atlasmotion'),
		n: 1,
		title: '고정된 무대에서 카메라가 물러난다',
		what: '화면은 그대로 있고, 스크롤하면 손 안의 부품에서 구름을 지나 산맥까지 장면의 규모가 커진다. 글은 그 위에서 바뀐다.',
		use: '방 하나에서 건물, 도시로 물러나는 여정.'
	},
	{
		kind: 'effect',
		slug: 'igloo',
		name: 'Igloo Inc',
		url: 'https://www.igloo.inc',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'stage' },
		media: clip('igloo'),
		n: 2,
		title: '스크롤로 3D 세계를 통과한다',
		what: '페이지가 내려가지 않는다. 스크롤이 카메라를 움직여 3D 장면 안을 지나간다.',
		use: '미니어처 도시 안으로 들어가 건물과 설비 사이를 지나는 장면.'
,
		also: [
			{
				project: 'dartwork',
				set: 'used',
				section: 'main',
				usedIn: ['dartwork/journey', 'dartwork/journey-v2'],
				notes: {
					'볼 것': '잿빛 얼음 세계 안을 스크롤이 카메라가 되어 지나가고, 고정폭 글자가 계기처럼 붙는다.',
					'빌린 것': '스크롤이 카메라 위치가 되는 기법, 그리고 한 세계 안에서 단계마다 물질이 달라지는 구성.',
					'두고 온 것': '얼음과 잿빛 단색, 계기 숫자, 소리 켜기.'
				}
			}
		]
	},
	{
		kind: 'effect',
		slug: 'until',
		name: 'Until Labs',
		url: 'https://untillabs.com',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'stage' },
		media: clip('until'),
		n: 3,
		title: '점으로 열리고, 확대하면 다른 것이 된다',
		what: '사진이 수만 개의 점으로 그려진다. 스크롤하면 점 속으로 들어가고, 점들이 전혀 다른 장면으로 다시 모인다.',
		use: '도시의 모습이 데이터 점으로 풀렸다가 분포나 네트워크로 다시 모이는 전환.'
	},
	{
		kind: 'effect',
		slug: 'gradientlabs',
		name: 'Gradient Labs',
		url: 'https://gradient-labs.ai',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'stage' },
		media: clip('gradientlabs'),
		n: 4,
		title: '아이소메트릭 미니어처 세계',
		what: '작은 건물과 사람이 있는 축소 모형 같은 세계. 곳곳에 말풍선 라벨이 붙어 무슨 일이 일어나는지 알려 준다.',
		use: '한 도시를 네 가지 렌즈로 다시 보는 무대가 되는 도시.'
	},
	{
		kind: 'effect',
		slug: 'baseten',
		name: 'Baseten',
		url: 'https://www.baseten.co',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'section' },
		media: clip('baseten'),
		n: 5,
		title: '블록 세계와, 스크롤에 켜지는 문장',
		what: '아이소메트릭 블록 장면 뒤로 큰 문장이 나오고, 스크롤에 맞춰 단어가 차례로 진해진다.',
		use: '연구 주제를 소개하는 문장을 읽는 속도에 맞춰 드러내기.'
	},
	{
		kind: 'effect',
		slug: 'marble',
		name: 'Marble',
		url: 'https://withmarble.com',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'section' },
		media: clip('marble'),
		n: 6,
		title: '페이지를 따라 그려지는 선',
		what: '굵은 선 하나가 스크롤을 따라 그려지며 구역과 구역을 잇는다. 선 위의 점이 지금 위치를 알려 준다.',
		use: '연구 주제 넷을 하나의 흐름(에너지가 지나가는 길)으로 잇기.'
	},
	{
		kind: 'effect',
		slug: 't1energy',
		name: 'T1 Energy',
		url: 'https://t1energy.com',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'section' },
		media: clip('t1energy'),
		n: 7,
		title: '전면 영상이 둥근 카드로 접힌다',
		what: '첫 화면을 가득 채운 영상이 스크롤하면 모서리가 둥근 카드로 줄어들고, 아래에서 흰 구역이 올라온다.',
		use: '첫 장면에서 본문으로 넘어가는 전환.'
	},
	{
		kind: 'effect',
		slug: 'cantor8',
		name: 'Cantor8',
		url: 'https://cantor8.io',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'section' },
		media: clip('cantor8'),
		n: 8,
		title: '픽셀 블록으로 구역이 바뀐다',
		what: '파란 구역이 네모 블록 단위로 부서지며 검은 구역으로 넘어간다. 그 뒤에 청사진 같은 선 도해가 이어진다.',
		use: '밝은 구역과 어두운 구역 사이의 전환, 설비 도해.'
	},
	{
		kind: 'effect',
		slug: 'rerun',
		name: 'Rerun',
		url: 'https://rerun.io',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'section' },
		media: clip('rerun'),
		n: 9,
		title: '원근으로 겹친 판이 조립된다',
		what: '데이터 화면들이 원근으로 겹쳐 떠 있다가 스크롤에 따라 자리를 잡는다.',
		use: '소프트웨어(TMHP 등)와 데이터 구역.'
	},
	{
		kind: 'effect',
		slug: 'felt',
		name: 'Felt',
		url: 'https://felt.com',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'section' },
		media: clip('felt'),
		n: 10,
		title: '그림 지도 위의 핀과 주석',
		what: '수채화 같은 지도 위에 핀, 경로, 말풍선이 얹힌다.',
		use: '마스터플랜 도면 위에 프로젝트와 연구 주제를 꽂기.'
	},
	{
		kind: 'effect',
		slug: 'lusion',
		name: 'Lusion',
		url: 'https://lusion.co',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'section' },
		media: clip('lusion'),
		n: 11,
		title: '둥근 틀 안의 3D 오브젝트와 큰 글자',
		what: '3D 물체가 든 큰 틀이 스크롤에 따라 움직이고, 화면 폭을 채우는 글자가 뒤따른다.',
		use: '합류 안내처럼 힘을 줘야 하는 마무리 구역.'
,
		also: [
			{
				project: 'dartwork',
				set: 'used',
				section: 'main',
				usedIn: ['dartwork/journey', 'dartwork/journey-v2'],
				media: { dir: 'sites/dartwork/refs/media/used', clip: 'lusion.mp4', poster: 'lusion.jpg' },
				notes: {
					'볼 것': '밝은 바탕에 파란 3D 블록이 든 큰 틀이 스크롤에 따라 움직이고, 파란 리본 곡선이 글 위를 가로지르며 작업 목록으로 이어진다.',
					'빌린 것': '기법만 — 스크롤이 카메라 위치가 되고, 컷 없이 깊이와 빛으로 다음 장면에 닿는 이동.',
					'두고 온 것': '대행사 포트폴리오 구성(작업 목록, 수상, 큰 커서, 숫자 로더)과 파랑.'
				}
			}
		]
	},
	{
		kind: 'effect',
		slug: 'etched',
		name: 'Etched',
		url: 'https://www.etched.com',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'section' },
		media: clip('etched'),
		n: 12,
		title: '그림은 고정, 글이 옆에서 흐른다',
		what: '왼쪽의 표본 그림은 화면에 머물고 오른쪽 글만 흐른다. 글의 장이 바뀌면 그림도 바뀐다.',
		use: '연구 주제를 깊게 설명하는 구역.'
,
		also: [
			{
				project: 'dartwork',
				set: 'used',
				section: 'ideas',
				usedIn: ['dartwork/idea-apart'],
				media: { dir: 'sites/dartwork/refs/media/used', clip: 'etched.mp4', poster: 'etched.jpg' },
				notes: {
					'볼 것': '밝은 회색 바탕에서 장비 그림 하나는 머물고 옆의 글만 흐르며, 글의 장이 바뀌면 그림도 바뀐다.',
					'빌린 것': '물체 하나를 붙잡아 둔 고정 무대와, 그 옆에 사양서처럼 작게 놓인 글.',
					'두고 온 것': '사람 사진과 투자자 이름 목록, 검은 버튼.'
				}
			}
		]
	},
	{
		kind: 'effect',
		slug: 'nullschool',
		name: 'earth.nullschool.net',
		url: 'https://earth.nullschool.net/#current/wind/surface/level/orthographic=128.00,36.00,1200',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'motion' },
		media: clip('nullschool'),
		n: 13,
		title: '흐름선 — 데이터가 선으로 흐른다',
		what: '가는 선 수천 개가 실제 바람 자료를 따라 흐르며 꼬리를 남긴다. 스스로 움직이고, 점이 아니라 흐르는 선으로 읽힌다.',
		use: '열·공기·에너지의 흐름. 선이 배관으로 모이고, 여러 미래로 갈라지고, 한 건물에서 다른 건물로 옮겨 간다.'
	},
	{
		kind: 'effect',
		slug: 'ridgereveal',
		name: 'Ridgeline thermal scope (데모)',
		url: 'https://agent.kombai.com/kombai-inspiration-library/animations/spotlight_reveal_ridgeline/index.html',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'motion' },
		media: clip('ridgereveal'),
		n: 14,
		title: '판독 렌즈 — 사진은 그대로, 렌즈 안만 다르게 읽힌다',
		what: '밤 사진은 온전히 남고, 커서를 따라가는 둥근 창 안에서만 같은 장면이 열화상으로 보인다. (큰 제목 글자는 참고 대상이 아님)',
		use: '건물 사진 위에서 열·데이터·구조를 읽는 창. 휴대폰에서는 스크롤로 창이 지나간다.'
	},
	{
		kind: 'effect',
		slug: 'foglens',
		name: 'Reality Fog Lens (데모)',
		url: 'https://funky-closet-960386.framer.app/',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'motion' },
		media: clip('foglens'),
		n: 15,
		title: '사진과 선 그림 사이를 오가는 렌즈',
		what: '장면이 사진에서 뽑은 윤곽선 그림으로 보이고, 흔들리는 렌즈 안에서만 실제 사진이 드러난다. 방향을 뒤집으면 사진 위에서 구조를 읽는 렌즈가 된다.',
		use: '실제 건물 사진에서 그 건물의 선 그림(구조·설비)이 드러나는 순간.'
	},
	{
		kind: 'effect',
		slug: 'contour',
		name: 'Contour (데모)',
		url: 'https://contour-comp.framer.website/',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'motion' },
		media: clip('contour'),
		n: 16,
		title: '등고선 — 보이지 않는 장(場)이 선으로 움직인다',
		what: '높이 장의 등고선이 천천히 흐르며 갈라지고 고리로 닫힌다. 커서 아래에서 장이 부푼다. (청록색은 데모 기본값)',
		use: '온도장의 등온선, 확률 분포의 등밀도선, 학습의 손실 지형.'
	},
	{
		kind: 'effect',
		slug: 'halftone',
		name: 'Halftone Gallery, Lines (데모)',
		url: 'https://halftonegallery.framer.website',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'motion' },
		media: clip('halftone'),
		n: 17,
		title: '선으로 인쇄된 사진',
		what: '이미지가 가로선으로 새겨지고, 선의 굵기가 명암을 따른다. 선이 물결치고 한 줄씩 다시 인쇄된다.',
		use: '사진의 선이 풀려 시계열 곡선이나 분포의 능선이 되는 전환.'
	},
	{
		kind: 'effect',
		slug: 'ribbons',
		name: 'Flow Ribbons (데모)',
		url: 'https://ancient-patterns-032774.framer.app/',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'motion' },
		media: clip('ribbons'),
		n: 18,
		title: '띠 — 가는 가닥이 묶여 흐른다',
		what: '빛나는 가는 가닥들이 띠를 이뤄 굽이치고 엇갈린다. (네온 색은 데모 기본값. 띠가 갈라지고 합쳐지는 모습까지는 보여 주지 않는다)',
		use: '엑서지: 흐르면서 가닥이 떨어져 나가고 식어 가는 띠.'
	},
	// Recorded with 13–18 and left off the page at first, with no reason written down; listed again.
	{
		kind: 'effect',
		slug: 'morenutrition',
		name: 'More Nutrition',
		url: 'https://more-nutrition.webflow.io/',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'motion' },
		media: clip('morenutrition'),
		n: 19,
		title: '스크롤로 도는 물체와 따라붙는 수치',
		what: '렌더한 제품 통이 스크롤에 맞춰 한 장씩 돌고, 수치 배지와 고리가 그 둘레를 따라간다. 영상 속 사물에 붙는 표지가 아니라 렌더에 배지를 단 정도다. (요란한 소비재 꾸밈은 참고 대상이 아님)',
		use: '설비 하나(히트펌프, 저장 탱크)를 돌려 보이며 그 둘레에 측정값을 붙이는 장면.'
	},
	{
		kind: 'effect',
		slug: 'eternacloud',
		name: 'EternaCloud',
		url: 'https://www.eternacloud.com/what-we-do',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'motion' },
		media: clip('eternacloud'),
		n: 20,
		title: '카드 사이를 잇는 선의 부채',
		what: '가는 그러데이션 선이 부채처럼 퍼져 카드 넷 사이와 아래를 잇고, 스크롤하면 모였다 퍼진다. (보라색 꾸밈은 참고 대상이 아님)',
		use: '주제 카드 사이를 에너지의 흐름처럼 잇는 선 — 갈라지고 다시 모이는 띠.'
	},
	{
		kind: 'effect',
		slug: 'canarias',
		name: 'Canarias underwater museum',
		url: 'https://canariasart.com/#/',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'motion' },
		media: clip('canarias'),
		n: 21,
		title: '그림 한 장 속의 빛과 입자',
		what: '물속 장면은 한 장의 그림으로 남고, 빛줄기가 쓸고 입자가 떠다니며 깊이의 층이 커서를 따라 조금씩 어긋난다. (처음 10초쯤 불러오는 화면이 있음)',
		use: '실내 사진 한 장 위에 공기의 흐름 · 먼지 · 빛을 얹어 온열 환경을 보이는 장면.'
	},
	{
		kind: 'effect',
		slug: 'chrono',
		name: 'Chrono',
		url: 'https://www.chronothreads.com',
		source: 'betlab-effects',
		tags: { projects: ['betlab'], set: 'motion' },
		media: clip('chrono'),
		n: 22,
		title: '깊이 지도로 기우는 사진',
		what: '인물 사진이 깊이 지도를 따라 커서 아래에서 입체로 조금 기운다. 움직임은 작다. (눌러야 시작하고, 큰 픽셀 글자는 참고 대상이 아님)',
		use: '건물 · 설비 사진 한 장에 깊이를 주어 포인터로 살짝 둘러보는 첫 화면.'
	}
];
