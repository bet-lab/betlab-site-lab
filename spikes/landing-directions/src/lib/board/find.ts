// Finding by words, as a person says them (the board's 찾기, the glossary's).
//
// Every word asked for must be there, in any order, each anywhere in the entry: in its texts, or in the names on it (its
// study, style, theme, use, device). A word counts as it is written; without the particles of a sentence (입자들이 →
// 입자); as the verb the texts end on (흐르는 → 흐른다); and by the other names of the same thing (파티클 → 입자, 점).

/** What an entry is found by. */
export type Findable = {
	/** Its texts, run together. */
	text: string;
	/** The names on it. */
	names: string[];
};
export type Entry = { text: string; names: string[]; /** Its words of one letter (점, 선). */ letters: Set<string> };

/**
 * Names of the same thing: what the board calls it, and what people do. (An English one is asked by, not looked for; one
 * with a dash is a verb's stem, asked by in any of its forms.)
 */
const SAME = [
	['점', '입자', '파티클', '점묘', '도트', 'particle', 'dot'],
	['선', '라인', 'line'],
	['3d 선', '와이어프레임', 'wireframe'],
	['렌즈', '돋보기', '확대경', 'lens'],
	['영상', '비디오', 'video'],
	['사진', '실사', 'photo'],
	['도표', '그래프', '차트', 'chart', 'graph'],
	['글자', '서체', '활자', '타이포', 'typography'],
	['배치', '레이아웃', 'layout'],
	['여는 장면', '히어로', 'hero'],
	['마무리', '푸터', '끝 장면', 'footer'],
	['내비', '메뉴', '머리줄', '헤더', 'navigation', 'header'],
	['전환', '트랜지션', 'transition'],
	['목록', '리스트'],
	['흐르-', '흐른-', '흘러-', '흐름', 'flow']
];

const lower = (s: string) => s.normalize('NFC').toLowerCase();
const isHangul = (c: string) => c >= '가' && c <= '힣';
/** The final consonant of a syllable, as Unicode numbers them (0: none, 4: ㄴ, 8: ㄹ). */
const finalOf = (c: string) => (c.charCodeAt(0) - 0xac00) % 28;

const AFTER_CONSONANT = ['으로', '이', '은', '을', '과'];
const AFTER_VOWEL = ['로', '가', '는', '를', '와'];
const PARTICLES = [...AFTER_CONSONANT, ...AFTER_VOWEL, '에서', '처럼', '부터', '까지', '의', '에', '도', '만', '들'].sort((a, b) => b.length - a.length);
function carries(before: string, particle: string) {
	if (!isHangul(before)) return true;
	const f = finalOf(before);
	if (AFTER_CONSONANT.includes(particle)) return f > 0;
	if (AFTER_VOWEL.includes(particle)) return f === 0 || (particle === '로' && f === 8);
	return true;
}
/** Words of their own that only look like a word of one letter with a particle after it. */
const LOOKALIKES = ['길이', '종이', '낮은', '가는', '나는'];
/** The word without its particles, one taken off after another: 입자들이 → 입자들, 입자. */
function bare(word: string): string[] {
	const out: string[] = [];
	for (let w = word; ; ) {
		const p = PARTICLES.find((x) => w.length > x.length && w.endsWith(x) && carries(w[w.length - x.length - 1], x));
		if (!p || out.length === 2) return out;
		const rest = w.slice(0, -p.length);
		// (down to one letter, 로 and 도 are as a rule the word's own: 가로, 온도)
		if (rest.length === 1 && (p === '로' || p === '도' || LOOKALIKES.includes(w))) return out;
		out.push((w = rest));
	}
}
/** 흐르는 → 흐른 (흐른다). */
function told(word: string): string[] {
	const last = word.at(-2) ?? '';
	return word.length > 2 && word.endsWith('는') && isHangul(last) && finalOf(last) === 0
		? [word.slice(0, -2) + String.fromCharCode(last.charCodeAt(0) + 4)]
		: [];
}
const sameAs = (word: string) =>
	SAME.filter((g) => g.some((m) => (m.endsWith('-') ? word.startsWith(m.slice(0, -1)) : m === word)))
		.flat()
		.filter((m) => !/^[ -~]+$/.test(m))
		.map((m) => m.replace('-', ''));

export function entryOf({ text, names }: Findable): Entry {
	const t = lower(text);
	const letters = new Set<string>();
	for (const w of t.match(/[\p{L}\p{N}]+/gu) ?? []) for (const x of [w, ...bare(w)]) if (x.length === 1) letters.add(x);
	return { text: t, names: names.map(lower), letters };
}

/** Each word of what was typed: what counts for it, and what counts for it only as a whole word (one letter long). */
export type Asked = { parts: string[]; whole: string[] }[];
export function ask(q: string): Asked {
	return lower(q)
		.split(/\s+/)
		.map((w) => {
			// (a letter still being put together — 입ㅈ on the way to 입자 — is not asked for yet)
			const typed = w.replace(/[ㄱ-ㅎㅏ-ㅣ]+$/, '');
			return typed.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') || typed;
		})
		.filter(Boolean)
		.map((typed) => {
			const own = [typed, ...bare(typed), ...told(typed)];
			const same = own.flatMap(sameAs);
			const all = [...new Set([...own, ...same])];
			const known = (x: string) => same.includes(x);
			return { parts: all.filter((x) => x.length > 1 || (x === typed && !known(x))), whole: all.filter((x) => x.length === 1 && (known(x) || x !== typed)) };
		});
}
export const finds = (asked: Asked, e: Entry) =>
	asked.every(({ parts, whole }) => parts.some((x) => e.text.includes(x) || e.names.some((n) => n.includes(x))) || whole.some((x) => e.letters.has(x) || e.names.includes(x)));
