/** Site-relative notice addresses carry the list context through detail navigation. */
import { KINDS, NOTICES, type Kind, type Notice } from '../content.js';

export const admissions = NOTICES.find((n) => n.id === '2026-12-08-apply');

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
