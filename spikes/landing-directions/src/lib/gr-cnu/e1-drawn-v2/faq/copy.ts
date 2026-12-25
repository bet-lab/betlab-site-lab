// What someone thinking of the course asks, in the order they come to ask it: what it is, how to get in, and what goes on
// while they are in it. The answers are the frame of the programme. What changes from call to call — the years and grades
// asked for, the days, the amounts — is in the calls and the notices, not here.
import type { Link } from '../site.js';

/** Words said in one breath are written with a low line between them: no line ends there. */
const kept = (s: string) => s.replaceAll('_', '\u00a0');

export const OPEN = {
	title: { d: ['자주 묻는 질문'], p: ['자주 묻는 질문'] },
	lead: ['지원하기 전에 궁금한 것과', '이수하는 동안의 일을 모았습니다.']
};

/** A question, its answer and the page that says more. */
export type Asked = { q: string; a: string; more?: Link };
export type Group = { name: string; of: Asked[] };

export const GROUPS: Group[] = [
	{
		name: '과정',
		of: [
			{
				q: '무엇을 배우나요?',
				a: '오래된_건물을 진단하고, 고칠_방법을_찾아, 설계로_완성하는_법을_배웁니다. 마지막_종합설계에서는 실제_대상지를_두고, 현장의_실무자와 함께_개선안을 만듭니다.',
				more: { label: '이수 체계 보기', path: 'curriculum/' }
			},
			{
				q: '전공 공부와 함께 할 수 있나요?',
				a: '네. 과정의_과목은 모두 건축학부의 전공_교과목입니다. 전공을_바꾸거나 따로_입학할_필요_없이, 그린리모델링과 이어지는_과목을 기초부터_차례로 듣습니다.',
				more: { label: '교과목 보기', path: 'curriculum/courses/' }
			},
			{
				q: '다른 전공의 과목도 듣나요?',
				a: '네. 시작은 자기_전공의 기초_과목이고, 심화의_코어_과목과 종합설계는 두_전공이 함께_듣습니다. 그_밖에 서로의_전공_과목도 골라_들을_수_있습니다.'
			},
			{
				q: '마치는 데 얼마나 걸리나요?',
				a: '들어온_학년에 따라_다르고, 여러_학기가_걸립니다. 교과목과_비교과, 지도교수_면담을 모두_채워야_수료하니, 졸업까지_남은_학기를 먼저_확인해_보세요.'
			},
			{
				q: '마치면 어떤 일을 할 수 있나요?',
				a: '건물의_성능을 진단하고, 고칠_계획을 세우고, 설계와_시공을_이끄는_일입니다. 설계사무소와 엔지니어링_회사, 건설회사, 공공기관이 그_일을_맡습니다. 이력서와_포트폴리오, 자격증_준비도 사업단이_돕습니다.',
				more: { label: '함께하는 기관 보기', path: 'about/partners/' }
			}
		]
	},
	{
		name: '지원',
		of: [
			{
				q: '누가 지원할 수 있나요?',
				a: '건축학부의 건축공학전공과 건축_·_도시설계전공 재학생입니다. 학년과_이수_학점, 평점_기준은 회차마다 모집_요강에_적습니다.',
				more: { label: '모집 안내 보기', path: 'apply/' }
			},
			{
				q: '그린리모델링을 잘 몰라도 되나요?',
				a: '네. 기초부터_배웁니다. 다만_서류에서 그린리모델링에_대한 이해를_보니, 지원하기_전에 아래_글을 먼저_읽어_보기를 권합니다.',
				more: { label: '그린리모델링이란?', path: 'gr/' }
			},
			{
				q: '이미 들은 과목도 인정되나요?',
				a: '기초_과목은 앞서_들은_것도 일부_인정합니다. 심화_코어_과목을 이미_들었다면 그만큼을 다른_심화_과목으로 채웁니다. 코어_과목을 모두_들은_뒤에는 지원할_수_없습니다.',
				more: { label: '교과목 보기', path: 'curriculum/courses/' }
			},
			{
				q: '어떻게 뽑나요?',
				a: '서류와_면접을 함께_봅니다. 서류로_학업계획서와 지원동기서를_내고, 면접에서_진로_계획과 두_전공을_잇는_생각을 발표합니다.',
				more: { label: '선발 절차 보기', path: 'apply/' }
			},
			{
				q: '언제 지원하나요?',
				a: '모집할_때마다 공지를_올립니다. 설명회_날짜와 접수_기간, 모집_요강을 그_공지에서 확인해_주세요.',
				more: { label: '모집 공지 보기', path: 'news/notices/?kind=모집' }
			}
		]
	},
	{
		name: '이수하는 동안',
		of: [
			{
				q: '수업 말고는 무엇을 하나요?',
				a: '특강과_답사, 인턴십, 공모전_같은 비교과에 고루_참여합니다. 인턴십은_방학에 협력_기관에서_하고, 답사_교통비나 공모전_재료비처럼 활동에_드는_비용은 사업단이_지원합니다.',
				more: { label: '비교과 프로그램 보기', path: 'curriculum/programs/' }
			},
			{
				q: '장학금은 언제 받나요?',
				a: '이수한_학점이 정해진_단계에 이를_때마다_받습니다. 성적_기준을_채운 과목의_학점만 세고, 학기_말에 심사해_정합니다.',
				more: { label: '장학 제도 보기', path: 'apply/scholarship/' }
			},
			{
				q: '수업이 어려우면 어떻게 하나요?',
				a: '학기_초에 저마다의_이수_계획을 세우고, 학기_중간에_한_번_점검합니다. 부족한_부분은 지도교수_면담과 보충_학습으로_채웁니다.'
			},
			{
				q: '휴학하거나 그만두면 어떻게 되나요?',
				a: '휴학하면 복학한_뒤에 남은_단계를 이어서_이수합니다. 중간에_그만두면 그_학기에_받은_장학금을 돌려주어야_하니, 정하기_전에 사업단에 먼저_알려_주세요.'
			}
		]
	}
].map((g) => ({ ...g, of: g.of.map((q) => ({ ...q, a: kept(q.a) })) }));

export const OTHER = { q: '여기에 없는 질문', a: '이메일로 보내 주세요.' };

/** What the picture shows, for one who does not see it. */
export const ALT =
	'설계실 창가의 탁자. 왼쪽 반은 낡은 그대로이고 오른쪽 반은 단열재와 창, 태양광 패널로 고친 삼 층 건물의 모형이 스탠드 곁에 놓여 있고, 서류철과 물컵 두 개가 있다. 창밖으로 학교와 관공서, 아파트와 집들이 있는 동네가 보인다.';
