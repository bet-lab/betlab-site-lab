/** A moment as this browser's clock shows it, "YYYY-MM-DD HH:MM" (the board stores UTC). */
export function localStamp(at: string | Date): string {
	const d = new Date(at);
	// Not a date this browser can read: as it was stored.
	if (Number.isNaN(d.getTime())) return String(at);
	const two = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
}
