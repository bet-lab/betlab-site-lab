/** 을 after a word that ends in a consonant (구상을, E1을), 를 after a vowel (사이트를, B2를). A number and a Latin letter are
 * read by their Korean names (일, 삼, 엘 …). */
export function objectMarker(word: string): '을' | '를' {
	const last = word.trim().slice(-1);
	const c = last.charCodeAt(0) - 0xac00;
	if (c >= 0 && c < 11172) return c % 28 ? '을' : '를';
	return /[013678lmnr]/i.test(last) ? '을' : '를';
}
