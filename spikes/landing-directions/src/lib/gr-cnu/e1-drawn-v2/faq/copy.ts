// What is asked, and what the page answers, in its four groups. What changes from year to year — the terms, the days — is in
// the calls and the notices, not here.
import { FAQ } from '../content.js';
import type { Link } from '../site.js';

export const OPEN = {
	title: { d: ['자주 묻는 질문'], p: ['자주 묻는 질문'] },
	lead: ['그린리모델링과 과정, 지원,', '사이트 이용에 관해 자주 묻는 것들입니다.']
};

export type Asked = { q: string; a: string[]; actions: Link[] };

/** E1's answer to a question, by the question */
const e1 = (q: string) => FAQ.find((item) => item.q === q)!.a;

export const GROUPS: { name: string; of: Asked[] }[] = [
	{
		name: '그린리모델링',
		of: [
			{
				q: '주택만 고칠 수 있나요?',
				a: e1('그린리모델링은 집을 고치는 일인가요?'),
				actions: [{ label: '그린리모델링이란?', path: 'gr/' }]
			},
			{
				q: '새로 짓는 것과 무엇이 다른가요?',
				a: e1('새로 짓는 것과 무엇이 다른가요?'),
				actions: [{ label: '그린리모델링이란?', path: 'gr/' }]
			}
		]
	},
	{
		name: '과정',
		of: [
			{
				q: '무엇을 배우는 과정인가요?',
				a: [
					'오래된 건물 한 채를 읽고, 탄소를 덜 쓰는 건물로 다시 그리고, 고친 만큼 확인하는 일을 배웁니다. 두 전공이 기초와 심화를 거쳐 종합설계에서 만납니다.'
				],
				actions: [{ label: '이수 체계', path: 'curriculum/' }]
			},
			{
				q: '다른 전공의 과목도 듣나요?',
				a: ['네. 한 학부 안의 두 전공이라 서로의 과목을 듣습니다. 심화의 코어와 종합설계는 두 전공이 함께 합니다.'],
				actions: [{ label: '이수 체계', path: 'curriculum/' }]
			},
			{
				q: '과목과 일정은 어디에서 보나요?',
				a: ['단계마다 듣는 과목은 교과목 쪽에 있습니다. 이번 학기에 여는 과목과 시간표는 공지의 학사 분류로 알립니다.'],
				actions: [
					{ label: '교과목', path: 'curriculum/courses/' },
					{ label: '학사 공지', path: 'news/notices/?kind=학사' }
				]
			}
		]
	},
	{
		name: '지원',
		of: [
			{
				q: '누가 지원할 수 있나요?',
				a: [
					'건축학부의 두 전공, 건축공학전공과 건축\u00a0·\u00a0도시설계전공의 재학생이 지원할 수 있습니다. 학년과 이수 학점, 평점 기준은 회차마다 모집 요강에 적습니다.'
				],
				actions: [{ label: '모집 안내', path: 'apply/' }]
			},
			{
				q: '어떻게 뽑나요?',
				a: ['학업계획서와 지원동기서로 서류를 보고, 면접에서 진로 계획과 참여 의지를 듣습니다. 둘을 함께 보고 뽑습니다.'],
				actions: [{ label: '선발 절차', path: 'apply/' }]
			},
			{
				q: '모집 일정은 어디에서 확인하나요?',
				a: e1('모집 일정은 어디에서 확인하나요?'),
				actions: [{ label: '모집 공지', path: 'news/notices/?kind=모집' }]
			},
			{
				q: '장학은 어떻게 받나요?',
				a: ['이수한 학점이 단계에 이를 때마다 받습니다. 공모전이나 학회 발표처럼 교과 밖에서 거둔 성과에는 장려금이 따로 있습니다.'],
				actions: [{ label: '장학 제도', path: 'apply/scholarship/' }]
			}
		]
	},
	{
		name: '사이트',
		of: [
			{
				q: '로그인은 누가 하나요?',
				a: e1('로그인은 누가 하나요?'),
				actions: [
					{ label: '로그인', path: 'login/' },
					{ label: '계정 문의', path: 'about/location/#contact' }
				]
			},
			{
				q: '활동 사진은 누가 올리나요?',
				a: e1('활동 사진은 누가 올리나요?'),
				actions: [{ label: '활동 사진', path: 'activity/' }]
			}
		]
	}
];

/** Words said in one breath: no line ends inside them, and none begins with the dot between two names. */
const BREATHS = [
	'두 전공',
	'매일 머무는',
	'함께 쓰는',
	'쓰임을 살리면서',
	'허물고 새로 지을 때',
	'덜 쓰는 건물로',
	'다시 그리고',
	'고친 만큼',
	'확인하는 일을',
	'서로의 과목을',
	'교과목 쪽에 있습니다',
	'이번 학기에 여는',
	'지원할 수 있습니다',
	'평점 기준은',
	'서류를 보고',
	'진로 계획과',
	'참여 의지를 듣습니다',
	'이를 때마다',
	'학회 발표처럼',
	'운영진이 씁니다',
	'신청한 활동',
	'리뷰 같은 활동을'
];
export const said = (s: string) => BREATHS.reduce((t, b) => t.replaceAll(b, b.replaceAll(' ', '\u00a0')), s.replaceAll(' · ', '\u00a0· '));

/** What the picture shows, for one who does not see it. */
export const ALT =
	'설계실 창가의 탁자. 왼쪽 반은 낡은 그대로이고 오른쪽 반은 단열재와 창, 태양광 패널로 고친 삼 층 건물의 모형이 스탠드 곁에 놓여 있고, 서류철과 물컵 두 개가 있다. 창밖으로 학교와 관공서, 아파트와 집들이 있는 동네가 보인다.';
