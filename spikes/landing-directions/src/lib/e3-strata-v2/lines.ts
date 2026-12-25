// Where a line of Korean may break: between phrases and not inside one. Korean is set with
// `word-break: keep-all`, which keeps a word whole but still lets a line end on '그', between an
// object and its verb, or before the last word of a sentence. Here the words that are read together
// are joined by no-break spaces, and the browser chooses among the spaces that are left (`text-wrap`
// in e3.css).
import type { Lang, Text } from '#lib/site/topics.js';

const NB = ' ';
/** width in half-width characters: a Hangul syllable takes two */
const width = (s: string) => [...s].reduce((n, c) => n + (/[ᄀ-ᇿ㄰-㆏가-힣]/.test(c) ? 2 : 1), 0);

/** how wide a phrase may grow, in half-width characters: 30 of them are 255px at 17px */
const MOST = 30;
/** the same for the sentence under an area's name, which is larger in a narrow column (200px at 18px) */
export const NARROW = 22;
/** a description longer than this may part from its noun, so that the line before it is not left short */
const DESCRIBES = 12;

const hangul = /[가-힣]$/;
/** the end of a clause: a line may always break after it */
const stop = /[.,;:!?]$/;
/** determiners and adverbs, read with the word after them */
const LEADS = new Set('그 이 저 각 새 옛 한 더 덜 이런 그런 저런 가장 모든 여러 어떤 다른 서로 어떻게 얼마나 정확히 함께 하나의 옮겨'.split(' '));
/** words that lean on the one before them: bound nouns, 'for' and 'about', the verbs that finish another */
const LEANS =
	/^(?:(?:수|것|데|때|뿐|바|줄|점|뒤|전)(?:을|를|이|가|은|는|에|에서|도|로|와|과|의)?|위한|위해|대한|대해|관한|관해|통해|따라|맞춰|맞는|싶은|있는|없는|있게|않는|않습니다|못하는|쓸|써서|아니라)[.,]?$/;
/** a verb or an adjective set before its noun ('움직이는 제어기', '적은 에너지', '만든 도구') */
const BEFORE_NOUN = /(?:는|던|(?:적|많|작|같|높|낮|싶|짧|좋|넓|좁|깊)은|[가-힣](?:한|된|든|운|른|린|진|할|될))$/;
/** a word with its particle or its ending on, which stands apart from the word after it */
const CLOSED =
	/(?:은|는|이|가|을|를|에|서|에게|로|와|과|도|까지|부터|마다|보다|처럼|고|며|면|만|게|아|어|여|려|춰|겨|라|다|요|는지|인지)$/;
/** nouns that end like one */
const NOUN = /(?:온도|습도|감도|빈도|센서|평가|차이|길이)$/;

/** a verb that goes on to another clause, after its object or its place */
const VERB = /(?:고|며|면|기|어|아|여|겨|춰|라|지만|도록|(?<!에)서)[.,]?$/;

/** a name in Latin letters ('JSPS 특별연구원') */
const name = /^[A-Z][A-Za-z]*$/;

/** whether a noun runs on into the next one ('예측 모델') */
const runs = (a: string) =>
	name.test(a) || (hangul.test(a) && !/의$/.test(a) && !BEFORE_NOUN.test(a) && (NOUN.test(a) || !CLOSED.test(a)));

/** A Korean text with its phrases joined, none wider than `most`; the words stay as they are. */
export const tie = (text: string, most = MOST) => {
	const words = text.trim().split(' ');
	const n = words.length;
	/** joined[i]: word i and the one after it */
	const joined: boolean[] = Array(n).fill(false);
	/** the phrase word i is in */
	const phrase = (i: number) => {
		let a = i;
		let b = i;
		while (a > 0 && joined[a - 1]) a--;
		while (b < n - 1 && joined[b]) b++;
		return words.slice(a, b + 1).join(' ');
	};
	/** joins the pairs a rule names, from the last one: a word goes first with what is nearest after it */
	const join = (rule: (a: string, b: string, i: number) => boolean) => {
		for (let i = n - 2; i >= 0; i--)
			if (!joined[i] && rule(words[i], words[i + 1], i) && width(`${phrase(i)} ${phrase(i + 1)}`) <= most) joined[i] = true;
	};
	// a list joined by dots, and its short items by commas
	join((a, b) => a === '·' || b === '·' || (a.endsWith(',') && b.endsWith(',') && width(a) <= 6));
	join((a, b) => !stop.test(a) && (LEADS.has(a) || LEANS.test(b)));
	// the last word of a sentence is never on a line of its own, nor a short last item of a list
	join((a, b, i) => (!stop.test(a) && (i === n - 2 || /[.!?]$/.test(b))) || (i === n - 2 && width(b) <= 6));
	join((a) => runs(a));
	join((a, _, i) => (/의$/.test(a) || BEFORE_NOUN.test(a)) && width(phrase(i)) <= DESCRIBES && !phrase(i + 1).includes('·'));
	join((a, b) => /[가-힣](?:와|과)$/.test(a) || (/[가-힣](?:을|를|로|에서)$/.test(a) && VERB.test(b)));
	join((a) => a === '그리고');
	const out = words.reduce((s, w, i) => s + w + (i === n - 1 ? '' : joined[i] ? NB : ' '), '');
	return text.replace(text.trim(), () => out);
};

/** What a text says in the page's language, a Korean one with its phrases joined. */
export const say = (text: Text, lang: Lang, most?: number) => (lang === 'ko' ? tie(text.ko, most) : text.en);
