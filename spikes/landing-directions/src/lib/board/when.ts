/** A moment as this browser's clock shows it, "YYYY-MM-DD HH:MM" (the board stores UTC). */
export function localStamp(at: string | Date): string {
	const d = new Date(at);
	// Not a date this browser can read: as it was stored.
	if (Number.isNaN(d.getTime())) return String(at);
	const two = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
}

/** A day with no time of it, as "2026-12-03". */
const DAY = /^\d{4}-\d\d-\d\d$/;

/** "12월 9일": the day of a moment on this browser's clock, or a day alone as that day, wherever it is read. Nothing for
 * a time that is not known. */
export function dayOf(at = ''): string {
	const d = new Date(DAY.test(at) ? `${at}T00:00` : at);
	return Number.isNaN(d.getTime()) ? '' : `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

/** The moment to the minute (localStamp), where it is known that closely: nothing for a day alone, or for no time. */
export const minuteOf = (at = ''): string => (DAY.test(at) || !dayOf(at) ? '' : localStamp(at));
