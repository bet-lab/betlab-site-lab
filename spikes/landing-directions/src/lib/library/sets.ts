// 묶음: the sets a 참고 page shows its items under, in the order a page lists them. An item names
// its set (`tags.set`); a page takes the sets of the kind its tab shows that hold any of the project's
// items. A set's id is in the page's address (`?lens=<set>`), so it stays.
import type { RefSet } from './types.js';

export const sets: RefSet[] = [
	// Sites (the 사이트 tab)
	{
		id: 'public',
		kind: 'site',
		name: '일반인',
		about: [
			['독자', '연구를 처음 듣는 사람'],
			['첫 5초', '생활 장면이 먼저 오고, 기술은 그 위에 얇게 얹힌다'],
			['와우', '사진·영상이 화면을 여는 순간']
		]
	},
	{
		id: 'industry',
		kind: 'site',
		name: '인더스트리',
		about: [
			['독자', '함께 일할 회사·기관'],
			['첫 5초', '물체 하나가 무대에 서고, 실제로 돌아가는 것이 보인다'],
			['와우', '실물이 도면·계측 화면으로 바뀌는 순간']
		]
	},
	{
		id: 'research',
		kind: 'site',
		name: '연구자',
		about: [
			['독자', '같은 분야의 연구자·학생'],
			['첫 5초', '데이터가 그림이 된다 — 선, 면, 지형'],
			['와우', '한 무대에서 단계마다 한 가지씩 달라지는 순간']
		]
	},
	{
		id: 'lab',
		kind: 'site',
		name: '연구소 구성',
		about: [
			['볼 것', '큰 주제를 어떻게 늘어놓고, 주제 페이지로 어떻게 넘기는가'],
			['기준', 'Google DeepMind의 메뉴와 페이지 구성'],
			['디테일', '주제마다 그려 넣은 아이콘과 카드']
		]
	},
	{
		id: 'r1',
		kind: 'site',
		name: '1차 · 스타일',
		about: [
			['볼 것', '색, 서체, 조형까지 사이트 전체의 스타일'],
			['모은 곳', '테크 회사·개발 도구·연구 조직'],
			['뺀 곳', '지금 사이트의 방향(어두운 무대와 밝은 종이, 흑백)과 betlab 시안이 주 참고로 쓴 사이트']
		],
		sections: [
			{ id: 'light-tool', name: '밝은 기술 도구', note: '개발 도구·인프라 회사의 밝은 판입니다. 넓은 흰 여백에 가는 선의 도해와 떠 있는 조형 하나로 기술을 보여 줍니다.' },
			{ id: 'dark-tool', name: '어두운 기술 무대', note: '검은 바탕에 빛으로 지은 조형, 가는 격자, 작은 고정폭 표시가 놓입니다. 지금 사이트의 흑백 무대와 달리 색 신호가 하나씩 있습니다.' },
			{ id: 'science', name: '계측과 과학 도해', note: '연구·계측 회사들의 판입니다. 가는 규칙선과 도면 같은 배치 위에서 데이터 그림이 주인공이 됩니다. dartwork의 연구 이력과 가장 바로 이어집니다.' },
			{ id: 'editorial', name: '연구소 에디토리얼', note: 'AI 연구 조직이 쓰는 차분한 종이와 세리프입니다. 블로그와 책 연재가 많은 dartwork에서 글을 주인공으로 세우는 결입니다.' },
			{ id: 'scene', name: '장면으로 여는 첫 화면', note: '첫 화면을 영상·3D·생성 이미지 한 장면으로 엽니다. 그림은 Magnific으로 한 톤의 세트를 만들어 쓸 수 있습니다.' },
			{ id: 'code', name: '코드와 터미널의 말투', note: '개발자가 읽는 문서와 터미널의 말투를 사이트 전체에 씁니다. 오픈소스 제품을 앞에 세울 때 맞는 결입니다.' },
			{ id: 'swiss', name: '스위스 격자와 과감한 한 방', note: '흰 바탕의 엄격한 격자와 큰 그로테스크 위에, 강한 이미지나 색을 한 번씩 터뜨립니다.' }
		]
	},
	{
		id: 'r2',
		kind: 'site',
		name: '2차 · 스크롤 흐름',
		about: [
			['볼 것', '스크롤 전체가 한 편으로 이어지는가'],
			['이음매', '앞 장면의 무엇이 다음 장면으로 넘어가는가'],
			['화면', '첫 화면부터 끝까지, 같은 간격의 열두 장']
		],
		sections: [
			{ id: 'A', name: 'A · 한 오브젝트가 표현을 바꾼다', note: '같은 물건이 사진, 열화상, 선 도식, 사양표로 모습을 바꾸며 장면을 잇는다.' },
			{ id: 'B', name: 'B · 한 공간 안에 증거', note: '사례가 따로 섹션으로 나오지 않고, 같은 공간이나 표면 위에 놓인다.' },
			{ id: 'C', name: 'C · 실물과 도식을 오간다', note: '실사 위에 같은 대상의 선 도면이 그려지고, 첫 도면이 끝에 다시 나온다.' },
			{ id: 'D', name: 'D · 같은 틀, 한 색', note: '틀과 조명, 색을 하나로 정해 두고 분야와 영상만 바꿔 끼운다.' },
			{ id: 'E', name: 'E · 빛과 시간, 수미상관', note: '낮에서 밤으로 빛이 바뀌거나, 첫 장면이 끝에 돌아와 한 편으로 닫힌다.' },
			{ id: 'anti', name: '반면교사', note: '앞에서 세운 장치가 중간에 꺼지고, 뒤는 목록이나 표로 끝난다.' },
			{ id: 'more', name: '그 밖' },
			{
				id: 'later',
				name: '다시 찍은 곳',
				note: '처음에는 입장 화면이나 먹지 않는 스크롤에 막혀 판단에서 뺐던 곳입니다. 스크롤로 넘어가지 않는 곳은 그 사이트의 조작(누르고 있기, 포인터, 운전, 버튼)으로 열두 장을 채웠습니다.'
			}
		]
	},
	{
		id: 'used',
		kind: 'site',
		name: '시안에 쓴 참고',
		about: [
			['볼 것', '시안이 구조나 움직임을 빌려 온 곳 — 무엇을 빌렸고 무엇은 두고 왔는지'],
			['쓰인 시안', '사이트마다 아래에, 시안 번호나 구상 이름으로'],
			['화면', '스크롤 녹화 한 편']
		],
		// Shared by every project: each page shows its own project's items under these headings.
		sections: [
			{ id: 'r7', name: '7차 — 컨셉을 고를 때 함께 본 녹화' },
			{ id: 'main', name: '주 참고 — 시안의 틀을 잡은 곳', note: '시안의 구도, 서체, 색의 규율을 이 사이트에 맞춰 정했습니다.' },
			{ id: 'borrow', name: '한 수만 빌린 곳', note: '시안이 이 사이트에서 장치 하나만 가져왔습니다. 나머지는 시안의 주 참고를 따릅니다.' },
			{
				id: 'ideas',
				name: '구상 첫 묶음이 본 곳',
				note: '어느 구상이 이 사이트를 봤는지는 기록에 있고, 무엇을 빌렸는지는 구상 페이지를 보고 되짚었습니다.'
			}
		]
	},
	{
		id: 'seen',
		kind: 'site',
		name: '관찰만 한 곳',
		about: [
			['볼 것', '컨셉을 찾을 때 보기만 하고 시안에는 쓰지 않은 곳'],
			['화면', '첫 화면부터 끝까지, 같은 간격의 열두 장']
		],
		sections: [
			{ id: 'r7', name: '7차 — 움직임만 보고 녹화하지 않은 곳', note: '7차 컨셉을 찾을 때 열여섯 곳의 스크롤을 관찰했고, 그중 일곱 곳만 녹화해 함께 봤습니다. 여기는 녹화하지 않았고 다른 묶음에도 없는 곳입니다.' },
			{ id: 'r3', name: '3차 — 컨셉 참고 시트에 붙인 곳' }
		]
	},
	// Effects (the 효과 tab)
	{ id: 'motion', kind: 'effect', name: '점이 아닌 동적 장치 — 흐르는 선, 렌즈, 등고선, 띠' },
	{ id: 'stage', kind: 'effect', name: '주 무대 — 스크롤 전체를 끌고 가는 효과' },
	{ id: 'section', kind: 'effect', name: '구역 — 넘어가고, 읽히고, 이어지는 효과' },
	// Pages of our own (the 구상 tab)
	{
		id: 'effects-board',
		kind: 'idea',
		name: '효과 스케치',
		about: [
			['볼 것', '같은 뼈대(여는 화면 · 다섯 분야 · 끝)에 효과만 달리 입힌 여섯'],
			['화면', '저절로 넘어가는 녹화 한 편, 페이지를 열면 직접 스크롤']
		]
	},
	{
		id: 'ideas',
		kind: 'idea',
		name: '랜딩 구상',
		about: [
			['볼 것', '뼈대 · 조작 · 매체가 서로 다른 랜딩의 구상'],
			['화면', '자동 시연 녹화 한 편, 페이지를 열면 직접 조작']
		],
		sections: [
			{ id: 'ideas-1', name: '첫 묶음' },
			{ id: 'ideas-2', name: '둘째 묶음' }
		]
	}
];
