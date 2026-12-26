// Where a line of the posts may end. A line breaks between words that say something by themselves: a word that
// leans on the one after it (그 아래, 한 장) or on the one before it (단면 위에서, 막는 일과) keeps to it, by a
// space that does not break.

/** Words that lean on the next: 그 아래, 두 손, 첫 건물 (and, below, 1기 과정생). */
const BEFORE = new Set(['그', '이', '저', '한', '두', '세', '네', '첫', '새', '옛', '몇', '각', '맨', '더']);
/** Words that lean on the one before them, with what may follow them: 벽 안에, 고이는 자리를, a name and what one is. */
const AFTER = /^(위|아래|앞|뒤|안|속|밖|옆|끝|둘레|사이|동안|자리|높이|쪽|때|것|수|일|만큼|대로|중|등|학생|교수|박사|이사|대표|차장|센터장|연구원|팀)(?=$|[,.]|의|에|을|를|이|가|은|는|로|으로|과|와|까지|부터|마다|만|도)/;
/** What a verb leans on: 찾아 보았습니다, 걷어 내고, 시리게 합니다. */
const HELPS = /^(보았|보며|보는|봅니다|보던|봐|있었|있습|있는|있지|있던|있기|않아|않고|않습|못하고|둡니다|내고|내는|내며|냈|합니다|했습|하고|하는)/;
const LEANS = /[아어여해고지게려와져도]$/;
/** The longest run of words kept together, so that a narrow column still fills. */
const MOST = 13;

export function kept(text: string) {
	const runs: string[] = [];
	for (const word of text.split(' ')) {
		const run = runs.at(-1);
		const last = run?.split('\u00a0').at(-1) ?? '';
		const leans = BEFORE.has(last) || /^\d+기$/.test(last) || AFTER.test(word) || (HELPS.test(word) && LEANS.test(last));
		if (run && leans && !/[,.]$/.test(last) && run.length + word.length < MOST) runs[runs.length - 1] = `${run}\u00a0${word}`;
		else runs.push(word);
	}
	return runs.join(' ');
}
