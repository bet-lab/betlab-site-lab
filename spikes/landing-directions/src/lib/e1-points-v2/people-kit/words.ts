// Where a line may not break, for what the profiles print from the record: no line ends on a word of
// its own, and a degree, a school or a course is kept in pieces that mean something.

/** the text split before its last `n` words: [what may break, what stays together] */
export function tie(text: string, n = 2): [string, string] {
	const words = text.split(' ');
	if (words.length <= n) return ['', text];
	return [words.slice(0, -n).join(' ') + ' ', words.slice(-n).join(' ')];
}

/** a degree and the school that gave it ('Ph.D. in Architecture', 'University of Tokyo, Japan') */
export function degreeParts(s: string): string[] {
	const at = s.indexOf(', ');
	return at < 0 ? [s] : [s.slice(0, at), s.slice(at + 2)];
}
