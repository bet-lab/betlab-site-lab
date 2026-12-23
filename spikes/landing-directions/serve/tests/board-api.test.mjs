// The boards' saving API, through the real server: what each change saves, that no save is lost when
// many come at once or two servers share a state folder, and what is refused.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ask, folder, serve } from './helpers.mjs';

const API = '/sites/demo/api/board';
const build = (t) => folder(t, { 'index.html': 'home', 'sites/demo/board/index.html': 'board' });
const read = async (base, api = API) => JSON.parse((await ask(base, api)).body);
const post = (base, op, { api = API, type = 'application/json' } = {}) =>
	ask(base, api, { method: 'POST', headers: { 'content-type': type }, body: typeof op === 'string' ? op : JSON.stringify(op) });
const saved = async (base, op) => {
	const r = await post(base, op);
	assert.equal(r.status, 200, r.body.toString());
	return JSON.parse(r.body);
};
const revisions = (state) =>
	fs
		.readdirSync(path.join(state, 'sites/demo/revs'))
		.map((n) => parseInt(n))
		.sort((a, b) => a - b);
const upTo = (n) => Array.from({ length: n }, (_, i) => i + 1);

test('분류와 메모와 요청을 더하고 고치며, 판은 하나씩 오른다', async (t) => {
	const state = folder(t);
	const base = await serve(t, '--root', build(t), '--state', state);
	assert.deepEqual(await read(base), { v: 1, rev: 0, items: {}, requests: [], taste: {} });

	let s = await saved(base, { op: 'item', id: 'one', patch: { bucket: 'landing' } });
	assert.equal(s.rev, 1);
	assert.equal(s.items.one.bucket, 'landing');
	const chosen = s.items.one.bt;
	assert.ok(chosen);

	s = await saved(base, { op: 'item', id: 'one', patch: { note: '더 짧게', like: 1, reasons: ['임팩트'] } });
	assert.equal(s.rev, 2);
	assert.deepEqual({ ...s.items.one, t: 0 }, { bucket: 'landing', bt: chosen, note: '더 짧게', like: 1, reasons: ['임팩트'], t: 0 });

	s = await saved(base, { op: 'item', id: 'one', patch: { bucket: null } });
	assert.equal(s.rev, 3);
	assert.equal('bucket' in s.items.one, false);
	assert.equal(s.items.one.note, '더 짧게');

	s = await saved(base, { op: 'request.add', targets: ['one', 'one:2', 'one@3.5'], text: '섞어서 하나' });
	assert.equal(s.rev, 4);
	assert.deepEqual({ ...s.requests[0], t: 0 }, { id: 'r4', t: 0, targets: ['one', 'one:2', 'one@3.5'], text: '섞어서 하나', status: 'open' });

	s = await saved(base, { op: 'request.set', id: 'r4', patch: { status: 'done', reply: '했다' } });
	assert.equal(s.rev, 5);
	assert.equal(s.requests[0].status, 'done');
	assert.equal(s.requests[0].reply, '했다');
	assert.equal(s.requests[0].text, '섞어서 하나');

	s = await saved(base, { op: 'request.remove', id: 'r4' });
	assert.equal(s.rev, 6);
	assert.deepEqual(s.requests, []);

	assert.deepEqual(await read(base), s);
	assert.deepEqual(revisions(state), upTo(6));
	const history = fs.readFileSync(path.join(state, 'sites/demo/board-events.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
	assert.deepEqual(history.map((e) => e.rev), upTo(6));

	// Another server started on the folder finds the board as it was left.
	assert.deepEqual(await read(await serve(t, '--root', build(t), '--state', state)), s);
});

test('한꺼번에 스물을 보내도 하나도 잃지 않는다', async (t) => {
	const state = folder(t);
	const base = await serve(t, '--root', build(t), '--state', state);
	const answers = await Promise.all(
		upTo(20).map((n) =>
			saved(base, n % 2 ? { op: 'item', id: `study-${n}`, patch: { note: `메모 ${n}` } } : { op: 'request.add', targets: [], text: `요청 ${n}` })
		)
	);
	assert.deepEqual(answers.map((s) => s.rev).sort((a, b) => a - b), upTo(20));
	const s = await read(base);
	assert.equal(s.rev, 20);
	for (const n of upTo(20))
		if (n % 2) assert.equal(s.items[`study-${n}`].note, `메모 ${n}`);
		else assert.ok(s.requests.some((r) => r.text === `요청 ${n}`));
	assert.equal(new Set(s.requests.map((r) => r.id)).size, 10);
	assert.deepEqual(revisions(state), upTo(20));
});

test('두 서버가 한 폴더에 저장해도 서로의 것을 덮지 않는다', async (t) => {
	const state = folder(t);
	const root = build(t);
	const servers = [await serve(t, '--root', root, '--state', state), await serve(t, '--root', root, '--state', state)];
	await Promise.all(
		servers.flatMap((base, i) => upTo(20).map((n) => saved(base, { op: 'item', id: `study-${i}-${n}`, patch: { bucket: 'element' } })))
	);
	const [a, b] = await Promise.all(servers.map((base) => read(base)));
	assert.deepEqual(a, b);
	assert.equal(a.rev, 40);
	assert.equal(Object.keys(a.items).length, 40);
	assert.deepEqual(revisions(state), upTo(40));
});

test('어긋난 것은 거절하고 아무것도 저장하지 않는다', async (t) => {
	const state = folder(t);
	const base = await serve(t, '--root', build(t), '--state', state);
	const before = await saved(base, { op: 'item', id: 'one', patch: { bucket: 'landing' } });
	for (const op of [
		'not json',
		'[]',
		{},
		{ op: 'erase' },
		{ op: 'item', id: '../one', patch: { bucket: 'drop' } },
		{ op: 'item', id: 'One', patch: { bucket: 'drop' } },
		{ op: 'item', id: 'taste:one', patch: { bucket: 'drop' } },
		{ op: 'item', id: 'one', patch: { bucket: 'best' } },
		{ op: 'item', id: 'one', patch: { like: 2 } },
		{ op: 'item', id: 'one', patch: { colour: 'red' } },
		{ op: 'item', id: 'one', patch: { note: 'x'.repeat(4001) } },
		{ op: 'request.add', targets: ['a b'], text: '이름이 아님' },
		{ op: 'request.add', targets: ['one', 'one'], text: '두 번' },
		{ op: 'request.add', targets: [], text: ' ' },
		'x'.repeat(65 * 1024)
	]) {
		const r = await post(base, op);
		assert.equal(r.status, 400, JSON.stringify(op).slice(0, 80));
		assert.ok(JSON.parse(r.body).error);
	}
	assert.equal((await post(base, { op: 'request.set', id: 'r99', patch: { status: 'done' } })).status, 404);
	const good = { op: 'item', id: 'one', patch: { bucket: 'drop' } };
	assert.equal((await post(base, good, { type: 'text/plain' })).status, 400, 'a cross-site form could send this type');
	assert.equal((await ask(base, API, { method: 'DELETE' })).status, 405);
	for (const api of ['/sites/none/api/board', '/sites/demo/api/other']) assert.equal((await post(base, good, { api })).status, 404);
	assert.deepEqual(await read(base), before);
	assert.deepEqual(revisions(state), [1]);
});

test('저장 API의 답은 압축도 ETag도 없이, 저장하지 말라고 준다', async (t) => {
	const base = await serve(t, '--root', build(t), '--state', folder(t));
	for (const n of upTo(20)) await saved(base, { op: 'item', id: `study-${n}`, patch: { note: '긴 메모'.repeat(20) } });
	const r = await ask(base, API, { headers: { 'accept-encoding': 'br, gzip' } });
	assert.ok(r.body.length > 1024);
	assert.equal(r.headers['content-encoding'], undefined);
	assert.equal(r.headers.etag, undefined);
	assert.equal(r.headers['cache-control'], 'no-store');
});

test('--state가 없으면 저장 API도 없다', async (t) => {
	const base = await serve(t, '--root', build(t));
	assert.equal((await ask(base, API)).status, 404);
});
