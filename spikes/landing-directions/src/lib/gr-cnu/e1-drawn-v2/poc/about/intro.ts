// The words of the 사업단 소개 draft (about/poc-d/): what the programme is and the education it aims at,
// in the order of its plan — why it was set up, the aim and the person it raises, the three ways it
// teaches, the steps a student takes, the region it works with, and the teams that run it. Every line is
// the plan's own point told plainly; no amount, credit, course, head count, person or partner is named.
import type { Lines } from '../../walk/copy.js';

const same = (...l: string[]): Lines => ({ d: l, p: l });

export const ABOUT_D = {
	title: same('사업단 소개'),
	lead: '전남대학교 건축학부의 그린리모델링 인재양성 사업단입니다. 오래된 건물을 고쳐 에너지 사용과 탄소 배출을 줄이는 일, 그 일을 이끌 전문가를 기릅니다.',

	whyHead: '사업단이 생긴 까닭',
	why: [
		{ key: '탄소중립', line: '2050 탄소중립을 이루려면 이미 지어진 건물의 에너지 효율을 높여야 합니다.' },
		{ key: '낡은 건물', line: '광주와 전남은 지은 지 30년이 넘은 주택이 절반을 넘습니다.' },
		{ key: '사람', line: '그러나 이 일을 맡을 산업과 전문 인력은 수도권에 몰려 있습니다.' }
	],
	whyThen: {
		d: ['그래서 지역의 건물과 도시를 잘 알고', '바로 현장에 나설 전문가를 지역에서 기릅니다.'],
		p: ['그래서 지역의 건물과', '도시를 잘 알고', '바로 현장에 나설 전문가를', '지역에서 기릅니다.']
	} as Lines,

	visionHead: '비전',
	personHead: '기르려는 사람',
	person: '건물의 성능과 도시의 맥락을 함께 읽고, 현장의 문제를 스스로 풀어내는 실무형 전문가',

	waysHead: '지향하는 교육',
	ways: [
		{
			key: '융합',
			head: '두 전공이 한 건물을 함께 고칩니다',
			line: '건축공학과 건축 · 도시설계, 두 전공의 학생이 서로의 과목을 듣고 한 프로젝트를 함께 합니다. 성능을 따지는 일과 공간을 다시 그리는 일이 한 안에서 만납니다.'
		},
		{
			key: '현장',
			head: '실제 건물에서 배웁니다',
			line: '실제 사업 대상지를 두고 프로젝트를 하고, 현장의 전문가가 멘토로 수업에 함께합니다. 방학에는 지역의 기관과 회사에서 인턴십을 합니다.'
		},
		{
			key: '세계',
			head: '세계의 연구와 만납니다',
			line: '탄소중립 건축을 앞서 연구하는 해외 연구자를 초청해 세미나를 열고, 국제 학술대회에서 연구를 발표할 기회를 엽니다.'
		}
	],

	stepsHead: '배움의 흐름',
	steps: [
		{
			key: '기초',
			head: '바탕을 다집니다',
			line: '전공마다 건물과 도시를 읽는 바탕을 다지고, 1:1 지도교수와 진로를 그립니다.',
			photo: 'a04'
		},
		{
			key: '심화',
			head: '함께 풀어 봅니다',
			line: '두 전공이 함께 듣는 코어 교과에서 프로젝트로 배우고, 현장의 전문가가 수업에 함께합니다.',
			photo: 'a11'
		},
		{
			key: '종합설계 · 현장',
			head: '현장에서 완성합니다',
			line: '낡은 건물 한 곳의 에너지 성능과 공간의 가치를 함께 높이는 종합설계를 완성하고, 인턴십과 학회 발표로 이어 갑니다.',
			photo: 'a01'
		}
	],
	stepsMore: { label: '이수 체계 보기', path: 'curriculum/' },

	regionHead: '지역과 함께',
	regionTitle: {
		d: ['지역에서 배우고,', '지역에서 일합니다'],
		p: ['지역에서 배우고,', '지역에서 일합니다']
	} as Lines,
	regionLine: '지역의 기관과 기업이 교육에 함께하고, 과정을 마친 학생은 지역의 기업과 기관으로 나아갑니다. 지역에 자리 잡은 선배는 다시 후배의 멘토가 됩니다.',
	loop: [
		{ key: '배우고', line: '두 전공이 함께, 현장에서' },
		{ key: '일하고', line: '지역의 기업과 기관에서' },
		{ key: '키우고', line: '지역의 그린리모델링 산업을' },
		{ key: '잇습니다', line: '선배가 후배의 멘토로' }
	],
	regionMore: { label: '함께하는 기관 보기', path: 'about/partners/' },

	teamsHead: '운영 체계',
	teamsLead: '네 팀이 사업단을 꾸립니다. 팀마다 두 전공의 교수가 함께 맡고, 외부 위원이 함께하는 자체평가위원회가 분기마다 운영을 점검합니다.',
	teams: [
		{ name: '교육과정지원팀', line: '교과와 비교과를 운영하고, 이수 현황을 관리합니다.' },
		{ name: '산학협력팀', line: '인턴십과 현장 멘토를 잇고, 지역 기관과의 협약을 맡습니다.' },
		{ name: '학생지원팀', line: '장학생을 선발해 돌보고, 진로 지도와 취업 준비를 돕습니다.' },
		{ name: '성과관리팀', line: '예산과 성과를 살피고, 그 결과를 다음 운영에 되돌립니다.' }
	]
};
