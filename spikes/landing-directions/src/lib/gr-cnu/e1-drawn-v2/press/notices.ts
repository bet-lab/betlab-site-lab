/** Site-relative notice addresses carry the list context through detail navigation. */
import { KINDS, NOTICES, type Kind, type Notice } from '../content.js';

export const admissions = NOTICES.find((n) => n.id === '2026-12-08-apply');

/**
 * What a notice says. The admissions notice is told anew here: E1's sends the reader to a guide this
 * study does not carry, so this one points at the pages that hold the frame and says when the guide
 * comes.
 */
const ADMISSIONS = [
	'2027학년도 1학기에 함께할 과정생을 모집합니다.',
	'지원 자격과 선발 절차는 모집 안내에, 이수 단계마다 받는 장학은 장학 제도에 정리해 두었습니다.',
	'접수 일정과 제출 서류를 담은 모집 요강은 접수를 시작할 때 이 공지에 붙입니다.'
];
export const bodyOf = (n: Notice) => (n === admissions ? ADMISSIONS : n.body);

/** An unknown filter, or a direct link with an unrelated filter, opens the full list. */
export function noticeKind(search: string, current?: Notice) {
	const value = new URLSearchParams(search).get('kind');
	return KINDS.find((k) => k === value && (!current || current.kind === k)) ?? null;
}

/** Keep the trailing slash before any query, both for the list and individual notices. */
export function noticePath(kind: Kind | null, notice?: Notice) {
	const path = notice ? `news/notices/${notice.id}/` : 'news/notices/';
	return kind ? `${path}?kind=${encodeURIComponent(kind)}` : path;
}
