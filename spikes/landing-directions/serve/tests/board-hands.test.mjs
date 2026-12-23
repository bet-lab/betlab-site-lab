// Who decided what a board shows, as the pages and board:read say it (src/lib/board/hands.ts): out of the
// verdicts given in conversation and what was saved, the one that shows is the one that is named.
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { loadTogether } from '../../scripts/board/lib.mjs';

/** The app's own modules: withSeed (what shows) and the hands on it. */
let withSeed, handsOf, once, byline, dayOf, seed;
before(async () => {
	[{ withSeed }, { handsOf, once, byline }, { dayOf }, { seed }] = await loadTogether(
		'src/lib/board/merge.ts',
		'src/lib/board/hands.ts',
		'src/lib/board/when.ts',
		'src/lib/board/seed.ts'
	);
});

const EARLY = '2026-12-04T01:00:00.000Z';
const LATE = '2026-12-05T01:00:00.000Z';
const pressed = (t) => ({ name: '하나', t });

test('보이는 분류가 누구의 것인지: 대화에서 정한 것이 이기면 대화에서, 보드에서 고른 것이 이기면 고른 사람', () => {
	const who = { bucket: pressed(LATE) };
	// Nothing saved: the verdict of the conversation.
	assert.deepEqual(handsOf({ bucket: 'landing', t: EARLY }, undefined), { bucket: { said: true, t: EARLY } });
	// Chosen on the board after it.
	assert.deepEqual(handsOf({ bucket: 'landing', t: EARLY }, { bucket: 'drop', bt: LATE, t: LATE }, who), who);
	// Said after it was chosen on the board.
	assert.deepEqual(handsOf({ bucket: 'landing', t: LATE }, { bucket: 'drop', bt: EARLY, t: EARLY }, { bucket: pressed(EARLY) }), { bucket: { said: true, t: LATE } });
	// Cleared on the board: nothing shows, and nobody is named.
	assert.deepEqual(handsOf({ bucket: 'landing', t: EARLY }, { bt: LATE, t: LATE }, who), {});
	// No history to name anyone from (a board kept in the browser): when it was chosen, which the entry knows itself.
	assert.deepEqual(handsOf(undefined, { bucket: 'drop', bt: LATE, t: LATE }), { bucket: { t: LATE } });
	assert.deepEqual(handsOf(undefined, undefined), {});
});

test('평가 · 이유 · 메모는 저장한 것이 있으면 그 사람, 없으면 대화에서', () => {
	const said = { bucket: 'landing', like: 1, reasons: ['임팩트'], note: '대화의 메모', t: EARLY };
	const talk = { said: true, t: EARLY };
	assert.deepEqual(handsOf(said, undefined), { bucket: talk, like: talk, reasons: talk, note: talk });
	assert.deepEqual(handsOf(said, { like: -1, reasons: [], t: LATE }, { like: pressed(LATE), reasons: pressed(LATE) }), { bucket: talk, like: pressed(LATE), note: talk });
	assert.deepEqual(handsOf(said, { note: '보드의 메모', t: LATE }, { note: pressed(LATE) }), { bucket: talk, like: talk, reasons: talk, note: pressed(LATE) });
	// A reason ticked on the board under a like given in conversation: the like stays what was said.
	assert.deepEqual(handsOf(said, { reasons: ['임팩트', '새로움'], t: LATE }, { reasons: pressed(LATE) }), { bucket: talk, like: talk, reasons: pressed(LATE), note: talk });
	// Withdrawn, or emptied: there is nothing there to be anybody's.
	const all = { like: pressed(LATE), reasons: pressed(LATE), note: pressed(LATE) };
	assert.deepEqual(handsOf(undefined, { like: 0, reasons: ['임팩트'], note: '  ', t: LATE }, all), {});
	// Saved, but the history does not say by whom: it is there, and nobody's.
	assert.deepEqual(handsOf(undefined, { like: -1, reasons: ['과함'], note: '글', t: LATE }), { like: {}, reasons: {}, note: {} });
});

test('어떤 조합에서도, 이름이 붙는 쪽은 화면에 보이는 값의 쪽이다', () => {
	const [talked, ticked] = [['임팩트'], ['임팩트', '새로움']];
	const seeds = [undefined, ...[undefined, EARLY, '2026-12-04'].flatMap((t) => [{ bucket: 'landing', t }, { like: 1, reasons: talked, note: 's', t }, { bucket: 'landing', like: 1, note: 's', t }])];
	const times = [undefined, '', '2026-12-03T23:00:00.000Z', EARLY, LATE];
	const saves = [
		undefined,
		...times.flatMap((bt) => [{ bucket: 'drop', bt, t: LATE }, { bt, t: LATE, like: -1 }, { bt, t: LATE, reasons: ticked }, { bucket: 'drop', bt, t: LATE, like: -1, reasons: ticked, note: 'b' }])
	];
	for (const s of seeds)
		for (const b of saves) {
			const shown = withSeed(s, b);
			const h = handsOf(s, b, { bucket: pressed('b'), like: pressed('l'), reasons: pressed('r'), note: pressed('n') });
			const where = JSON.stringify([s, b]);
			assert.equal(h.bucket?.said ? 'landing' : h.bucket?.name ? 'drop' : undefined, shown.bucket, where);
			assert.equal(h.like?.said ? 1 : h.like?.name ? -1 : undefined, shown.like, where);
			assert.equal(h.reasons?.said ? talked : h.reasons?.name ? ticked : undefined, shown.like ? shown.reasons : undefined, where);
			assert.equal(h.note?.said ? 's' : h.note?.name ? 'b' : undefined, shown.note, where);
		}
});

test('날만 아는 판정은 그날의 맨 처음으로 견주어, 그날 보드에서 고른 것도 이긴다', () => {
	const day = { bucket: 'landing', t: '2026-12-04' };
	assert.equal(withSeed(day, { bucket: 'drop', bt: '2026-12-04T00:00:00.000Z', t: LATE }).bucket, 'drop');
	assert.equal(withSeed(day, { bucket: 'drop', bt: '2026-12-03T23:59:59.999Z', t: LATE }).bucket, 'landing');
	assert.equal(withSeed(day, { like: 1, t: LATE }).bucket, 'landing');
});

test('쓰는 말: 이름과 날, 대화에서와 날, 날만', () => {
	const at = new Date(2026, 11, 9, 0, 30).toISOString();
	assert.equal(byline({ name: '하나', t: at }), '하나 · 12월 9일');
	assert.equal(byline({ said: true, t: at }), '대화에서 · 12월 9일');
	assert.equal(byline({ name: '하나', said: true, t: at }), '하나 · 대화에서 · 12월 9일');
	assert.equal(byline({ t: at }), '12월 9일');
	assert.equal(byline({ said: true }), '대화에서');
	assert.equal(byline({ unknown: true }), '누가 했는지 모름');
	assert.equal(byline({ unknown: true, t: at }), '누가 했는지 모름 · 12월 9일');
	assert.equal(byline({}), '');
	assert.equal(byline({ t: '' }), '');
	assert.equal(byline(undefined), '');
	// a day alone is that day wherever it is read
	assert.equal(dayOf('2026-12-03'), '12월 3일');
	assert.equal(dayOf('soon'), '');
});

const morning = new Date(2026, 11, 9, 9).toISOString();
const evening = new Date(2026, 11, 9, 21).toISOString();
const next = new Date(2026, 11, 10, 9).toISOString();
const [a, b, later] = [morning, evening, next].map((t) => ({ name: '하나', t }));
const [other, otherLater] = [morning, next].map((t) => ({ name: '둘', t }));

test('모두 같은 사람이 같은 날 정했으면 맨 앞에 한 번만 말하고, 하나라도 다르면 그 아래는 모두 말한다', () => {
	assert.deepEqual(once({ bucket: a, like: b, reasons: a, note: b }), { bucket: a });
	assert.deepEqual(once({ like: a, note: b }), { like: a });
	assert.deepEqual(once({ bucket: a, like: b, note: later }), { bucket: a, note: later });
	// (a note under another's rating says whose it is, though it is the first one's)
	assert.deepEqual(once({ bucket: a, like: other, note: b }), { bucket: a, like: other, note: b });
	assert.deepEqual(once({ bucket: a, like: other, note: other }), { bucket: a, like: other, note: other });
	// (what is not known of the bucket is not taken for known of the rest)
	assert.deepEqual(once({ bucket: { t: '' }, like: a }), { bucket: { t: '' }, like: a });
});

test('이유는 평가한 사람과 다를 때만 말한다', () => {
	assert.deepEqual(once({ bucket: a, like: b, reasons: other }), { bucket: a, reasons: other });
	assert.deepEqual(once({ like: a, reasons: other, note: a }), { like: a, reasons: other, note: a });
	// (on another day, by whoever gave the rating: no news)
	assert.deepEqual(once({ like: other, reasons: otherLater }), { like: other });
	assert.deepEqual(once({ bucket: a, like: other, reasons: otherLater }), { bucket: a, like: other });
	assert.deepEqual(once({ bucket: a, like: other, reasons: later }), { bucket: a, like: other, reasons: later });
});

test('누구의 것인지 모르는 것이 위에 적힌 사람의 것으로 읽히지 않는다', () => {
	const unknown = { unknown: true };
	assert.deepEqual(once({ bucket: a, like: {} }), { bucket: a, like: unknown });
	assert.deepEqual(once({ bucket: a, like: {}, reasons: {}, note: b }), { bucket: a, like: unknown, note: b });
	assert.deepEqual(once({ bucket: a, note: { t: next } }), { bucket: a, note: { ...unknown, t: next } });
	assert.deepEqual(once({ like: a, reasons: {} }), { like: a, reasons: unknown });
	assert.deepEqual(once({ bucket: a, like: {}, reasons: b }), { bucket: a, like: unknown, reasons: b });
	assert.deepEqual(once({ bucket: { said: true, t: morning }, like: {} }), { bucket: { said: true, t: morning }, like: unknown });
	// The first of them is nobody's: it stays the first, and those under it are not put in its place.
	assert.deepEqual(once({ like: {}, note: a }), { like: {}, note: a });
	// Nobody is named anywhere: nothing to be taken for.
	assert.deepEqual(once({ bucket: { t: morning }, like: { t: next }, note: {} }), { bucket: { t: morning }, like: { t: next }, note: {} });
});

test('시안의 분류를 따르는 요소는 그 분류를 정한 사람이 맨 앞이다', () => {
	assert.deepEqual(once({ like: other, note: b }, a), { like: other, note: b });
	assert.deepEqual(once({ like: b, reasons: other }, a), { reasons: other });
	assert.deepEqual(once({ like: b, note: b }, a), {});
	assert.deepEqual(once({ like: {} }, a), { like: { unknown: true } });
	assert.deepEqual(once({}, a), {});
});

test('대화에서 받은 판정에는 모두 정한 날이 있다', () => {
	for (const [id, v] of Object.entries(seed)) assert.ok(dayOf(v.t), id);
});
