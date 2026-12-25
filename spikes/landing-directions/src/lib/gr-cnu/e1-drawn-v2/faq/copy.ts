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
			? `네. 심화_과목은 다른_전공의_것도 들을_수_있습니다. 일반_과목은_일반_학점으로, 코어_과목은_코어_학점으로 셉니다. 기초_과목은 자기_전공에서_듣습니다. ${plan.shared}는 두_전공이 함께_듣는 코어_과목입니다.`
			: '네. 심화_과목은 다른_전공의_것도 들을_수_있고, 코어_가운데는 두_전공이_함께_듣는_과목이_있습니다. 기초_과목은 자기_전공에서_듣습니다.',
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
			? `보통_${one(plan.length.usual)}이고, 길게는 ${one(plan.length.most)}에_걸쳐_이수합니다. 졸업까지_남은_학기를 먼저_확인해_보세요.`
			: '여러_학기에_걸쳐_이수합니다. 졸업까지_남은_학기를 먼저_확인해_보세요.'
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
			? `건축학부의 건축공학전공과 건축_·_도시설계전공 ${plan.who.year}_이상_재학생입니다. 지금까지_${plan.who.credits}학점_이상을_이수하고, 평균_평점이 ${plan.who.of}_만점에_${plan.who.gpa}_이상이어야_합니다. 과정을_모두_마칠_학기도 남아_있어야_합니다.`
			: '건축학부의 건축공학전공과 건축_·_도시설계전공 재학생입니다. 학년과_이수_학점, 평점_기준은 회차마다 모집_요강에_적습니다.',
		more: { label: '모집 안내 보기', path: 'apply/' }
	},
	{
		q: '4학년도 지원할 수 있나요?',
		a: `과정의_교과와_비교과를 모두_마칠_학기가 남아_있다면 지원할_수_있습니다.${plan ? ` 4학년이라도 졸업까지 ${one(plan.who.left)}_이상 남았다면_됩니다.` : ''}`
	},
	{
		q: '그린리모델링을 잘 몰라도 되나요?',
		a: '네. 기초부터_배웁니다. 다만_서류에서 그린리모델링에_대한_이해를_보니, 지원하기_전에_아래_글을 먼저_읽어_보기를_권합니다.',
		more: { label: '그린리모델링이란?', path: 'gr/' }
	},
	{
		q: '이미 들은 과목도 인정되나요?',
		a: plan
			? `기초_과목은 ${plan.credits.back}학점까지_인정되어, ${plan.credits.anew}학점만_새로_들으면_됩니다. 심화_과목은 인정되지_않습니다. 코어_과목을_미리_들었다면 그만큼_심화_일반을_더_듣고, 들어온_뒤의_심화는_모두 ${plan.credits.deep}학점_이상이어야_합니다. 일반_대신 코어를_더_들어도_됩니다. 다만_코어_과목을 모두_들었다면 지원할_수_없습니다.`
			: '기초_과목은 일부가_인정됩니다. 심화_과목은 인정되지_않아, 코어_과목을_미리_들었다면 그만큼_심화_일반을_더_듣습니다. 다만_코어_과목을 모두_들었다면 지원할_수_없습니다.',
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

const OUTSIDE: Asked[] = [
	{
		q: '수업 말고는 무엇을 하나요?',
		a: plan
			? `특강과_답사, 인턴십, 공모전_같은 비교과에_참여해 ${plan.points.all}점을_채웁니다. 점수는_활동마다_다릅니다. 이를테면 ${way}이면 ${plan.points.all}점입니다.`
			: '특강과_답사, 인턴십, 공모전_같은 비교과에 고루_참여합니다. 점수는_활동마다_다릅니다.',
		more: { label: '비교과 프로그램 보기', path: 'curriculum/programs/' }
	},
	{
		q: '인턴십은 꼭 해야 하나요?',
		a: plan
			? `아니요. 비교과_${plan.points.all}점을_채우는 여러_활동_가운데_하나입니다. 다른_활동으로_채워도_됩니다.`
			: '아니요. 비교과의 여러_활동_가운데_하나입니다. 다른_활동으로_채워도_됩니다.'
	},
	{
		q: '스스로 찾은 활동도 인정되나요?',
		a: '네. 다만_시작하기_전에 활동계획서를_내어 먼저_인정을_받아야_합니다. 활동을_마치면 보고서와_증빙을_냅니다. 사업단이_공지한_활동은 계획서_없이_참여하고, 마친_뒤에 보고서와_증빙만_내면_됩니다.'
	},
	{
		q: '어떤 공모전이 인정되나요?',
		a: '친환경_설계나 그린리모델링을 실제로_다룬_작품이어야_합니다. 주제에_낱말만_넣은_것은 인정되지_않습니다. 참여한_내용을_먼저_내면, 학기_말에_심사해 인정할지_정합니다.'
	},
	{
		q: '대학원생과 한 팀으로 나가도 되나요?',
		a: '공모전의_규정이_허용하면_됩니다. 학술대회도_같습니다. 다만_참가비와_경비는 과정생에게만_지원합니다.'
	},
	{
		q: '활동에 드는 비용은 누가 내나요?',
		a: '사업단이_지원합니다. 답사라면_교통비와_식사비, 입장료를, 공모전이라면_재료비와_출품비를, 다른_지역의_외부_교육이라면 수강료와_시외_교통비를, 하루_이상_열리는_학술대회라면 여비를_지원합니다. 예산과_신청한_사람_수에_따라 금액이_달라질_수_있습니다.'
	}
];

const DURING: Asked[] = [
	{
		q: '장학금은 언제 받나요?',
		a: '교과를_이수한_단계마다, 학기_말에_심사를_거쳐_받습니다. 공모전이나_학회, 논문의_성과에는 장려금이_따로_있습니다. 금액과_자세한_기준은 과정생에게_따로_안내합니다.',
		more: { label: '장학 제도 보기', path: 'apply/scholarship/' }
	},
	{
		q: '수업이 어려우면 어떻게 하나요?',
		a: `학기_초에 저마다의_이수_계획을_세우고, ${plan ? one(plan.check) : '학기_중간'}에 한_번_점검합니다. 부족한_부분은 지도교수_면담과_멘토링, 보강_세미나로_채웁니다.`
	},
	{
		q: '휴학하거나 그만두면 어떻게 되나요?',
		a: '휴학하면 복학한_뒤에 남은_과정을 이어서_이수합니다. 중간에_그만두려면 정하기_전에 지도교수나_사업단과 먼저_상의해_주세요.'
	}
];

export const GROUPS: Group[] = [
	{ name: '과정', of: COURSE },
	{ name: '지원', of: APPLY },
	{ name: '비교과 활동', of: OUTSIDE },
	{ name: '이수하는 동안', of: DURING }
].map((g) => ({ ...g, of: g.of.map((q) => ({ ...q, a: kept(q.a) })) }));
