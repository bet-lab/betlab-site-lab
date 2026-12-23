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

test('평가와 메모는 저장한 것이 있으면 그 사람, 없으면 대화에서', () => {
	const said = { bucket: 'landing', like: 1, reasons: ['임팩트'], note: '대화의 메모', t: EARLY };
	const talk = { said: true, t: EARLY };
	assert.deepEqual(handsOf(said, undefined), { bucket: talk, like: talk, note: talk });
	assert.deepEqual(handsOf(said, { like: -1, reasons: [], t: LATE }, { like: pressed(LATE) }), { bucket: talk, like: pressed(LATE), note: talk });
	assert.deepEqual(handsOf(said, { note: '보드의 메모', t: LATE }, { note: pressed(LATE) }), { bucket: talk, like: talk, note: pressed(LATE) });
	// Withdrawn, or emptied: there is nothing there to be anybody's.
	assert.deepEqual(handsOf(undefined, { like: 0, reasons: [], note: '  ', t: LATE }, { like: pressed(LATE), note: pressed(LATE) }), {});
	// Saved, but the history does not say by whom: nothing is said of it.
	assert.deepEqual(handsOf(said, { like: -1, t: LATE }), { bucket: talk, note: talk });
});

test('어떤 조합에서도, 이름이 붙는 쪽은 화면에 보이는 값의 쪽이다', () => {
	const seeds = [undefined, ...[undefined, EARLY, '2026-12-04'].flatMap((t) => [{ bucket: 'landing', t }, { like: 1, note: 's', t }, { bucket: 'landing', like: 1, note: 's', t }])];
	const times = [undefined, '', '2026-12-03T23:00:00.000Z', EARLY, LATE];
	const saves = [undefined, ...times.flatMap((bt) => [{ bucket: 'drop', bt, t: LATE }, { bt, t: LATE, like: -1 }, { bucket: 'drop', bt, t: LATE, like: -1, note: 'b' }])];
	for (const s of seeds)
		for (const b of saves) {
			const shown = withSeed(s, b);
			const h = handsOf(s, b, { bucket: pressed('b'), like: pressed('l'), note: pressed('n') });
			const where = JSON.stringify([s, b]);
			assert.equal(h.bucket?.said ? 'landing' : h.bucket?.name ? 'drop' : undefined, shown.bucket, where);
			assert.equal(h.like?.said ? 1 : h.like?.name ? -1 : undefined, shown.like, where);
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
	assert.equal(byline({ t: '' }), '');
	assert.equal(byline(undefined), '');
	// a day alone is that day wherever it is read
	assert.equal(dayOf('2026-12-03'), '12월 3일');
	assert.equal(dayOf('soon'), '');
});

test('같은 사람이 같은 날 정한 것은 한 번만 말한다', () => {
	const morning = new Date(2026, 11, 9, 9).toISOString();
	const evening = new Date(2026, 11, 9, 21).toISOString();
	const next = new Date(2026, 11, 10, 9).toISOString();
	const [a, b] = [{ name: '하나', t: morning }, { name: '하나', t: evening }];
	assert.deepEqual(once({ bucket: a, like: b, note: b }), { bucket: a });
	assert.deepEqual(once({ like: a, note: b }), { like: a });
	assert.deepEqual(once({ bucket: a, like: { name: '둘', t: morning }, note: { name: '하나', t: next } }), { bucket: a, like: { name: '둘', t: morning }, note: { name: '하나', t: next } });
	// (what is not said of the bucket is not taken for said of the rest)
	assert.deepEqual(once({ bucket: { t: '' }, like: a }), { bucket: { t: '' }, like: a });
	// the note is held against what stands above it, whichever that is
	assert.deepEqual(once({ bucket: a, like: { name: '둘', t: morning }, note: { name: '둘', t: evening } }), { bucket: a, like: { name: '둘', t: morning } });
});

test('대화에서 받은 판정에는 모두 정한 날이 있다', () => {
	for (const [id, v] of Object.entries(seed)) assert.ok(dayOf(v.t), id);
});
