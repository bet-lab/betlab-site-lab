// Who made each choice on a board and when, as the board API tells it: the name the tailnet's proxy
// gives, what was written down by a command instead of pressed on the page, the lines from before names
// were kept, and what was undone since. All through the real server, but for the one that tries many orders.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { whoOf } from '../who.mjs';
import { ask, folder, put, serve, serveFrom } from './helpers.mjs';

const API = '/sites/demo/api/board';
/** The board of the style canvases, which the projects share. */
const COMMON = '/shared/common/api/board';
const build = (t) => folder(t, { 'index.html': 'home', 'sites/demo/board/index.html': 'board' });

/** What the proxy adds to a request of somebody on the tailnet. */
const from = (login, name, at = '100.64.0.1') => ({ 'tailscale-user-login': login, 'tailscale-user-name': name, 'x-forwarded-for': at });
const one = from('one@example.com', 'One Person');
const other = from('other@example.com', 'Other Person', '100.64.0.2');
/** What a browser adds to a change made on a page. */
const page = { origin: 'https://hub.example' };

const read = async (base, headers = {}) => JSON.parse((await ask(base, API, { headers })).body);
const post = (base, op, headers = {}) =>
	ask(base, API, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(op) });
const saved = async (base, op, headers) => {
	const r = await post(base, op, headers);
	assert.equal(r.status, 200, r.body.toString());
	return JSON.parse(r.body);
};
const choose = (id, patch) => ({ op: 'item', id, patch });

/** A state folder left by an earlier server: the board as it stands, and the lines of its history. */
const left = (t, { rev, items }, lines, more = {}) =>
	folder(t, {
		[`sites/demo/revs/${rev}.json`]: JSON.stringify({ v: 1, rev, items, requests: [], taste: {} }),
		'sites/demo/board-events.jsonl': lines.map((l) => (typeof l === 'string' ? l : JSON.stringify(l))).join('\n') + '\n',
		...more
	});
const at = (n) => `2026-12-04T00:00:${String(n).padStart(2, '0')}.000Z`;

test('화면에서 고른 것에는 고른 사람의 이름과 때가 붙는다', async (t) => {
	const state = folder(t);
	const base = await serve(t, '--root', build(t), '--state', state);
	const first = await saved(base, choose('one', { bucket: 'landing' }), { ...one, ...page });
	assert.deepEqual(first.who, { one: { bucket: { name: 'One Person', t: first.items.one.bt } } });
	assert.equal(first.me, 'One Person');

	const second = await saved(base, choose('one', { like: 1, reasons: ['임팩트'] }), { ...other, ...page });
	const third = await saved(base, choose('one', { note: '더 짧게' }), { ...one, ...page });
	assert.deepEqual(third.who.one, {
		bucket: { name: 'One Person', t: first.items.one.bt },
		like: { name: 'Other Person', t: second.items.one.t },
		reasons: { name: 'Other Person', t: second.items.one.t },
		note: { name: 'One Person', t: third.items.one.t }
	});
	// Whoever asks gets the same names, and their own.
	assert.deepEqual((await read(base)).who, third.who);
	assert.equal('me' in (await read(base)), false);
	assert.equal((await read(base, other)).me, 'Other Person');
	// Cleared and chosen anew by somebody else: theirs from here on.
	const cleared = await saved(base, choose('one', { bucket: null }), { ...other, ...page });
	assert.deepEqual(cleared.who.one.bucket, { name: 'Other Person', t: cleared.items.one.bt });
	// Reasons ticked, and taken off again, by somebody else: the rating stays whose it was.
	const ticked = await saved(base, choose('one', { reasons: ['임팩트', '새로움'] }), { ...one, ...page });
	assert.deepEqual([ticked.who.one.like, ticked.who.one.reasons], [third.who.one.like, { name: 'One Person', t: ticked.items.one.t }]);
	const off = await saved(base, choose('one', { reasons: [] }), { ...one, ...page });
	assert.deepEqual([off.items.one.like, off.who.one.like], [1, third.who.one.like]);
});

test('이름은 이력에만 적는다. 판에는 없고, 로그인은 답하지 않는다', async (t) => {
	const state = folder(t);
	const base = await serve(t, '--root', build(t), '--state', state);
	const s = await saved(base, choose('one', { bucket: 'landing' }), { ...one, ...page });
	const revision = JSON.parse(fs.readFileSync(path.join(state, 'sites/demo/revs/1.json'), 'utf8'));
	assert.deepEqual(revision, { v: 1, rev: 1, items: s.items, requests: [], taste: {} });
	const [line] = fs.readFileSync(path.join(state, 'sites/demo/board-events.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
	assert.deepEqual(line.by, { login: 'one@example.com', name: 'One Person' });
	assert.equal(line.from, '100.64.0.1');
	assert.equal(JSON.stringify(s).includes('one@example.com'), false);
});

test('화면이 아닌 곳에서 적은 것은 대화에서 정한 것으로 알린다', async (t) => {
	const base = await serve(t, '--root', build(t), '--state', folder(t));
	const s = await saved(base, choose('said', { bucket: 'landing' }));
	assert.deepEqual(s.who.said.bucket, { said: true, t: s.items.said.bt });
	const theirs = await saved(base, choose('theirs', { bucket: 'landing' }), one);
	assert.deepEqual(theirs.who.theirs.bucket, { name: 'One Person', said: true, t: theirs.items.theirs.bt });
	// Pressed on a page nobody is named on (this machine's own browser): the time alone.
	const unnamed = await saved(base, choose('unnamed', { bucket: 'landing' }), page);
	assert.deepEqual(unnamed.who.unnamed.bucket, { t: unnamed.items.unnamed.bt });
});

test('실제 보드에는 사람이 화면에서 누른 것과 세션이 적는다고 한 것만 저장한다', async (t) => {
	const home = folder(t);
	// where the installer puts the boards people decide on (serve/install.sh), and a link that leads there
	const state = path.join(home, 'Library/Application Support/betlab-site');
	fs.mkdirSync(state, { recursive: true });
	const link = path.join(folder(t), 'link');
	fs.symlinkSync(state, link);
	const session = { 'x-board-by': 'session' };
	const automation = { 'x-board-by': 'automation' };
	const drop = choose('one', { bucket: 'drop' });

	const root = build(t);
	const [base, linked] = await Promise.all([state, link].map((dir) => serveFrom(t, home, '--root', root, '--state', dir)));
	const common = (headers) =>
		ask(base, COMMON, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(choose('taste:one', { bucket: 'drop' })) });
	for (const [what, sent, why] of [
		['a command', () => post(base, drop), /x-board-by: session/],
		['a command, by a link', () => post(linked, drop), /x-board-by: session/],
		['a command, on the shared board', () => common(), /x-board-by: session/],
		['a command from the tailnet', () => post(base, drop, one), /x-board-by: session/],
		['a page on this machine’s own address', () => post(base, drop, page), /사설망 주소로/],
		['a program’s browser there', () => post(base, drop, { ...page, ...automation }), /자동으로 움직이는 브라우저/],
		['a program’s browser on the tailnet', () => post(base, drop, { ...one, ...page, ...automation }), /자동으로 움직이는 브라우저/]
	]) {
		const r = await sent();
		assert.equal(r.status, 403, what);
		assert.match(JSON.parse(r.body).error, why, what);
		assert.match(JSON.parse(r.body).error, /--state/, what);
	}
	const revs = async () => Promise.all([API, COMMON].map(async (api) => JSON.parse((await ask(base, api)).body).rev));
	assert.deepEqual(await revs(), [0, 0], 'nothing is kept of them, and the boards are read as before');

	// What somebody presses, and what a session writes down.
	assert.equal((await saved(base, drop, { ...one, ...page })).who.one.bucket.name, 'One Person');
	const said = await saved(base, choose('said', { bucket: 'drop' }), session);
	assert.deepEqual(said.who.said.bucket, { said: true, t: said.items.said.bt });
	const theirs = await saved(base, choose('theirs', { bucket: 'drop' }), { ...one, ...session });
	assert.deepEqual(theirs.who.theirs.bucket, { name: 'One Person', said: true, t: theirs.items.theirs.bt });
	assert.equal((await common(session)).status, 200);
	assert.deepEqual(await revs(), [3, 1]);

	// A server with a state folder of its own (a test, a candidate) takes them all.
	const own = await serveFrom(t, home, '--root', root, '--state', folder(t));
	for (const headers of [{}, page, automation]) await saved(own, drop, headers);
});

test('이름을 적기 전의 이력은 온 주소로 읽는다', async (t) => {
	const item = (n) => ({ bucket: 'landing', bt: at(n), t: at(n) });
	const line = (id, n, from) => ({ t: at(n), from, op: 'item', id, patch: { bucket: 'landing' }, rev: n });
	const state = left(
		t,
		{ rev: 3, items: { here: item(1), listed: item(2), unlisted: item(3) } },
		[line('here', 1, '127.0.0.1'), line('listed', 2, '100.64.0.1'), line('unlisted', 3, '100.64.0.9')],
		{ 'people.json': JSON.stringify({ '100.64.0.1': '하나' }) }
	);
	const { who } = await read(await serve(t, '--root', build(t), '--state', state));
	assert.deepEqual(who, {
		here: { bucket: { said: true, t: at(1) } },
		listed: { bucket: { name: '하나', t: at(2) } },
		unlisted: { bucket: { t: at(3) } }
	});
});

test('people.json에 적은 이름이 먼저이고, 고치면 서버를 다시 띄우지 않아도 바뀐다', async (t) => {
	const state = folder(t);
	const base = await serve(t, '--root', build(t), '--state', state);
	await saved(base, choose('one', { bucket: 'landing' }), { ...one, ...page });
	const name = async () => (await read(base, one)).who.one.bucket.name;
	assert.equal(await name(), 'One Person');
	put(state, 'people.json', JSON.stringify({ 'one@example.com': '하나' }));
	assert.equal(await name(), '하나');
	assert.equal((await read(base, one)).me, '하나');
	// What cannot be read, or is not names, is as if it were not there; the board is given all the same.
	for (const broken of ['{ "one@example.com": ', '["하나"]', '{ "one@example.com": { "name": "하나" } }', '{ "one@example.com": " " }', '{ "one@example.com": "하나 <one@example.com>" }']) {
		put(state, 'people.json', broken);
		assert.equal(await name(), 'One Person', broken);
	}
	// One that is no name takes none of the others with it.
	put(state, 'people.json', JSON.stringify({ _comment: ['누가 누구인지'], 'one@example.com': '하나', 'other@example.com': 7, two: { toString: 1 } }));
	assert.equal(await name(), '하나');
	assert.equal((await read(base, other)).me, 'Other Person');
	fs.rmSync(path.join(state, 'people.json'));
	fs.mkdirSync(path.join(state, 'people.json'));
	assert.equal(await name(), 'One Person');
});

test('이름 자리에 온 로그인이나 주소는 이름으로 답하지 않는다', async (t) => {
	const state = folder(t);
	const base = await serve(t, '--root', build(t), '--state', state);
	for (const [login, name] of [
		['one@example.com', 'one@example.com'],
		['one', 'One'],
		['one@example.com', 'someone@else.example'],
		['One@Example.com', '=?utf-8?q?one=40example.com?='],
		['one@example.com', 'One Person (one@example.com)'],
		['one@example.com', 'One Person <someone@else.example>']
	]) {
		const s = await saved(base, choose('one', { bucket: 'landing' }), { ...from(login, name), ...page });
		assert.deepEqual([s.me, s.who.one.bucket], [undefined, { t: s.items.one.bt }], `${login}, ${name}`);
		// (nor is it written down as one)
		const line = JSON.parse(fs.readFileSync(path.join(state, 'sites/demo/board-events.jsonl'), 'utf8').trim().split('\n').at(-1));
		assert.deepEqual(line.by, { login });
		put(state, 'people.json', JSON.stringify({ [login]: '하나' }));
		assert.equal((await read(base, from(login, name))).who.one.bucket.name, '하나');
		fs.rmSync(path.join(state, 'people.json'));
	}
	// (a name with an @ of its own is one)
	assert.equal((await read(base, from('one@example.com', 'One @ Lab'))).me, 'One @ Lab');
	// (and so is what the list says, though it is the login: whoever keeps the list chose it)
	put(state, 'people.json', JSON.stringify({ one: 'One' }));
	assert.equal((await read(base, from('one', 'one'))).me, 'One');
});

test('이력에 이름으로 적혀 있는 로그인이나 주소도 이름으로 답하지 않는다', async (t) => {
	const [login, name] = ['one', 'One Person'];
	const names = { login: 'One', address: 'someone@else.example', inside: 'One Person (one@example.com)', name };
	const ids = Object.keys(names);
	const state = left(
		t,
		{ rev: ids.length, items: Object.fromEntries(ids.map((id, i) => [id, { bucket: 'landing', bt: at(i + 1), t: at(i + 1) }])) },
		ids.map((id, i) => ({ t: at(i + 1), from: '100.64.0.1', by: { login, name: names[id] }, page: true, op: 'item', id, patch: { bucket: 'landing' }, rev: i + 1 }))
	);
	const { who } = await read(await serve(t, '--root', build(t), '--state', state));
	assert.deepEqual(Object.fromEntries(ids.map((id) => [id, who[id].bucket.name])), { login: undefined, address: undefined, inside: undefined, name });
});

test('프록시가 부호로 적어 보내는 이름도 읽는다', async (t) => {
	const base = await serve(t, '--root', build(t), '--state', folder(t));
	const me = async (name) => (await read(base, from('one@example.com', name))).me;
	assert.equal(await me('=?utf-8?q?=ED=99=8D=EA=B8=B8=EB=8F=99?='), '홍길동');
	// a long one comes in several words, with a space between them that is not the name's
	assert.equal(await me('=?utf-8?q?=ED=99=8D=EA=B8=B8?= =?utf-8?q?=EB=8F=99_Kim=3F?='), '홍길동 Kim?');
	assert.equal(await me('=?UTF-8?B?7ZmN6ri464+Z?='), '홍길동');
	assert.equal(await me('Plain = Name?'), 'Plain = Name?');
	// neither a line break nor a name without end reaches the page
	assert.equal(await me('=?utf-8?q?One=0D=0A=09Person?='), 'One Person');
	assert.equal((await me('x'.repeat(5000))).length, 80);
	assert.equal(await me('=?utf-8?q?=ED=99?='), undefined, 'bytes that are no text are no name');
});

test('되돌린 변경에는 이름이 남지 않는다', async (t) => {
	const items = { one: { bucket: 'landing', bt: at(1), like: 1, note: '그대로', t: at(3) } };
	const by = (login, name) => ({ from: '100.64.0.1', by: { login, name }, page: true });
	const line = (n, who, patch) => ({ t: at(n), ...who, op: 'item', id: 'one', patch, rev: n });
	const state = left(t, { rev: 8, items }, [
		line(1, by('one@example.com', 'One'), { bucket: 'landing' }),
		line(2, by('one@example.com', 'One'), { like: 1 }),
		line(3, by('one@example.com', 'One'), { note: '그대로' }),
		// a run that was undone, which had pressed the very same rating and note
		line(4, by('two@example.com', 'Two'), { bucket: 'drop' }),
		line(5, by('two@example.com', 'Two'), { like: 1 }),
		line(6, by('two@example.com', 'Two'), { note: '그대로' }),
		{ t: at(7), from: '127.0.0.1', op: 'restore', of: 3, rev: 7, why: 'a run by mistake' },
		line(8, by('two@example.com', 'Two'), { like: 1 })
	]);
	const { who } = await read(await serve(t, '--root', build(t), '--state', state));
	assert.deepEqual(who.one, {
		bucket: { name: 'One', t: at(1) },
		like: { name: 'Two', t: at(8) },
		note: { name: 'One', t: at(3) }
	});
});

test('이력이 지금 값과 맞지 않으면 누구라고 말하지 않는다', async (t) => {
	const line = (n, id, patch) => ({ t: at(n), from: '100.64.0.1', by: { login: 'one@example.com', name: 'One' }, page: true, op: 'item', id, patch, rev: n });
	// Each has a change the history does not hold (its line was not written, or the board was put in by hand).
	const state = left(
		t,
		{
			rev: 9,
			items: {
				bucket: { bucket: 'landing', bt: at(9), t: at(9) },
				like: { like: -1, reasons: ['과함'], t: at(9) },
				reasons: { like: 1, reasons: ['임팩트', '새로움'], t: at(9) },
				note: { note: '다른 글', t: at(9) },
				old: { bucket: 'landing' },
				fits: { bucket: 'landing', bt: at(7), t: at(7) }
			}
		},
		[
			line(1, 'bucket', { bucket: 'landing' }),
			line(2, 'like', { like: 1, reasons: ['과함'] }),
			line(3, 'reasons', { like: 1, reasons: ['임팩트'] }),
			line(4, 'note', { note: '글' }),
			line(5, 'old', { bucket: 'landing' }),
			line(6, 'gone', { bucket: 'landing' }),
			line(7, 'fits', { bucket: 'landing' })
		]
	);
	const s = await read(await serve(t, '--root', build(t), '--state', state));
	assert.equal(s.rev, 9);
	const name = 'One';
	// (a rating and its reasons are held to it each on its own)
	assert.deepEqual(s.who, { like: { reasons: { name, t: at(2) } }, reasons: { like: { name, t: at(3) } }, fits: { bucket: { name, t: at(7) } } });
});

test('읽을 수 없는 줄은 건너뛰고, 이력이 없거나 파일이 아니어도 보드는 답한다', async (t) => {
	const items = { one: { bucket: 'landing', bt: at(2), t: at(2) } };
	const good = { t: at(2), from: '100.64.0.1', by: { login: 'one@example.com', name: 'One' }, page: true, op: 'item', id: 'one', patch: { bucket: 'landing' }, rev: 2 };
	const root = build(t);
	const odd = left(t, { rev: 2, items }, ['{"t":"2026', '[]', 'null', '7', '', { op: 'item', id: 'one', rev: 1 }, { op: 'item', rev: 1, patch: { bucket: 'drop' } }, { ...good, rev: '2' }, good, '{"half']);
	assert.deepEqual((await read(await serve(t, '--root', root, '--state', odd))).who, { one: { bucket: { name: 'One', t: at(2) } } });
	// A line that can be read, by somebody who cannot.
	for (const by of ['One', { login: 'one@example.com', name: { toString: 1 } }, { login: { toString: 1 }, name: 7 }, { name: ['One'] }]) {
		const s = await read(await serve(t, '--root', root, '--state', left(t, { rev: 2, items }, [{ ...good, by }])));
		assert.deepEqual(s.who, { one: { bucket: { t: at(2) } } }, JSON.stringify(by));
	}

	const none = left(t, { rev: 2, items }, []);
	fs.rmSync(path.join(none, 'sites/demo/board-events.jsonl'));
	const s = await read(await serve(t, '--root', root, '--state', none));
	assert.deepEqual([s.items, 'who' in s], [items, false]);

	// A link is not this board's own history (see the board API): no name is taken from where it leads.
	fs.symlinkSync(path.join(odd, 'sites/demo/board-events.jsonl'), path.join(none, 'sites/demo/board-events.jsonl'));
	assert.equal('who' in (await read(await serve(t, '--root', root, '--state', none))), false);
});

test('다른 글이 먼저 와서 거절한 답에도 누가 적었는지 붙는다', async (t) => {
	const base = await serve(t, '--root', build(t), '--state', folder(t));
	await saved(base, choose('one', { note: '먼저 온 글' }), { ...one, ...page });
	const r = await post(base, { ...choose('one', { note: '나중 글' }), was: null }, { ...other, ...page });
	assert.equal(r.status, 409);
	const { state } = JSON.parse(r.body);
	assert.deepEqual(state.who.one.note, { name: 'One Person', t: state.items.one.t });
	assert.equal(state.me, 'Other Person');
});

test('보드의 답을 손으로 판에 넣어도 그 안의 이름이 지금 이름으로 보이지 않는다', async (t) => {
	const items = { one: { bucket: 'landing', bt: at(1), t: at(1) } };
	const state = folder(t, {
		'sites/demo/revs/1.json': JSON.stringify({ v: 1, rev: 1, items, requests: [], taste: {}, who: { one: { bucket: { name: 'Stale', t: at(1) } } }, me: 'Stale' })
	});
	const s = await read(await serve(t, '--root', build(t), '--state', state));
	assert.deepEqual([s.items, 'who' in s, 'me' in s], [items, false, false]);
});

/** Numbers in [0, 1) that are the same on every run (mulberry32). */
const numbers = (seed) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
	return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};

test('어떤 차례로 바꾸고 되돌려도, 지금 값을 마지막으로 정한 사람이 나온다', () => {
	const rnd = numbers(20261224);
	const pick = (list) => list[Math.floor(rnd() * list.length)];
	const moments = (n) => new Date(Date.UTC(2026, 11, 4) + n * 1000).toISOString();
	for (let run = 0; run < 40; run++) {
		// The board and who made each part of it, kept side by side at every revision: going back to a
		// revision brings both back, whatever the history has to say about it.
		let board = { items: {}, who: {} };
		const past = [structuredClone(board)];
		const lines = [];
		for (let rev = 1; rev <= 40; rev++) {
			const t = moments(rev);
			if (rev > 2 && rnd() < 0.08) {
				const of = 1 + Math.floor(rnd() * (rev - 1));
				board = structuredClone(past[of]);
				lines.push({ t, from: '127.0.0.1', op: 'restore', of, rev });
			} else {
				const id = pick(['a', 'b:1', 'constructor']);
				const name = pick(['One', 'Two', 'Three']);
				const patch = pick([{ bucket: pick(['landing', 'drop']) }, { bucket: null }, { like: pick([1, -1, 0]), reasons: [] }, { like: pick([1, -1]) }, { reasons: pick([['임팩트'], []]) }, { note: pick(['가', '나', '']) }]);
				const item = { ...(Object.hasOwn(board.items, id) ? board.items[id] : undefined), ...patch, t };
				const who = { ...(Object.hasOwn(board.who, id) ? board.who[id] : undefined) };
				if ('bucket' in patch) {
					item.bt = t;
					if (patch.bucket === null) delete item.bucket;
				}
				for (const part of Object.keys(patch)) who[part] = { name, t };
				board.items = { ...board.items, [id]: item };
				board.who = { ...board.who, [id]: who };
				lines.push({ t, from: '100.64.0.1', by: { login: `${name}@example.com`, name }, page: true, op: 'item', id, patch, rev });
			}
			past.push(structuredClone(board));
			// Two servers on one folder can write their lines out of turn.
			const mixed = lines.map((l) => [rnd(), l]).sort((x, y) => x[0] - y[0]).map(([, l]) => l);
			assert.deepEqual({ ...whoOf(mixed, { rev, items: board.items }, (l) => l.by.name) }, board.who, `run ${run}, revision ${rev}`);
		}
		// The board as it was a while ago, though the history goes on.
		const rev = 1 + Math.floor(rnd() * 39);
		assert.deepEqual({ ...whoOf(lines, { rev, items: past[rev].items }, (l) => l.by.name) }, past[rev].who);
	}
});
