// Where a line may not break: the last words of a line of text go together, so no line ends with a
// word on its own.

/** the text split before its last `n` words: [what may break, what stays together] */
export function tie(text: string, n = 2): [string, string] {
	const words = text.split(' ');
	if (words.length <= n) return ['', text];
	return [words.slice(0, -n).join(' ') + ' ', words.slice(-n).join(' ')];
}

/** where a paper appeared, split before its year: the year and what follows it (issue, pages) stay
 *  together, and the last word of the name before it stays with them */
export function venueParts(venue: string): [string, string] {
	const words = venue.split(' ');
	let at = -1;
	for (let i = words.length - 1; i >= 0; i--) {
		if (/^\d{4}[,.:]?$/.test(words[i])) {
			at = i;
			break;
		}
	}
	if (at <= 0) return tie(venue);
	const keep = Math.max(1, at - 1);
	return [words.slice(0, keep).join(' ') + ' ', words.slice(keep).join(' ')];
}

/** authors as units: one person's name never breaks */
export function authorUnits(authors: string): string[] {
	return authors.split(', ');
}
