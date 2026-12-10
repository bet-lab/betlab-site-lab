// Sites betlab's studies were built on (part of the hub's one list, index.ts): what each study
// borrowed from the site, and what it left behind. Round 7's five concepts were chosen with the first
// seven recordings beside them; the rest are the sites the studies' notes name as their main
// reference or as the source of one borrowed device, recorded again from the live sites. The
// recordings are kept out of git with the 사이트 tab's other media.
import type { RefMedia, SiteRef } from '../types.js';

/** A site's scroll recording (<slug>.mp4) and its poster (<slug>.jpg). */
const clip = (slug: string): RefMedia => ({ dir: 'sites/betlab/refs-audience/media', clip: `${slug}.mp4`, poster: `${slug}.jpg` });

const r7 = (...studies: string[]) => ({
	projects: ['betlab'],
	set: 'used',
	section: 'r7',
	usedIn: studies.flatMap((s) => [`betlab/${s}`, `betlab/${s}-v2`])
});

/** A site a study's notes name: as its main reference (`main`) or for one device (`borrow`). */
const noted = (section: 'main' | 'borrow', ...studies: string[]) => ({
	projects: ['betlab'],
	set: 'used',
	section,
	usedIn: studies.map((s) => `betlab/${s}`)
});

export const items: SiteRef[] = [
	{
		kind: 'site',
		slug: 'blueyard',
		name: 'BlueYard',
		url: 'https://blueyard.com',
		source: 'betlab-concepts-7',
		tags: r7('m1-material'),
		media: clip('blueyard'),
		notes: {
			'볼 것': '구 하나가 끝까지 남고 장마다 재질과 배경의 빛이 바뀐다.',
			'빌린 것': '물체 하나가 페이지 끝까지 남아 장마다 재질만 바뀌는 구조와, 은은히 빛나는 배경.',
			'두고 온 것': '구 모양, 사탕색 팔레트, 미러볼.'
		}
	},
	{
		kind: 'site',
		slug: 'montfort',
		name: 'Montfort',
		url: 'https://mont-fort.com',
		source: 'betlab-concepts-7',
		tags: r7('h1-haze'),
		media: clip('montfort'),
		notes: {
			'볼 것': '구름 속을 끊김 없이 지나가고, 글이 빈 곳에 작게 놓인다.',
			'빌린 것': '구름 속 하나의 세계를 카메라가 지나가고, 글이 빈 곳에 작은 섬처럼 놓이는 구성.',
			'두고 온 것': '대문자 서체, 강철빛 파랑 일색, 번호 마름모.'
		}
	},
	{
		kind: 'site',
		slug: 'analogue',
		name: 'Analogue',
		url: 'https://www.analogue.co',
		source: 'betlab-concepts-7',
		tags: r7('o1-objects'),
		media: clip('analogue'),
		notes: {
			'볼 것': '물체가 떠 있는 첫 화면과, 회색 무대의 렌더가 글보다 먼저 나오는 구성.',
			'빌린 것': '글보다 물체가 먼저 나오고, 회색 무대 위의 스튜디오 렌더가 화면을 채우는 구성.',
			'두고 온 것': '제품 판매 구성(가격, 리뷰).'
		}
,
		also: [
			{
				project: 'dartwork',
				set: 'used',
				section: 'ideas',
				usedIn: ['dartwork/idea-apart'],
				media: { dir: 'sites/dartwork/refs/media/used', clip: 'analogue.mp4', poster: 'analogue.jpg' },
				notes: {
					'볼 것': '스튜디오 조명 아래 하드웨어 하나가 화면을 차지하고, 밝은 회색 무대에서 제품마다 작은 제목과 버튼만 붙는다.',
					'빌린 것': '밝은 은회색 무대 위에 스튜디오 사진 같은 물건 하나를 크게 세우는 구성.',
					'두고 온 것': '제품 판매 구성(구매 버튼, 재고 띠)과 비스듬히 자른 색면.'
				}
			}
		]
	},
	{
		kind: 'site',
		slug: 'onenergy',
		name: 'ON.energy',
		url: 'https://on.energy',
		source: 'betlab-concepts-7',
		tags: r7('o1-objects'),
		media: clip('onenergy'),
		notes: {
			'볼 것': '단색 렌더 위로 카메라가 물러나며 장비 하나가 장비의 들판이 된다.',
			'빌린 것': '단색 렌더 위로 카메라가 물러나며 전체가 드러나는 움직임만.'
		}
	},
	{
		kind: 'site',
		slug: 'societies',
		name: 'Artificial Societies',
		url: 'https://societies.ai',
		source: 'betlab-concepts-7',
		tags: r7('w1-weave'),
		media: clip('societies'),
		notes: {
			'볼 것': '건축 사진 위의 작은 사각 표지와, 액자에 든 직물 같은 그림.',
			'빌린 것': '꿀빛 건축 사진 위의 작은 사각 표지, 액자에 든 직물 같은 그림, 넓은 여백과 차분한 세리프.'
		},
		aside: '사진과 직물을 실로 잇는 것은 betlab 쪽에서 더한 것입니다.'
	},
	{
		kind: 'site',
		slug: 'the1',
		name: 'THE1',
		url: 'https://the1.amsterdam',
		source: 'betlab-concepts-7',
		tags: r7('p1-print'),
		media: clip('the1'),
		notes: {
			'볼 것': '고정된 색면이 한 장씩 밀려 들어와 겹친다(큰 글자는 따르지 않음).',
			'빌린 것': '고정된 색면이 서로 밀며 겹치는 움직임과, 작은 창이 전면으로 커지는 전환.',
			'두고 온 것': '포스터 크기 글자.'
		}
	},
	{
		kind: 'site',
		slug: 'inferact',
		name: 'Inferact',
		url: 'https://inferact.ai',
		source: 'betlab-concepts-7',
		tags: r7('p1-print'),
		media: clip('inferact'),
		notes: {
			'볼 것': '거친 단색으로 찍은 사진의 질감(도해는 따르지 않음).',
			'빌린 것': '거친 단색 사진 인쇄.',
			'두고 온 것': '청사진 도해.'
		}
	},
	// The main references of the studies' notes
	{
		kind: 'site',
		slug: 'modal',
		name: 'Modal',
		url: 'https://modal.com',
		source: 'betlab-notes-1',
		tags: noted('main', 'a-instrument', 'a2-instrument', 'a3-instrument', 'a3-instrument-v2'),
		media: clip('modal'),
		notes: {
			'볼 것': '녹흑 무대에서 작은 기호로 쌓은 조형이 1초 남짓에 밝아지고, 그 위에 조용한 레귤러 헤드라인이 놓인다.',
			'빌린 것': '가운데 약속 아래로 기호 조형이 첫 화면 아래 절반을 차지하는 구도, 레귤러 굵기 헤드라인, 강조색을 구절과 라벨에만 쓰는 규율, 작은 고정폭 숫자 라벨.',
			'두고 온 것': '녹색과 녹흑 바탕, 굵은 디스플레이, 전면 사진, 그라디언트 헤드라인.'
		},
		aside: '기호 조형의 재료는 betlab 쪽에서 땅속 온도장으로 바꾼 것입니다.'
,
		also: [
			{
				project: 'dartwork',
				set: 'used',
				section: 'ideas',
				usedIn: ['dartwork/idea-shell'],
				media: { dir: 'sites/dartwork/refs/media/used', clip: 'modal.mp4', poster: 'modal.jpg' },
				notes: {
					'볼 것': '검은 바탕에 초록 기호로 쌓은 조형이 밝아지고, 아래로 가면 코드 창과 고정폭 글자의 판이 이어진다.',
					'빌린 것': '어두운 바탕과, 코드 창처럼 고정폭 글자로 짠 판.',
					'두고 온 것': '초록 강조색과 초록 기호 조형, 고객사 로고 띠.'
				}
			}
		]
	},
	{
		kind: 'site',
		slug: 'josephmark',
		name: 'Josephmark',
		url: 'https://josephmark.studio',
		source: 'betlab-notes-1',
		tags: noted('main', 'l1-lens', 'd4-depthdots'),
		media: clip('josephmark'),
		notes: {
			'볼 것': '검은 무대 위에 아주 가는 그로테스크 글과 색이 짙은 작업 이미지가 놓이고, 밝은 장이 어둠을 한 번씩 끊는다.',
			'빌린 것': '검은 무대와 가는 300 굵기의 제목, 색은 작업물 안에만 두는 규율, 1px 윤곽의 알약 버튼, 모서리 없는 그림.',
			'두고 온 것': '순검정과 돌색, Scto Grotesk 서체, 쇼릴 몽타주, 글만 있는 280px 첫 화면, 화살표 아이콘과 대문자 라벨.'
		},
		aside: 'L1은 이 사이트를 주 참고로 삼았고, D4는 화면의 틀과 버튼만 가져왔습니다.'
	},
	{
		kind: 'site',
		slug: 'datalands',
		name: 'Datalands',
		url: 'https://datalands.co',
		source: 'betlab-notes-1',
		tags: noted('main', 'k5-data-v2'),
		media: clip('datalands'),
		notes: {
			'볼 것': '검은 바탕에 화면 폭을 채우는 이름 조형으로 열고, 색이 강한 데이터 그래픽 사례가 이어진 뒤 색을 뒤집은 포스터로 닫는다.',
			'빌린 것': '화면 폭의 이름 조형으로 여는 첫 화면, 담담한 문장과 큰 조형의 대비, 번호 색인, 색을 뒤집은 끝 포스터.',
			'두고 온 것': '검정에 분홍과 하늘색을 쓴 마무리, Basis Grotesque와 Martian Mono, 캡슐과 원 화살표 버튼, 엇갈린 둥근 사진 갤러리.'
		},
		aside: '이름 조형은 betlab 쪽에서 점으로 다시 지었습니다.'
	},
	// One device borrowed
	{
		kind: 'site',
		slug: 'mercury',
		name: 'Mercury',
		url: 'https://mercury.com',
		source: 'betlab-notes-7',
		tags: noted('borrow', 'h1-haze', 'h1-haze-v2'),
		media: clip('mercury'),
		notes: {
			'볼 것': '안개 낀 산 풍경 한가운데 책상과 의자가 놓인 첫 화면이, 스크롤에 맞춰 그 책상의 노트북 화면으로 다가간다.',
			'빌린 것': '풍경 속에 뜻밖의 사물 하나를 또렷하게 놓는 한 수만.'
		},
		aside: 'betlab 쪽에서는 그 사물을 안개를 가로지르는 빛줄 하나로 바꿨습니다.'
	},
	{
		kind: 'site',
		slug: 'alethia',
		name: 'Alethia',
		url: 'https://www.alethia.earth',
		source: 'betlab-notes-7',
		tags: noted('borrow', 'o1-objects', 'o1-objects-v2'),
		media: clip('alethia'),
		notes: {
			'볼 것': '어두운 숲빛 무대에 이끼 낀 돌이 떠 있고, 가는 조준 사각형과 작은 판독 표지가 그 위에 붙는다.',
			'빌린 것': '표본에 붙는 조준 사각형과 작은 판독 표지.',
			'두고 온 것': '초록 팔레트와 Geist 서체.'
		}
	},
	{
		kind: 'site',
		slug: 'co2is',
		name: 'co2.is',
		url: 'https://www.co2.is',
		source: 'betlab-notes-7',
		tags: noted('borrow', 'p1-print', 'p1-print-v2'),
		media: clip('co2is'),
		notes: {
			'볼 것': '흰 바탕의 가는 세리프 문장 아래로 파랑 낟알의 지형 인쇄가 화면 폭을 채우고, 색은 장마다 따로 온다.',
			'빌린 것': '색은 장 단위로 오고 문단에 번지지 않는 규율과, 크고 평범한 링크로 닫는 색인.'
		},
		aside: '거친 단색 인쇄의 질감도 Inferact와 함께 이 사이트를 본보기로 삼았습니다.'
	},
	{
		kind: 'site',
		slug: 'vac',
		name: 'V–A–C',
		url: 'https://v-a-c.org/en',
		source: 'betlab-notes-1',
		tags: noted('borrow', 'l1-lens'),
		media: clip('vac'),
		notes: {
			'볼 것': '흰 바탕에서 가는 선이 메뉴와 글과 사진을 이어, 사이트 전체가 주석 달린 색인처럼 읽힌다.',
			'빌린 것': '가는 선이 글과 그림을 이어 주는 주석의 문법.'
		},
		aside: 'betlab 쪽에서는 렌즈 링에서 나온 지시선과 고정폭 두세 줄로 옮겼습니다.'
	},
	{
		kind: 'site',
		slug: 'corticallabs',
		name: 'Cortical Labs',
		url: 'https://corticallabs.com',
		source: 'betlab-notes-1',
		tags: noted('borrow', 'd2-nature'),
		media: clip('corticallabs'),
		notes: {
			'볼 것': '세로 골 유리 너머로 본 듯한 흐린 빛이 첫 화면 전체에 깔리고, 그 위에 큰 문장이 놓인다.',
			'빌린 것': '세로 골 유리 굴절 하나, 장면이 넘어가는 경계 띠에서만.'
		}
	}
];
