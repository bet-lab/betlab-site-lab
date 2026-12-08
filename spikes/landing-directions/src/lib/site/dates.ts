// Dates as the pages write them. Written out by hand so the prerendered page and the browser agree
// (engines differ in how they word a range).
import type { Lang } from './topics.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const parts = (iso: string) => iso.split('-').map(Number) as [number, number, number];

/**
 * '2026-10-29' → '29 Oct 2026' / '2026. 10. 29.'. With `until`: '29–30 Oct 2026' in one month,
 * '29 Oct – 2 Nov 2026' across months, '31 Dec 2025 – 2 Jan 2026' across years.
 */
export const day = (iso: string, lang: Lang, until?: string) => {
	const [y, m, d] = parts(iso);
	const [y2, m2, d2] = until ? parts(until) : [y, m, d];
	if (lang === 'ko') {
		const from = `${y}. ${m}. ${d}.`;
		if (!until) return from;
		if (y2 !== y) return `${from}–${y2}. ${m2}. ${d2}.`;
		return m2 === m ? `${from}–${d2}.` : `${from}–${m2}. ${d2}.`;
	}
	if (!until) return `${d} ${MONTHS[m - 1]} ${y}`;
	if (y2 !== y) return `${d} ${MONTHS[m - 1]} ${y} – ${d2} ${MONTHS[m2 - 1]} ${y2}`;
	return m2 === m ? `${d}–${d2} ${MONTHS[m - 1]} ${y}` : `${d} ${MONTHS[m - 1]} – ${d2} ${MONTHS[m2 - 1]} ${y}`;
};

export const yearOf = (iso: string) => Number(iso.slice(0, 4));
