// 화면에 서는 글은 모두 여기에 둔다.
export type SpotData = {
	/** 사진의 왼쪽 위에서 잰 자리(%) */
	x: number;
	y: number;
	name: string;
	value?: string;
	/** 이름표가 표식의 어느 쪽에 서는가 */
	side?: 'right' | 'left' | 'above' | 'below';
};

export type Photo = { src: string; alt: string; spots: SpotData[] };
export type Bundle = { key: string; name: string; phrase: string; body: string; terms: string[]; photos: Photo[] };
export type Article = { date: string; title: string; excerpt: string; photo: Photo };
export type Record = { date: string; kind: string; title: string; line: string; photo: Photo };

export const site = {
	name: '그린리모델링 인재양성 사업단',
	belongs: '전남대학교 건축학부',
	title: '그린리모델링 인재양성 사업단 — 전남대학교 건축학부',
	description:
		'낡은 건물의 에너지를 진단하고 고치는 일을 가르칩니다. 단열과 창호, 기밀, 환기와 냉난방 설비, 재생에너지까지 그린리모델링의 흐름을 따라 배우는 과정입니다.'
};

export const menu = [
	{ label: '과정 소개', href: '#course' },
	{ label: '공지', href: '#notice' },
	{ label: '소식', href: '#news' },
	{ label: '활동', href: '#activity' }
];

export const applyLink = { label: '지원 안내', href: '#apply' };

export const hero = {
	title: ['새는 열을 읽고', '건물을 고칩니다'],
	lead: '그린리모델링 인재양성 사업단은 낡은 건물의 에너지를 진단하고 고치는 일을 가르칩니다.',
	condition: '바깥 공기 −2 °C, 실내 20 °C일 때 바깥 표면의 온도',
	spotsLabel: '건물에서 짚은 자리',
	railLabel: '고치는 순서',
	steps: [
		{
			key: 'diagnose',
			name: '진단',
			title: '먼저, 어디서 새는지 봅니다',
			body: '붉을수록 열이 많이 빠져나가는 자리입니다. 홑유리 창과 알루미늄 창틀, 층마다 내민 슬래브 끝, 지붕 끝이 먼저 드러납니다.'
		},
		{
			key: 'window',
			name: '창호',
			title: '창을 바꾸면',
			body: '홑유리 알루미늄 창을 단열 창호로 바꾸고 창 둘레의 틈을 막습니다. 창에서 새던 열이 먼저 걷힙니다.'
		},
		{
			key: 'wall',
			name: '외단열',
			title: '벽을 바깥에서 감싸면',
			body: '단열재를 벽 바깥에 붙이면 층마다 내민 슬래브 끝의 열교까지 한 겹으로 덮입니다.'
		},
		{
			key: 'roof',
			name: '옥상',
			title: '옥상까지 고치면',
			body: '지붕을 단열하고 그 위에 태양광과 히트펌프를 올립니다. 덜 새는 건물이 쓸 에너지를 스스로 만듭니다.'
		},
		{
			key: 'after',
			name: '고친 뒤',
			title: '같은 건물, 고친 뒤',
			body: '붉은색이 걷힌 자리에 건물의 제 색이 남습니다.'
		}
	],
	more: { label: '과정 살펴보기', href: '#course' }
};

export const course: { title: string[]; lead: string; axisNote: string; bundles: Bundle[] } = {
	title: ['진단에서 검증까지,', '고치는 순서대로 배웁니다'],
	lead: '과정은 건물을 고치는 일의 흐름을 따라갑니다. 새는 자리를 찾고, 겉을 고치고, 설비를 바꾸고, 에너지를 만들고, 고친 결과를 다시 잽니다.',
	axisNote: '단계를 지날수록 새는 열이 줄어듭니다',
	bundles: [
		{
			key: 'diagnose',
			name: '진단',
			phrase: '새는 자리를 찾는다',
			body: '건물이 지금 에너지를 어떻게 쓰는지부터 읽습니다. 열화상으로 새는 자리를 찾고, 벽과 창의 성능을 재고, 시뮬레이션으로 어디를 고치면 무엇이 달라질지 가늠합니다.',
			terms: ['에너지 진단', '열화상', '실측', '시뮬레이션'],
			photos: [
				{
					src: 'c-diag.webp',
					alt: '겨울 아침, 낡은 4층 건물의 입면을 열화상 카메라로 살피는 사람의 뒷모습',
					spots: [{ x: 41, y: 56, name: '열화상 카메라', side: 'right' }]
				}
			]
		},
		{
			key: 'envelope',
			name: '외피',
			phrase: '단열과 창호, 기밀',
			body: '열이 드나드는 건물의 겉을 고칩니다. 벽을 바깥에서 단열하고, 창을 바꾸고, 창 둘레와 이음매의 틈을 막아 열교와 새는 바람을 줄이는 법을 배웁니다.',
			terms: ['단열', '창호', '기밀', '열교'],
			photos: [
				{
					src: 'c-wall.webp',
					alt: '비계 위에서 타일 외벽에 회색 단열재 판을 붙이고 바탕을 바르는 모습',
					spots: [
						{ x: 45, y: 45, name: '외단열재', side: 'right' },
						{ x: 27, y: 60.5, name: '슬래브 끝', side: 'below' }
					]
				},
				{
					src: 'c-window.webp',
					alt: '새 창틀의 둘레에 기밀 테이프를 눌러 붙이는 장갑 낀 손',
					spots: [
						{ x: 52, y: 50, name: '기밀 테이프', side: 'left' },
						{ x: 80, y: 28, name: '외단열재', side: 'below' }
					]
				}
			]
		},
		{
			key: 'system',
			name: '설비',
			phrase: '환기와 냉난방',
			body: '덜 새는 건물에 맞는 설비를 고릅니다. 열을 되찾으며 환기하는 열회수 환기장치와 히트펌프 냉난방을 다루고, 실내가 쾌적한지를 함께 봅니다.',
			terms: ['환기', '냉난방', '히트펌프', '실내 쾌적'],
			photos: [
				{
					src: 'c-hvac.webp',
					alt: '천장을 열어 드러난 열회수 환기장치와 은색 덕트',
					spots: [
						{ x: 45, y: 49, name: '열회수 환기장치', side: 'right' },
						{ x: 22, y: 46, name: '덕트', side: 'above' }
					]
				}
			]
		},
		{
			key: 'renewable',
			name: '재생에너지',
			phrase: '건물에서 만든다',
			body: '줄인 뒤에 남는 에너지는 건물에서 만듭니다. 옥상 태양광을 놓는 자리와 방향을 정하고, 만든 전기를 설비와 잇는 법을 배웁니다.',
			terms: ['태양광', '재생에너지'],
			photos: [
				{
					src: 'c-roof.webp',
					alt: '옥상에 줄지어 놓인 태양광 모듈과 히트펌프 실외기',
					spots: [
						{ x: 72, y: 58, name: '태양광 모듈', side: 'above' },
						{ x: 16, y: 60, name: '히트펌프 실외기', side: 'above' }
					]
				}
			]
		},
		{
			key: 'verify',
			name: '검증',
			phrase: '고친 뒤 다시 잰다',
			body: '고친 건물이 계획대로 움직이는지 다시 잽니다. 기밀 시험과 실측으로 고치기 전과 견주고, 그 결과를 다음 설계로 돌려보냅니다.',
			terms: ['기밀 시험', '실측', '검증'],
			photos: [
				{
					src: 'c-verify.webp',
					alt: '외단열과 새 창호로 고친 입면의 부분',
					spots: [
						{ x: 18.5, y: 22, name: '창 유리', value: '−1.2 °C', side: 'below' },
						{ x: 56, y: 30, name: '외벽', value: '−1.9 °C', side: 'right' }
					]
				}
			]
		}
	]
};

export const notice = {
	title: '공지',
	lead: '모집과 일정, 신청 안내를 올립니다.',
	rows: [
		{ date: '2026.12.08', kind: '모집', title: '겨울 학기 과정 지원 안내' },
		{ date: '2026.12.03', kind: '행사', title: '과정 설명회 안내' },
		{ date: '2026.11.24', kind: '신청', title: '현장 답사 참가 신청' },
		{ date: '2026.11.17', kind: '안내', title: '지원 서류 제출 안내' },
		{ date: '2026.11.05', kind: '안내', title: '실습실 이용 안내' },
		{ date: '2026.10.27', kind: '신청', title: '열화상 카메라 사용 교육 신청' }
	]
};

export const news: { title: string; items: Article[] } = {
	title: '소식',
	items: [
		{
			date: '2026.12.04',
			title: '단열 성능을 직접 재 본 하루',
			excerpt:
				'낡은 강의실의 창 아래 벽에 열류 센서를 붙이고 하루 동안 벽을 지나는 열을 기록했습니다. 도면의 값과 잰 값이 어떻게 다른지 견주어 보았습니다.',
			photo: {
				src: 'n-flux.webp',
				alt: '강의실 창 아래 벽에 센서를 붙이는 두 학생의 뒷모습',
				spots: [{ x: 49.5, y: 55, name: '열류 센서', side: 'above' }]
			}
		},
		{
			date: '2026.11.26',
			title: '창호의 단면을 나란히 놓고 보다',
			excerpt: '알루미늄 단창과 단열 창호의 단면을 잘라 나란히 놓고, 열이 어디로 지나가는지 짚어 보았습니다.',
			photo: {
				src: 'n-section.webp',
				alt: '작업대 위에 나란히 놓인 낡은 알루미늄 창과 새 단열 창호의 단면',
				spots: [
					{ x: 27, y: 47, name: '알루미늄 단창', side: 'above' },
					{ x: 54, y: 62, name: '단열 창호', side: 'below' }
				]
			}
		},
		{
			date: '2026.11.12',
			title: '모서리의 열교를 모형으로 풀다',
			excerpt: '벽과 슬래브가 만나는 모서리를 모형으로 만들며, 단열재가 끊기지 않게 잇는 방법을 찾았습니다.',
			photo: {
				src: 'n-model.webp',
				alt: '단열재를 덧댄 벽체 모서리 모형을 조립하는 손',
				spots: [{ x: 62, y: 53, name: '단열재', side: 'right' }]
			}
		}
	]
};

export const activity: { title: string; lead: string; prev: string; next: string; stripLabel: string; items: Record[] } = {
	title: '활동',
	lead: '실습과 답사, 측정의 기록을 사진으로 남깁니다.',
	prev: '이전 사진',
	next: '다음 사진',
	stripLabel: '활동 사진',
	items: [
		{
			date: '2026.12.02',
			kind: '현장 답사',
			title: '비계가 선 외벽 앞에서',
			line: '외단열 공사가 한창인 건물을 찾아 공정을 살폈습니다.',
			photo: {
				src: 'a-site.webp',
				alt: '비계가 선 건물 앞에 안전모를 쓰고 선 학생들의 뒷모습',
				spots: [{ x: 47, y: 55, name: '외단열 공사', side: 'right' }]
			}
		},
		{
			date: '2026.11.28',
			kind: '기밀 시험',
			title: '문에 송풍기를 달고',
			line: '건물의 틈으로 새는 바람의 양을 쟀습니다.',
			photo: {
				src: 'a-blower.webp',
				alt: '출입문에 붉은 천과 송풍기를 달고 기밀 시험을 하는 모습',
				spots: [{ x: 27, y: 82, name: '송풍기', side: 'left' }]
			}
		},
		{
			date: '2026.11.20',
			kind: '재료',
			title: '단열재를 손으로 만져 보다',
			line: '여러 단열재의 두께와 무게를 재며 견주었습니다.',
			photo: {
				src: 'a-samples.webp',
				alt: '작업대 위에 놓인 여러 단열재 샘플과 두께를 재는 손',
				spots: [{ x: 47, y: 80, name: '단열재 샘플', side: 'below' }]
			}
		},
		{
			date: '2026.11.14',
			kind: '강평',
			title: '상세 도면을 벽에 걸고',
			line: '창 둘레와 슬래브 끝의 상세를 서로 설명하고 고쳤습니다.',
			photo: {
				src: 'a-crit.webp',
				alt: '벽에 건 상세 도면 앞에 둘러앉은 학생들의 뒷모습',
				spots: []
			}
		},
		{
			date: '2026.11.06',
			kind: '옥상',
			title: '태양광 모듈 아래를 들여다보다',
			line: '모듈을 받치는 틀과 배선을 따라가며 살폈습니다.',
			photo: {
				src: 'a-pv.webp',
				alt: '옥상의 태양광 모듈 곁에 쪼그려 앉아 아래를 살피는 사람',
				spots: [{ x: 30, y: 72, name: '태양광 모듈', side: 'above' }]
			}
		},
		{
			date: '2026.10.30',
			kind: '실내 환경',
			title: '강의실의 온도와 기류를 재다',
			line: '흑구 온도계와 풍속계를 세우고 자리마다 값을 적었습니다.',
			photo: {
				src: 'a-comfort.webp',
				alt: '강의실 가운데 삼각대에 세운 측정기와 값을 적는 사람의 뒷모습',
				spots: [{ x: 45, y: 23, name: '흑구 온도계', side: 'left' }]
			}
		},
		{
			date: '2026.10.22',
			kind: '시공 실습',
			title: '창을 끼우고 둘레를 막다',
			line: '실물 크기의 벽체에 창을 달고 둘레를 꼼꼼히 막았습니다.',
			photo: {
				src: 'a-mock.webp',
				alt: '실습장의 목조 벽체에 창을 끼우고 둘레를 눌러 붙이는 두 사람',
				spots: []
			}
		}
	]
};

export const closing = {
	title: ['고치는 일을 배울', '학생을 기다립니다'],
	body: '낡은 건물을 읽고, 고치고, 고친 뒤를 확인하는 일을 함께 배웁니다. 모집 소식은 공지에 올립니다.',
	primary: { label: '공지 보기', href: '#notice' },
	secondary: { label: '과정 다시 보기', href: '#course' },
	alt: '해 질 무렵, 외단열과 새 창호로 고친 건물의 창마다 불이 켜진 모습',
	spotsLabel: '고친 자리',
	spots: [
		{ x: 52, y: 14.3, name: '태양광', side: 'above' },
		{ x: 73.2, y: 14.2, name: '히트펌프', side: 'above' },
		{ x: 51.5, y: 28.5, name: '외부 차양', side: 'right' },
		{ x: 40.6, y: 45.5, name: '단열 창호', side: 'below' },
		{ x: 46.2, y: 62.5, name: '외단열', side: 'below' }
	] satisfies SpotData[],
	spotsPhone: [
		{ x: 30, y: 14.8, name: '태양광', side: 'below' },
		{ x: 76, y: 14.2, name: '히트펌프', side: 'below' },
		{ x: 19, y: 30, name: '단열 창호', side: 'below' },
		{ x: 57.6, y: 45, name: '외부 차양', side: 'below' },
		{ x: 22, y: 69, name: '외단열', side: 'right' }
	] satisfies SpotData[]
};
