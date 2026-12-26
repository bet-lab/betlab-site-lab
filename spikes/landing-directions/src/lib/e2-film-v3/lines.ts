// Where a line may break. A name breaks only between the parts of its meaning, and no block of text
// ends on a line of one word alone. Held.svelte sets the pieces these give; a held piece never
// breaks inside, not even at a hyphen.
import type { Topic, TopicId } from '#lib/site/topics.js';

/** A dot or dash between items stays at the end of its line rather than opening the next. */
const glueMarks = (text: string) => text.replace(/ +([·—–])/gu, ' $1');

/**
 * Running text as a free run and its last two words held together, so its last line never holds one
 * word alone. A hyphened word before the last may still break after its hyphen ("Building- |
 * simulation coupling"), which keeps a narrow column from running over.
 */
export const lastTwo = (text: string): [string, string] => {
	const words = glueMarks(text.trim()).split(/ +/u);
	if (words.length < 2) return ['', words.join(' ')];
	const head = words.slice(0, -2).map((w) => `${w} `).join('');
	const [before, last] = words.slice(-2);
	const cut = before.lastIndexOf('-') + 1;
	return cut > 1 && cut < before.length ? [head + before.slice(0, cut), `${before.slice(cut)} ${last}`] : [head, `${before} ${last}`];
};

/** The opening's title in Korean: "건물이 에너지를 | 다루는 모습을 눈에 보이게", never "건물이 | …" nor "… 다루는 | 모습을 …". */
export const openTitleKo: readonly string[] = ['건물이 에너지를', '다루는 모습을', '눈에 보이게'];

/** Korean lines short enough that a phone would leave a word or two of them alone, in the pieces their
 *  meaning holds together. */
const phrases: Record<string, readonly string[]> = {
	'전남대학교 건물에너지기술 연구실 betlab은 건물과 도시의 에너지와 환경을 연구합니다.': [
		'전남대학교',
		'건물에너지기술 연구실 betlab은',
		'건물과 도시의',
		'에너지와 환경을 연구합니다.'
	],
	'설계와 운영은 누구도 정확히 알지 못하는 값에 기댑니다. 지반, 날씨, 그리고 안에 있는 사람. 그 불확실성을 수로 나타내고 의사결정까지 이어 갑니다.': [
		'설계와 운영은',
		'누구도 정확히 알지 못하는',
		'값에 기댑니다.',
		'지반, 날씨,',
		'그리고 안에 있는 사람.',
		'그 불확실성을 수로 나타내고',
		'의사결정까지 이어 갑니다.'
	],
	'건물, 에너지, 도시를 위한 방법과 시스템. 분야마다 건물이나 도시에서 값 하나를 읽어 냅니다.': [
		'건물, 에너지, 도시를 위한',
		'방법과 시스템.',
		'분야마다',
		'건물이나 도시에서',
		'값 하나를',
		'읽어 냅니다.'
	],
	'건물의 에너지 사용을 예측하고, 그 예측으로 운전합니다': ['건물의 에너지 사용을 예측하고,', '그 예측으로 운전합니다'],
	'지열, 히트펌프, 그리고 서로 보완하는 네트워크': ['지열, 히트펌프,', '그리고 서로 보완하는 네트워크'],
	'연구실의 학술지 논문, 학술대회 논문, 그 밖의 글.': ['연구실의', '학술지 논문,', '학술대회 논문,', '그 밖의 글.'],
	'연구에 쓰려고 만들고 GitHub에 오픈소스로 공개한 도구.': ['연구에 쓰려고 만들고', 'GitHub에', '오픈소스로 공개한 도구.'],
	'연구실의 소식과, 연구하며 만든 도구에 대한 글.': ['연구실의 소식과,', '연구하며 만든', '도구에 대한 글.']
};
/** The pieces of a running text, where it has them. */
export const phrasesOf = (text: string): readonly string[] | undefined => phrases[text];

/** The parts of each research area's name: "Indoor and | urban environment", never "… | environment". */
const names: Record<TopicId, readonly string[]> = {
	probabilistic: ['Probabilistic', 'decision making'],
	ai: ['AI-driven', 'forecasting', 'and control'],
	exergy: ['Exergy analysis'],
	renewable: ['Renewable', 'energy systems'],
	environment: ['Indoor and', 'urban environment']
};

/** A research area's name in its parts (word by word, the last two held, if the name ever changes). */
export const nameParts = (topic: Pick<Topic, 'id' | 'name'>): readonly string[] => {
	const parts = names[topic.id];
	if (parts.join(' ') === topic.name) return parts;
	const words = topic.name.trim().split(/ +/u);
	return words.length < 3 ? [words.join(' ')] : [...words.slice(0, -2), words.slice(-2).join(' ')];
};

/**
 * Where a publication appeared, as the record words it: the journal or meeting free to wrap, and the
 * year with what follows it ("2025 Jun;19(3):126–138.", "2018, HO-18-C027.") held as one piece, so
 * a line never ends on the pages or the paper's number alone.
 */
export const venueParts = (venue: string): [string, string] => {
	const m = /^(.*?[.:,]) +((?:19|20)\d{2}\b.*)$/u.exec(venue.trim());
	return m ? [`${m[1]} `, m[2]] : lastTwo(venue);
};
