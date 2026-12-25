// What someone thinking of the course asks, in the order they come to ask it: what it is, how to get in, and what goes on
// while they are in it. The figures and the names in an answer are the plan's (../programme.ts); where this checkout does
// not have it, the answer says how the thing goes and leaves the rest to the calls and the notices.
import { PLAN } from '../programme.js';
import type { Link } from '../site.js';

const plan = PLAN;

/** Words said in one breath are written with a low line between them: no line ends there. */
const kept = (s: string) => s.replaceAll('_', '\u00a0');
/** The plan's own words, in one breath. */
const one = (s: string) => s.replaceAll(' ', '_');

export const OPEN = {
	title: { d: ['자주 묻는 질문'], p: ['자주 묻는 질문'] },
	lead: ['지원하기 전에 궁금한 것과', '이수하는 동안의 일을 모았습니다.'],
	other: '여기에 없는 질문은'
};

/** A question, its answer and the page that says more. */
export type Asked = { q: string; a: string; more?: Link };
export type Group = { name: string; of: Asked[] };

const [ONE, TWO, THREE] = plan?.grants.steps ?? [];
/** One way to the points outside the classes, the three kinds one after another. */
const way = plan
	? (['talk', 'build', 'show'] as const).map((side) => plan.example[side].of.map((s) => one(s.replace(',', ''))).join('과 ')).join(', ')
	: '';

const COURSE: Asked[] = [
	{
		q: '무엇을 배우나요?',
		a: '오래된_건물의_성능을 진단하고, 고칠_방법을_찾아, 설계로_완성하는_법을_배웁니다. 건축공학전공은_성능_진단과 에너지_시뮬레이션, 제로에너지_설비를, 건축_·_도시설계전공은 친환경_설계와 공간_재생, 리모델링_설계를 중심으로_배웁니다. 과정의_끝에는 두_전공이 한_팀을_이루어, 실제_대상지의_건물로 캡스톤디자인을_합니다.',
		more: { label: '이수 체계 보기', path: 'curriculum/' }
	},
	{
		q: '전공 공부와 함께 할 수 있나요?',
		a: '네. 과정의_과목은 모두 건축학부의 전공_교과목이라, 전공_공부를_하면서_이수합니다. 전공을_바꾸거나 따로_입학할_필요는_없습니다. 수업_밖의_활동은 학기_중과_방학에 나누어_있습니다.',
		more: { label: '교과목 보기', path: 'curriculum/courses/' }
	},
	{
		q: '다른 전공의 과목도 듣나요?',
		a: plan
			? `네. ${plan.shared}는 두_전공이 함께_듣는 코어_과목입니다. ${plan.open.join(', ')}은 두_전공에_모두_열려_있습니다. 서로의_과목을 함께_듣기를_권합니다.`
			: '네. 심화의_코어_가운데 두_전공이_함께_듣는_과목이_있고, 두_전공에_모두_열려_있는 과목도_있습니다. 서로의_과목을 함께_듣기를_권합니다.',
		more: { label: '교과목 보기', path: 'curriculum/courses/' }
	},
	{
		q: '수료하려면 무엇을 채워야 하나요?',
		a: plan
			? `교과_${plan.credits.all}학점과 비교과_${plan.points.all}점, 지도교수_면담입니다. 교과는_기초_${plan.credits.base}학점과 심화_${plan.credits.deep}학점_이상이고, 심화_가운데_${plan.credits.core}학점_이상은 코어_과목으로_채웁니다. 비교과는 이론_·_탐색과 경험_·_실습, 성과_창출에서 저마다_${plan.points.kind}점_이상을_얻고, 면담은_해마다_${one(plan.talks)}_이상_합니다.`
			: '교과목과_비교과, 지도교수_면담을 모두_채워야_합니다. 교과는_기초와_심화를 차례로_듣고, 심화의_핵심인 코어_과목을_채웁니다. 비교과는 이론_·_탐색과 경험_·_실습, 성과_창출에 고루_참여합니다.',
		more: { label: '수료에 필요한 것 보기', path: 'curriculum/#curriculum-need' }
	},
	{
		q: '마치는 데 얼마나 걸리나요?',
		a: plan
			? `3학년에_들어오면 ${one(plan.length.third)}, 2학년에_들어오면 길게는 ${one(plan.length.second)}에_걸쳐_이수합니다. 졸업까지_남은_학기를 먼저_확인해_보세요.`
			: '들어온_학년에_따라_다르고, 여러_학기에_걸쳐_이수합니다. 졸업까지_남은_학기를 먼저_확인해_보세요.'
	},
	{
		q: '마치면 어떤 일을 할 수 있나요?',
		a: `건물의_성능을 진단하고, 고칠_계획을_세우고, 설계와_시공을_이끄는_일입니다. 설계사무소와 엔지니어링_회사, 건설회사, 공공기관이 그_일을_맡습니다. ${
			plan
				? `사업단은_학기마다 이력서와_모의면접, 포트폴리오를_지도하고, ${plan.licences[0]}와 ${plan.licences[1]}, ${plan.licences[2]}_같은_자격증은 스터디와_응시료를_지원합니다.`
				: '이력서와_포트폴리오, 자격증_준비는 사업단이_돕습니다.'
		}`,
		more: { label: '함께하는 기관 보기', path: 'about/partners/' }
	}
];

const APPLY: Asked[] = [
	{
		q: '누가 지원할 수 있나요?',
		a: plan
			? `건축학부의 건축공학전공과 건축_·_도시설계전공 ${plan.who.year}_이상_재학생입니다. 지금까지_${plan.who.credits}학점_이상을_이수하고, 평균_평점이 ${plan.who.gpa}_이상(${plan.who.of}_만점)이어야_합니다.`
			: '건축학부의 건축공학전공과 건축_·_도시설계전공 재학생입니다. 학년과_이수_학점, 평점_기준은 회차마다 모집_요강에_적습니다.',
		more: { label: '모집 안내 보기', path: 'apply/' }
	},
	{
		q: '그린리모델링을 잘 몰라도 되나요?',
		a: '네. 기초부터_배웁니다. 다만_서류에서 그린리모델링에_대한_이해를_보니, 지원하기_전에_아래_글을 먼저_읽어_보기를_권합니다.',
		more: { label: '그린리모델링이란?', path: 'gr/' }
	},
	{
		q: '이미 들은 과목도 인정되나요?',
		a: `심화_코어_과목은 다시_듣지_않고, 들은_학점만큼 심화_일반_과목을_더_듣습니다. ${
			plan
				? `다만_들어온_뒤에 듣는_심화가 모두_${plan.credits.deep}학점_이상이고, 그_가운데 코어가 한_과목_이상 있어야_합니다. `
				: '다만_들어온_뒤에 코어를 한_과목_이상 새로_들어야_합니다. '
		}코어_과목을 모두_들었다면 지원할_수_없습니다.${plan ? ` 장학_1단계에는 앞서_들은_기초_과목도 ${plan.grants.back}학점까지_셉니다.` : ''}`,
		more: { label: '이수 체계 보기', path: 'curriculum/' }
	},
	{
		q: '어떻게 뽑나요?',
		a: '서류와_면접을 함께_봅니다. 서류로는 학업계획서와 지원동기서를_받습니다. 면접에서는 그린리모델링_분야의 진로_계획과_참여_의지, 융합_역량을_묻고, 비전_발표를_듣습니다.',
		more: { label: '선발 절차 보기', path: 'apply/' }
	},
	{
		q: plan ? '언제, 몇 명을 뽑나요?' : '언제 지원하나요?',
		a: plan
			? `${[...plan.calls.next, plan.calls.end.join(' ')].map(one).join(' ')} 설명회_날짜와 접수_기간, 모집_요강은 모집_공지에_올립니다.`
			: '모집할_때마다 공지를_올립니다. 설명회_날짜와 접수_기간, 모집_요강을 그_공지에서 확인해_주세요.',
		more: { label: '모집 공지 보기', path: 'news/notices/?kind=모집' }
	}
];

const DURING: Asked[] = [
	{
		q: '수업 말고는 무엇을 하나요?',
		a: plan
			? `특강과_답사, 인턴십, 공모전_같은 비교과에_참여해 ${plan.points.all}점을_채웁니다. 점수는_활동마다_다릅니다. 이를테면 ${way}이면 ${plan.points.all}점입니다.`
			: '특강과_답사, 인턴십, 공모전_같은 비교과에 고루_참여합니다. 점수는_활동마다_다릅니다.',
		more: { label: '비교과 프로그램 보기', path: 'curriculum/programs/' }
	},
	{
		q: '활동에 드는 비용은 누가 내나요?',
		a: '사업단이_지원합니다. 답사라면_교통비와_식사비, 입장료를, 공모전이라면_재료비와_출품비를, 학회_발표라면_참가비와_교통비를, 외부_교육이라면_수강료를_지원합니다.'
	},
	{
		q: plan ? '장학금은 언제, 얼마나 받나요?' : '장학금은 언제 받나요?',
		a: plan
			? `누적_${ONE.credits}학점에_${one(ONE.amount)}, ${TWO.credits}학점에_${one(TWO.amount)}을_받고, ${THREE.credits}학점과 비교과_${plan.points.all}점을_채우면 ${one(THREE.amount)}을_더_받아 모두_${one(plan.grants.most)}입니다. ${plan.grade.letter}(${plan.grade.points})_이상을_받은 과목의_학점만_세고, 학기_말에 심사해_지급합니다. 공모전이나_학회, 논문의_성과에는 장려금이_따로_있습니다.`
			: '이수한_학점이 정해진_단계에 이를_때마다_받습니다. 성적_기준을_채운 과목의_학점만_세고, 학기_말에 심사해_지급합니다.',
		more: { label: '장학 제도 보기', path: 'apply/scholarship/' }
	},
	...(plan
		? [
				{
					q: '장학금이 끊기기도 하나요?',
					a: `네. 특성화_교과의_평균_평점이 ${plan.stop.gpa}_미만이거나 의무_비교과에_참여하지_않으면 경고를_받고, ${one(plan.stop.warned)}_경고에 장학금이_멈춥니다.`
				}
			]
		: []),
	{
		q: '수업이 어려우면 어떻게 하나요?',
		a: `학기_초에 저마다의_이수_계획을_세우고, ${plan ? one(plan.check) : '학기_중간'}에 한_번_점검합니다. 부족한_부분은 지도교수_면담과_멘토링, 보강_세미나로_채웁니다.`
	},
	{
		q: '휴학하거나 그만두면 어떻게 되나요?',
		a: '휴학하면 복학한_뒤에 남은_과정을 이어서_이수합니다. 중간에_그만두면 그_학기에_받은_장학금을 모두_돌려주어야_하니, 정하기_전에 지도교수나_사업단과 먼저_상의해_주세요.'
	}
];

export const GROUPS: Group[] = [
	{ name: '과정', of: COURSE },
	{ name: '지원', of: APPLY },
	{ name: '이수하는 동안', of: DURING }
].map((g) => ({ ...g, of: g.of.map((q) => ({ ...q, a: kept(q.a) })) }));
