// The pages read E1's content, but for one notice that does not hold here: the studios of the department are open day and
// night all year, so what there is to say of them at the end of a term is how to leave them.
import { NOTICES as E1 } from '../e1-drawn/content.js';

export * from '../e1-drawn/content.js';
export const NOTICES = E1.map((n) =>
	n.id === '2026-11-18-studio'
		? { ...n, title: '기말 작업 기간 설계실 이용 안내', body: ['설계실은 기말 작업 기간에도 24시간 엽니다. 마지막으로 나가는 사람이 창과 조명을 확인해 주세요.'] }
		: n
);
