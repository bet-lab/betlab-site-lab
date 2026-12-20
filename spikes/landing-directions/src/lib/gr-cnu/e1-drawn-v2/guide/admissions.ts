/** One planned round for the notice, application sheet, FAQ and downloadable Korean guide. */
import { MONTHS, PROJECTS, TERM } from './term.js';

export const round = {
	term: TERM,
	status: '접수 예정',
	opens: '2027년 1월 초 예정',
	closes: '2027년 1월 29일 18시 예정',
	audience: '그린리모델링에 관심 있는 학부생',
	eligibility: '지원 시점의 학적과 전공이 모집 조건에 맞는지 확인하세요. 휴학이나 복수전공 등 판단이 어려운 경우 사업단에 문의하세요.',
	filing: '접수가 시작되면 사업단의 모집 공지에서 제출처와 양식, 필요한 증빙 서류를 확인하세요. 마감 전까지 안내된 제출처에 지원서와 서류를 별도로 내세요.'
};

export const tasks = [
	'전공과 학적에 따른 지원 자격 확인',
	'관심 분야와 학습 목표 정리',
	'지원서 양식과 필요한 증빙 서류 확인',
	'제출처와 마감 시각 확인'
];

const text = `${TERM} 그린리모델링 과정생 모집 요강

${round.status}
접수 시작 · ${round.opens}
접수 마감 · ${round.closes}
모집 대상 · ${round.audience}

지원 자격 확인
${round.eligibility}

학습 계획
관심 분야와 교과 주제, 비교과 활동을 하나씩 골라 학습 목표를 정리하세요.
관심 분야 · ${PROJECTS.map((item) => item.field).join(', ')}

학기 계획 · 교과 주제 / 비교과 활동
${MONTHS.map((item) => `${item.month} · ${item.subject} (${item.format}) / ${item.activity}`).join('\n')}

지원서 제출
${round.filing}
지원 안내 화면에서 저장하거나 인쇄한 내용은 사업단에 접수되지 않습니다.

제출 전 확인 목록
${tasks.map((task) => `[ ] ${task}`).join('\n')}
`;

/** A fixed file name and UTF-8 BOM keep the standalone sheet readable in desktop text editors. */
export const download = {
	name: `${TERM}_그린리모델링_모집요강.txt`,
	href: 'data:text/plain;charset=utf-8,' + encodeURIComponent('\uFEFF' + text.replaceAll('\n', '\r\n'))
};
