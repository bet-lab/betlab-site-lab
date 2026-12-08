// Dates as the pages write them. Written out by hand so the prerendered page and the browser agree
// (engines differ in how they word a range).
import type { Lang } from './topics.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const parts = (iso: string) => iso.split('-').map(Number) as [number, number, number];

/** '2026-10-29' → '29 Oct 2026' / '2026. 10. 29.'; with `until` in the same month, '29–30 Oct 2026'. */
export const day = (iso: string, lang: Lang, until?: string) => {
	const [y, m, d] = parts(iso);
	if (lang === 'ko') {
		if (!until) return `${y}. ${m}. ${d}.`;
		const [, m2, d2] = parts(until);
		return m2 === m ? `${y}. ${m}. ${d}.–${d2}.` : `${y}. ${m}. ${d}.–${m2}. ${d2}.`;
	}
	if (!until) return `${d} ${MONTHS[m - 1]} ${y}`;
	const [, m2, d2] = parts(until);
	return m2 === m ? `${d}–${d2} ${MONTHS[m - 1]} ${y}` : `${d} ${MONTHS[m - 1]} – ${d2} ${MONTHS[m2 - 1]} ${y}`;
};

export const yearOf = (iso: string) => Number(iso.slice(0, 4));
